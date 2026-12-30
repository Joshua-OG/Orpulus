// Card / Prompt engine — powers ~30 games.
//
// config:
//   decks: string[]       content keys from content/decks.js
//   mode: 'prompt' | 'tally' | 'choice' | 'who' | 'truthdare'
//   display: 'card' | 'wheel' | 'bottle'
//   turns: boolean        rotate a "current player"
//   sequential: boolean   keep deck order (e.g. 36 Questions levels)
//   drink: boolean        drinking game (sips + forfeit alternative)
//   checkin: number       consent check-in every N cards (couples/intimate)
//   match: boolean        couples "did we match?" on choice cards
//   timer: number         seconds per card (rapid-fire)
import { DECKS } from '../content/decks.js';
import { HEAT, byHeat, fillPrompt, parseLines, clampText, nextTurn, assert, nameOf, deadline, fresh, markShown } from './_util.js';

const FORFEITS = [
	'Do 10 squats',
	'Speak in an accent until your next turn',
	'Let the group pick your next profile emoji',
	'Hold a plank for 20 seconds',
	'Sing the chorus of any song',
	'Do your best celebrity impression',
	'Tell a joke — if nobody laughs, do another',
	'Drink a full glass of water',
	'Compliment every player',
	'Show the last photo in your camera roll (or skip with a dance)'
];

function buildPile(ctx) {
	const cfg = ctx.config;
	const opts = ctx.options;
	let items = [];
	if (!opts.onlyCustom) {
		const decks = opts.deck && DECKS[opts.deck] ? [opts.deck] : cfg.decks;
		for (const key of decks) items.push(...(DECKS[key] || []));
		items = byHeat(items, opts.heat || cfg.defaultHeat || 'hot');
		if (opts.level && opts.level !== 'all') items = items.filter((it) => String(it.level ?? 1) === String(opts.level));
	}
	// Saved custom deck from the Deck Builder
	if (opts.customDeck) {
		const c = ctx.custom(opts.customDeck);
		if (c?.data?.cards) items.push(...c.data.cards.map((card) => normalizeCustom(card, cfg.mode)));
	}
	// Inline "add your own cards" from the lobby
	if (opts.custom) items.push(...parseLines(opts.custom).map((it) => normalizeCustom(it.text, cfg.mode)));
	// Cards nobody has drawn lately come first, so every game feels new.
	return cfg.sequential ? items : fresh(ctx, 'deck', items);
}

/** Custom cards are plain text; adapt them to the mode. */
function normalizeCustom(card, mode) {
	const text = typeof card === 'string' ? card : card.text;
	if (mode === 'choice') {
		const [a, b] = String(text).split(/\s+(?:or|\|)\s+/i);
		return { a: clampText(a || text), b: clampText(b || '…the other option'), custom: true };
	}
	if (mode === 'truthdare') {
		const isDare = /^dare[:\s]/i.test(text);
		return { type: isDare ? 'dare' : 'truth', text: clampText(text.replace(/^(truth|dare)[:\s]+/i, '')), custom: true };
	}
	return { text: clampText(text), custom: true, ...(typeof card === 'object' ? card : {}) };
}

function draw(state, ctx, kind) {
	let pile = state.pile;
	if (state.limits.length) {
		pile = pile.filter((it) => !state.limits.some((w) => JSON.stringify(it).toLowerCase().includes(w)));
	}
	let candidates = pile;
	if (kind) candidates = pile.filter((it) => it.type === kind);
	if (!candidates.length) {
		// Reshuffle the whole thing
		state.pile = buildPile(ctx);
		state.reshuffles++;
		candidates = kind ? state.pile.filter((it) => it.type === kind) : state.pile;
		if (!candidates.length) return null;
	}
	const item = candidates[0];
	state.pile = state.pile.filter((it) => it !== item);
	if (!item.custom) markShown(ctx, 'deck', item);
	return item;
}

function present(item, state, ctx) {
	const cur = state.turnOrder[state.turn];
	const out = { ...item };
	if (out.text) out.text = fillPrompt(out.text, ctx, cur);
	if (out.a) out.a = fillPrompt(out.a, ctx, cur);
	if (out.b) out.b = fillPrompt(out.b, ctx, cur);
	if (state.spin?.target) {
		const t = nameOf(ctx, state.spin.target);
		for (const k of ['text', 'a', 'b']) if (out[k]) out[k] = out[k].replaceAll('{target}', t);
	}
	if (ctx.config.drink) out.forfeit = ctx.pick(FORFEITS);
	return out;
}

function resetRound(state) {
	state.votes = {};
	state.revealed = false;
	state.result = null;
}

