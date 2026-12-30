// Imposter: everyone gets the same secret word except the imposter, who only knows the category.
// Clues go round the circle (typed, or said out loud), then the group votes. A caught imposter
// can still steal the round by guessing the word. Several rounds, running score.
import { IMPOSTER_CATEGORIES, IMPOSTER_ADULT, IMPOSTER_BY_ID } from '../content/imposter.js';
import { assert, clampText, norm, fuzzyMatch, nameOf, zeroScores, scoreList } from './_util.js';
import { setPhase, isCurrentTimeout, isPlayer } from './_phase.js';

const REVEAL_SECS = 90;
const VOTE_SECS = 60;
const GUESS_SECS = 40;

const present = (s, ctx) => s.order.filter((id) => isPlayer(ctx, id));
const clueSecs = (s) => (s.mode === 'type' ? 40 : 25);

function startRound(state, ctx) {
	state.round++;
	const mixed = ctx.config?.pack === 'adult' ? IMPOSTER_ADULT : IMPOSTER_CATEGORIES;
	const pool = state.catId === 'mixed' ? mixed : [IMPOSTER_BY_ID[state.catId] ?? mixed[0]];
	let cat;
	let word;
	for (let tries = 0; tries < 30; tries++) {
		cat = ctx.pick(pool);
		word = ctx.pick(cat.words);
		if (!state.used.includes(word)) break;
	}
	state.used.push(word);
	state.cat = { id: cat.id, name: cat.name, emoji: cat.emoji };
	state.word = word;
	const ids = ctx.players.map((p) => p.id);
	const n = state.impCount === 'auto' ? (ids.length >= 8 ? 2 : 1) : Math.min(Number(state.impCount) || 1, Math.max(1, ids.length - 2));
	state.imposters = ctx.shuffle(ids).slice(0, n);
	// Speaking order: an imposter never has to go first (they'd have nothing to go on).
	let order = ctx.shuffle(ids);
	while (order.length > 1 && state.imposters.includes(order[0])) order = [...order.slice(1), order[0]];
	state.order = order;
	state.clues = Object.fromEntries(ids.map((id) => [id, []]));
	state.ready = {};
	state.votes = {};
	state.clueRound = 1;
	state.turnIdx = 0;
	state.outcome = null;
	setPhase(state, ctx, 'reveal', REVEAL_SECS);
}

function beginClues(state, ctx) {
	state.clueRound = 1;
	state.turnIdx = -1;
	nextSpeaker(state, ctx);
}

function nextSpeaker(state, ctx) {
	const order = state.order;
	for (;;) {
		state.turnIdx++;
		if (state.turnIdx >= order.length) {
			if (state.clueRound >= state.clueRounds) return afterClues(state, ctx);
			state.clueRound++;
			state.turnIdx = 0;
		}
		if (isPlayer(ctx, order[state.turnIdx])) break;
	}
	setPhase(state, ctx, 'clue', clueSecs(state));
}

function afterClues(state, ctx) {
	if (state.discuss > 0) setPhase(state, ctx, 'discuss', state.discuss);
	else setPhase(state, ctx, 'vote', VOTE_SECS);
}

function resolveVote(state, ctx) {
	const tally = {};
	for (const t of Object.values(state.votes)) tally[t] = (tally[t] || 0) + 1;
	const max = Math.max(0, ...Object.values(tally));
	const top = Object.keys(tally).filter((k) => tally[k] === max);
	const accused = top.length === 1 ? top[0] : null;
	state.outcome = { tally, accused, tie: top.length > 1 || max === 0 };
	if (accused && state.imposters.includes(accused)) {
		state.outcome.caught = true;
		return setPhase(state, ctx, 'guess', GUESS_SECS);
	}
	endRound(state, ctx, 'imposter', accused ? `${nameOf(ctx, accused)} was innocent!` : 'The vote was split — nobody was caught.');
}

function endRound(state, ctx, winner, why) {
	ctx.clearTimers();
	const o = state.outcome ?? { tally: {}, accused: null };
	o.winner = winner;
	o.why = why;
	o.word = state.word;
	o.imposters = state.imposters;
	const gained = {};
	for (const id of Object.keys(state.scores)) {
		const imp = state.imposters.includes(id);
		let g = 0;
		if (winner === 'crew' && !imp) g += 2;
		if (winner === 'imposter' && imp) g += 3;
		if (winner === 'stolen' && imp) g += 2;
		if (!imp && state.imposters.includes(state.votes[id])) g += 1; // sharp eyes
		if (g) {
			state.scores[id] += g;
			gained[id] = g;
		}
	}
	o.gained = gained;
	state.outcome = o;
	state.history.push({ round: state.round, word: state.word, imposters: state.imposters, winner });
	state.phase = 'result';
	state.deadline = 0;
	state.secs = 0;
}

function finishGame(state, ctx) {
	ctx.clearTimers();
	state.phase = 'over';
	state.deadline = 0;
	ctx.finish(scoreList(state.scores).filter((s) => isPlayer(ctx, s.playerId)));
}

