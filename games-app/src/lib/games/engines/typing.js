// Typing Racer: everyone types the same passage; live progress; WPM ranking per round.
import { TYPING } from '../content/party.js';
import { assert, zeroScores, fresh } from './_util.js';
import { setPhase, isCurrentTimeout, isPlayer } from './_phase.js';

const COUNTDOWN = 4;
const RACE_SECS = 120;

function start(state, ctx) {
	state.text = state.passages[state.round % state.passages.length];
	state.progress = {};
	state.finish = {};
	setPhase(state, ctx, 'countdown', COUNTDOWN);
}
function endRace(state, ctx) {
	const ranked = Object.entries(state.finish).sort((a, b) => a[1].ms - b[1].ms);
	const pts = [10, 7, 5, 4, 3, 2, 1];
	ranked.forEach(([id], i) => (state.scores[id] = (state.scores[id] || 0) + (pts[i] ?? 1)));
	state.lastRanking = ranked.map(([id, f]) => ({ id, ...f }));
	setPhase(state, ctx, 'results', 0);
}

export default {
	setup(ctx) {
		const state = { passages: fresh(ctx, 'typing', TYPING, Number(ctx.options.rounds) || 3), round: 0, rounds: Number(ctx.options.rounds) || 3, scores: zeroScores(ctx.players), best: {} };
		start(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'countdown') {
				state.startedAt = ctx.now();
				setPhase(state, ctx, 'race', RACE_SECS);
			} else if (state.phase === 'race') endRace(state, ctx);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'progress': {
				assert(state.phase === 'race', 'Not racing');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot race');
				if (state.finish[a.playerId]) return;
				const chars = Math.max(0, Math.min(state.text.length, Math.round(Number(a.chars) || 0)));
				state.progress[a.playerId] = chars;
				if (chars >= state.text.length && a.typed === state.text) {
					const ms = Math.max(1000, ctx.now() - state.startedAt);
					const wpm = Math.round((state.text.length / 5) / (ms / 60000));
					const acc = Math.max(0, Math.min(100, Math.round(Number(a.accuracy) || 100)));
					state.finish[a.playerId] = { ms, wpm, acc, place: Object.keys(state.finish).length + 1 };
					state.best[a.playerId] = Math.max(state.best[a.playerId] || 0, wpm);
					if (ctx.players.every((p) => state.finish[p.id])) endRace(state, ctx);
				}
				break;
			}
			case 'next':
				assert(a.playerId === ctx.hostId || ctx.players.length === 1, 'Host only');
				assert(state.phase === 'results', 'Race not finished');
				state.round++;
				if (state.round >= state.rounds) {
					state.phase = 'done';
					ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: ctx.players.length === 1 ? state.best[p.id] || 0 : state.scores[p.id] || 0 })));
				} else start(state, ctx);
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.phase = 'done';
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state) {
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.rounds,
			text: state.text,
			deadline: state.deadline,
			secs: state.secs,
			startedAt: state.startedAt,
			progress: state.progress,
			finish: state.finish,
			ranking: state.lastRanking,
			scores: state.scores,
			best: state.best
		};
	}
};