function advance(state, ctx, { kind, advanceTurn = true } = {}) {
	resetRound(state);
	if (ctx.config.turns && advanceTurn && state.count > 0) state.turn = nextTurn(state.turnOrder, state.turn, ctx);
	const cfg = ctx.config;
	if (cfg.checkin && state.count > 0 && state.count % cfg.checkin === 0 && state.checkedAt !== state.count) {
		state.checkedAt = state.count;
		state.phase = 'checkin';
		state.checkins = {};
		return;
	}
	if (cfg.mode === 'truthdare' && !kind) {
		state.phase = 'choose';
		state.current = null;
		return;
	}
	if (cfg.display === 'bottle' || cfg.display === 'wheel') {
		// The spin action draws the card once the bottle/wheel stops.
		state.phase = 'spin';
		state.current = null;
		state.spin = null;
		return;
	}
	const item = draw(state, ctx, kind);
	state.current = item ? present(item, state, ctx) : { text: 'Out of cards! Add your own in the lobby.' };
	state.count++;
	state.phase = 'card';
	state.deadline = cfg.timer ? deadline(ctx, cfg.timer) : null;
	if (cfg.drink && state.count % 12 === 0) state.water = true;
	else state.water = false;
}

function reveal(state, ctx) {
	state.revealed = true;
	const mode = ctx.config.mode;
	const votes = state.votes;
	if (mode === 'tally') {
		const guilty = Object.entries(votes).filter(([, v]) => v === true).map(([id]) => id);
		for (const id of guilty) state.sips[id] = (state.sips[id] || 0) + 1;
		state.result = { guilty };
	} else if (mode === 'who') {
		const counts = {};
		for (const target of Object.values(votes)) counts[target] = (counts[target] || 0) + 1;
		const max = Math.max(0, ...Object.values(counts));
		const winners = Object.keys(counts).filter((k) => counts[k] === max);
		for (const id of winners) state.sips[id] = (state.sips[id] || 0) + (ctx.config.drink ? max : 1);
		state.result = { counts, winners };
	} else if (mode === 'choice') {
		const a = Object.values(votes).filter((v) => v === 'a').length;
		const b = Object.values(votes).filter((v) => v === 'b').length;
		const vals = Object.values(votes);
		const matched = vals.length >= 2 && vals.every((v) => v === vals[0]);
		if (matched) state.matches++;
		// Drinking WYR: the minority drinks
		const minority = a === b ? null : a < b ? 'a' : 'b';
		if (ctx.config.drink && minority) for (const [id, v] of Object.entries(votes)) if (v === minority) state.sips[id] = (state.sips[id] || 0) + 1;
		state.result = { a, b, matched, minority };
	}
}

function allVoted(state, ctx) {
	return ctx.players.every((p) => state.votes[p.id] !== undefined);
}

