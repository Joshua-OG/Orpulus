// Describe engine: Forbidden Words (describe without the banned words) and Charades (act it out).
// The describer rotates. Guessers type guesses (auto-checked) or the describer awards a shouted guess.
import { FORBIDDEN, CHARADES } from '../content/party.js';
import { assert, clampText, fuzzyMatch, zeroScores, nextTurn, fresh, markShown } from './_util.js';
import { setPhase, isCurrentTimeout, isPlayer } from './_phase.js';

const BREAK_SECS = 8;

function draw(state, ctx) {
	// pop() takes from the end, so reverse: least-recently-played words come out first.
	if (!state.pile.length) state.pile = fresh(ctx, 'describe', state.source).reverse();
	state.card = state.pile.pop();
	markShown(ctx, 'describe', state.card);
	state.buzzes = {};
}
function startTurn(state, ctx) {
	state.turnLog = [];
	draw(state, ctx);
	setPhase(state, ctx, 'turn', Number(ctx.options.timer) || 60);
}
function endTurn(state, ctx) {
	state.done++;
	const total = state.rounds * state.order.length;
	if (state.done >= total) {
		state.phase = 'done';
		ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
		return;
	}
	state.turn = nextTurn(state.order, state.turn, ctx);
	setPhase(state, ctx, 'break', BREAK_SECS);
}
function got(state, ctx, guesser) {
	const describer = state.order[state.turn];
	state.scores[describer] = (state.scores[describer] || 0) + 1;
	if (guesser) state.scores[guesser] = (state.scores[guesser] || 0) + 1;
	state.turnLog.push({ word: state.card.word ?? state.card, ok: true, by: guesser });
	draw(state, ctx);
}

export default {
	setup(ctx) {
		const act = !!ctx.config.act;
		const state = {
			act,
			source: act ? CHARADES.map((w) => ({ word: w })) : FORBIDDEN,
			pile: [],
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			done: 0,
			rounds: Number(ctx.options.rounds) || 3,
			scores: zeroScores(ctx.players),
			guesses: []
		};
		setPhase(state, ctx, 'break', 5);
		state.card = null;
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const describer = state.order[state.turn];
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'break') startTurn(state, ctx);
			else if (state.phase === 'turn') endTurn(state, ctx);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'begin':
				assert(state.phase === 'break', 'Already going');
				assert(a.playerId === describer || a.playerId === ctx.hostId, 'Only the describer can start');
				startTurn(state, ctx);
				break;
			case 'guess': {
				assert(state.phase === 'turn', 'Not guessing now');
				assert(a.playerId !== describer, 'You are describing!');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot guess');
				const text = clampText(a.text, 40);
				const ok = fuzzyMatch(text, state.card.word);
				state.guesses.unshift({ by: a.playerId, text, ok });
				state.guesses = state.guesses.slice(0, 12);
				if (ok) got(state, ctx, a.playerId);
				break;
			}
			case 'got': // describer awards a shouted answer
				assert(state.phase === 'turn' && a.playerId === describer, 'Describer only');
				got(state, ctx, isPlayer(ctx, a.guesser) && a.guesser !== describer ? a.guesser : null);
				break;
			case 'pass':
				assert(state.phase === 'turn' && a.playerId === describer, 'Describer only');
				state.turnLog.push({ word: state.card.word, ok: false });
				draw(state, ctx);
				break;
			case 'buzz': {
				// Someone heard a forbidden word: 2 buzzes (or the host) costs the describer a point.
				assert(state.phase === 'turn' && !state.act, 'Nothing to buzz');
				assert(a.playerId !== describer, "Can't buzz yourself");
				state.buzzes[a.playerId] = true;
				const need = Math.min(2, ctx.players.length - 1);
				if (Object.keys(state.buzzes).length >= need || a.playerId === ctx.hostId) {
					state.scores[describer] = (state.scores[describer] || 0) - 1;
					state.turnLog.push({ word: state.card.word, ok: false, buzzed: true });
					draw(state, ctx);
				}
				break;
			}
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.phase = 'done';
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		const describer = state.order[state.turn];
		const isD = me === describer;
		return {
			act: state.act,
			phase: state.phase,
			describer,
			deadline: state.deadline,
			secs: state.secs,
			card: isD && state.phase === 'turn' ? state.card : null,
			guesses: state.guesses,
			turnLog: state.turnLog || [],
			buzzes: Object.keys(state.buzzes || {}),
			turnNo: state.done + 1,
			totalTurns: state.rounds * state.order.length,
			scores: state.scores
		};
	}
};