export default {
	setup(ctx) {
		const o = ctx.options;
		const state = {
			catId: o.category || 'mixed',
			impCount: o.imposters || 'auto',
			mode: o.clueMode === 'type' ? 'type' : 'say',
			clueRounds: Math.max(1, Math.min(3, Number(o.clueRounds) || 2)),
			discuss: Math.max(0, Math.min(300, Number(o.discuss ?? 60))),
			hint: o.hint !== false,
			totalRounds: Math.max(1, Math.min(10, Number(o.rounds) || 3)),
			round: 0,
			used: [],
			history: [],
			scores: zeroScores(ctx.players)
		};
		startRound(state, ctx);
		return state;
	},

	action(state, a, ctx) {
		const me = a.playerId;
		const speaker = state.order[state.turnIdx];
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'reveal') beginClues(state, ctx);
			else if (state.phase === 'clue') {
				state.clues[speaker]?.push('…');
				nextSpeaker(state, ctx);
			} else if (state.phase === 'discuss') setPhase(state, ctx, 'vote', VOTE_SECS);
			else if (state.phase === 'vote') resolveVote(state, ctx);
			else if (state.phase === 'guess') endRound(state, ctx, 'crew', `${nameOf(ctx, state.outcome.accused)} ran out of time to guess.`);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'ready': {
				assert(state.phase === 'reveal', 'Already started');
				state.ready[me] = true;
				if (present(state, ctx).every((id) => state.ready[id])) beginClues(state, ctx);
				return;
			}
			case 'clue': {
				assert(state.phase === 'clue', 'Not clue time');
				assert(me === speaker || me === ctx.hostId, `It's ${nameOf(ctx, speaker)}'s turn`);
				let text = clampText(a.text, 40);
				if (state.mode === 'type') {
					assert(text, 'Type a clue');
					if (!state.imposters.includes(speaker)) assert(!norm(text).includes(norm(state.word)), "Don't say the word!");
				} else text = text || '🗣️';
				state.clues[speaker].push(text);
				nextSpeaker(state, ctx);
				return;
			}
			case 'vote': {
				assert(state.phase === 'vote' || state.phase === 'discuss', 'Not voting yet');
				assert(isPlayer(ctx, me), 'Only players vote');
				assert(a.target !== me && isPlayer(ctx, a.target), 'Pick someone else');
				if (state.phase === 'discuss') setPhase(state, ctx, 'vote', VOTE_SECS);
				state.votes[me] = a.target;
				if (present(state, ctx).every((id) => state.votes[id])) resolveVote(state, ctx);
				return;
			}
			case 'guess': {
				assert(state.phase === 'guess', 'Not guessing');
				const acc = state.outcome.accused;
				assert(me === acc || me === ctx.hostId, 'Only the caught imposter guesses');
				const g = clampText(a.text, 40);
				assert(g, 'Type a guess');
				state.outcome.guess = g;
				if (fuzzyMatch(g, state.word)) endRound(state, ctx, 'stolen', `${nameOf(ctx, acc)} was caught… but guessed “${state.word}”!`);
				else endRound(state, ctx, 'crew', `Caught! ${nameOf(ctx, acc)} guessed “${g}”.`);
				return;
			}
			case 'skip': {
				assert(me === ctx.hostId, 'Host only');
				if (state.phase === 'reveal') beginClues(state, ctx);
				else if (state.phase === 'clue') {
					state.clues[speaker]?.push('…');
					nextSpeaker(state, ctx);
				} else if (state.phase === 'discuss') setPhase(state, ctx, 'vote', VOTE_SECS);
				else if (state.phase === 'vote') resolveVote(state, ctx);
				return;
			}
			case 'next': {
				assert(me === ctx.hostId, 'Host only');
				assert(state.phase === 'result', 'Round still going');
				if (state.round >= state.totalRounds) return finishGame(state, ctx);
				startRound(state, ctx);
				return;
			}
			case 'end':
				assert(me === ctx.hostId, 'Host only');
				return finishGame(state, ctx);
			default:
				throw new Error('Unknown action');
		}
	},

	leave(state, playerId, ctx) {
		if (state.phase === 'over' || state.phase === 'result') return;
		const left = ctx.players.filter((p) => p.id !== playerId);
		const stillHere = (id) => left.some((p) => p.id === id);
		if (!state.imposters.some(stillHere)) {
			state.outcome = state.outcome ?? { tally: {}, accused: null };
			return endRound(state, { ...ctx, players: left }, 'crew', 'The imposter left the game!');
		}
		const lctx = { ...ctx, players: left };
		if (state.phase === 'clue' && state.order[state.turnIdx] === playerId) nextSpeaker(state, lctx);
		else if (state.phase === 'reveal' && state.order.filter(stillHere).every((id) => state.ready[id])) beginClues(state, lctx);
		else if (state.phase === 'vote' && state.order.filter(stillHere).every((id) => state.votes[id])) resolveVote(state, lctx);
		else if (state.phase === 'guess' && state.outcome?.accused === playerId) endRound(state, lctx, 'crew', 'The imposter left mid-guess!');
	},

	view(state, me) {
		const amImp = !!me && state.imposters.includes(me);
		const reveal = state.phase === 'result' || state.phase === 'over';
		const isCrew = !!me && !amImp && state.order.includes(me);
		return {
			phase: state.phase,
			round: state.round,
			totalRounds: state.totalRounds,
			deadline: state.deadline,
			secs: state.secs,
			mode: state.mode,
			clueRound: state.clueRound,
			clueRounds: state.clueRounds,
			order: state.order,
			speaker: state.phase === 'clue' ? state.order[state.turnIdx] : null,
			// The category is public when the hint is on (the imposter gets it too); otherwise only the crew knows.
			category: state.hint || isCrew || reveal ? state.cat : null,
			myWord: isCrew ? state.word : null,
			amImposter: amImp,
			partners: amImp ? state.imposters.filter((id) => id !== me) : [],
			imposterCount: state.imposters.length,
			clues: state.clues,
			ready: Object.keys(state.ready),
			voted: Object.keys(state.votes),
			myVote: me ? (state.votes[me] ?? null) : null,
			accused: state.phase === 'guess' ? state.outcome?.accused : null,
			outcome: reveal ? { ...state.outcome, votes: state.votes } : null,
			scores: state.scores,
			history: reveal ? state.history : state.history.map((h) => ({ round: h.round, winner: h.winner }))
		};
	}
};