export default {
	setup(ctx) {
		const state = {
			pile: [],
			current: null,
			phase: 'card',
			count: 0,
			turnOrder: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			votes: {},
			revealed: false,
			result: null,
			sips: {},
			matches: 0,
			limits: [],
			reshuffles: 0,
			paused: false,
			checkins: {},
			spin: null,
			water: false,
			deadline: null
		};
		state.pile = buildPile(ctx);
		advance(state, ctx, { advanceTurn: false });
		return state;
	},

	join(state, player) {
		state.turnOrder.push(player.id);
	},
	leave(state, playerId) {
		delete state.votes[playerId];
	},

	action(state, a, ctx) {
		const cfg = ctx.config;
		const current = state.turnOrder[state.turn];
		const isTurnOwner = !cfg.turns || a.playerId === current || a.playerId === ctx.hostId || a.playerId === 'system';
		switch (a.type) {
			case 'next':
				assert(!state.paused, 'Game is paused');
				assert(isTurnOwner, `It's ${nameOf(ctx, current)}'s turn`);
				if (['tally', 'who', 'choice'].includes(cfg.mode) && !state.revealed && Object.keys(state.votes).length) reveal(state, ctx);
				else advance(state, ctx);
				break;
			case 'skip': // "Pass" — swap the card, no penalty, same player
				assert(isTurnOwner, 'Only the current player can pass');
				if (cfg.mode === 'truthdare' && state.current) advance(state, ctx, { kind: state.current.type, advanceTurn: false });
				else {
					state.phase = state.phase === 'spun' ? 'spun' : 'card';
					const item = draw(state, ctx);
					resetRound(state);
					state.current = item ? present(item, state, ctx) : state.current;
				}
				break;
			case 'choose': {
				assert(isTurnOwner, `It's ${nameOf(ctx, current)}'s turn to choose`);
				assert(state.phase === 'choose', 'Not choosing right now');
				const kind = a.kind === 'random' ? (ctx.rand() < 0.5 ? 'truth' : 'dare') : a.kind === 'dare' ? 'dare' : 'truth';
				advance(state, ctx, { kind, advanceTurn: false });
				break;
			}
			case 'spin': {
				assert(state.phase === 'spin', 'Not spinning now');
				assert(isTurnOwner, `It's ${nameOf(ctx, current)}'s spin`);
				if (cfg.display === 'bottle') {
					const others = ctx.players.filter((p) => p.id !== current);
					const target = (others.length ? ctx.pick(others) : ctx.players[0]).id;
					state.spin = { target, turns: 3 + ctx.randInt(3), at: ctx.now() };
				} else {
					state.spin = { turns: 3 + ctx.randInt(3), at: ctx.now() };
				}
				state.phase = 'spun';
				const item = draw(state, ctx);
				resetRound(state);
				state.current = item ? present(item, state, ctx) : { text: 'Out of cards!' };
				state.count++;
				break;
			}
			case 'spinDone':
				break;
			case 'vote':
				assert(!state.revealed, 'Already revealed');
				if (cfg.mode === 'tally') state.votes[a.playerId] = !!a.value;
				else if (cfg.mode === 'choice') state.votes[a.playerId] = a.value === 'b' ? 'b' : 'a';
				else if (cfg.mode === 'who') {
					assert(ctx.players.some((p) => p.id === a.value), 'Pick a player');
					state.votes[a.playerId] = a.value;
				}
				if (allVoted(state, ctx)) reveal(state, ctx);
				break;
			case 'reveal':
				reveal(state, ctx);
				break;
			case 'addLimit': {
				const w = clampText(a.word, 40).toLowerCase();
				if (w && !state.limits.includes(w)) state.limits.push(w);
				break;
			}
			case 'clearLimits':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.limits = [];
				break;
			case 'pause':
				state.paused = !state.paused;
				if (!state.paused && state.phase === 'checkin') advance(state, ctx, { advanceTurn: false });
				state.pausedBy = state.paused ? a.playerId : null;
				break;
			case 'checkin': {
				assert(state.phase === 'checkin', 'No check-in now');
				const v = ['green', 'yellow', 'red'].includes(a.value) ? a.value : 'green';
				state.checkins[a.playerId] = v;
				if (v === 'red') {
					state.paused = true;
					state.pausedBy = a.playerId;
				}
				if (ctx.players.every((p) => state.checkins[p.id])) {
					const vals = Object.values(state.checkins);
					// A yellow from anyone turns the heat down a notch, right away (drop hotter cards still in the pile).
					if (vals.includes('yellow')) {
						const i = HEAT.indexOf(ctx.options.heat);
						if (i > 0) {
							ctx.options.heat = HEAT[i - 1];
							state.pile = byHeat(state.pile.filter((it) => !it.custom), ctx.options.heat).concat(state.pile.filter((it) => it.custom));						}
					}
					if (!vals.includes('red')) {
						state.phase = 'card';
						advance(state, ctx, { advanceTurn: false });
					}
				}
				break;
			}
			case 'sip': // manual sip/point adjust from scoreboard
				if (ctx.players.some((p) => p.id === a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				{
				// Talking games have no winner: finish with a recap instead of "everyone won".
				const counted = cfg.mode !== 'choice' || cfg.drink;
				const cards = `${state.count} card${state.count === 1 ? '' : 's'}`;
				const recap = cfg.match ? `You matched on ${state.matches} of ${cards}` : !counted || !Object.values(state.sips).some((n) => n > 0) ? `${cards} played together` : null;
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: counted ? state.sips[p.id] || 0 : 0 })), { recap });
			}
				state.over = true;
				break;
			default:
				throw new Error('Unknown action');
		}
	},

	view(state, playerId, ctx) {
		const cfg = ctx.config;
		const voted = Object.keys(state.votes);
		return {
			mode: cfg.mode,
			display: cfg.display || 'card',
			drink: !!cfg.drink,
			turns: !!cfg.turns,
			phase: state.phase,
			current: state.current,
			currentPlayer: cfg.turns ? state.turnOrder[state.turn] : null,
			count: state.count,
			left: state.pile.length,
			voted,
			myVote: playerId ? state.votes[playerId] : undefined,
			votes: state.revealed ? state.votes : null,
			revealed: state.revealed,
			result: state.result,
			sips: state.sips,
			matches: state.matches,
			limits: state.limits,
			paused: state.paused,
			pausedBy: state.pausedBy,
			checkins: state.phase === 'checkin' ? Object.keys(state.checkins) : null,
			myCheckin: playerId ? state.checkins?.[playerId] : null,
			spin: state.spin,
			water: state.water,
			deadline: state.deadline,
			over: !!state.over
		};
	}
};
