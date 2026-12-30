// Reaction engine: Reaction Duel (fastest tap), Last One Standing (slowest is out), Thumb Master (slowest drinks).
import { assert, zeroScores } from './_util.js';
import { isPlayer } from './_phase.js';

const MIN_MS = 90;

function arm(state, ctx) {
	state.round++;
	state.taps = {};
	state.phase = 'wait';
	state.result = null;
	const delay = 1800 + ctx.randInt(4200);
	state.goAt = ctx.now() + delay;
	state.armedN = (state.armedN || 0) + 1;
	ctx.schedule(delay, { type: 'go', n: state.armedN });
}
function resolve(state, ctx) {
	if (state.phase !== 'go' && state.phase !== 'wait') return;
	const contenders = ctx.players.filter((p) => !state.out.includes(p.id));
	const valid = Object.entries(state.taps).filter(([, t]) => !t.early).sort((a, b) => a[1].ms - b[1].ms);
	const early = Object.entries(state.taps).filter(([, t]) => t.early).map(([id]) => id);
	const missed = contenders.filter((p) => !state.taps[p.id]).map((p) => p.id);
	const mode = state.mode;
	let loser = null;
	let winner = valid[0]?.[0] ?? null;
	if (mode === 'duel') {
		if (winner) state.scores[winner] += 1;
		for (const id of early) state.scores[id] -= 1;
	} else {
		// slowest valid tap, or anyone who jumped early / didn't tap
		const worst = [...early, ...missed];
		loser = worst.length ? worst[ctx.randInt(worst.length)] : valid.length > 1 ? valid[valid.length - 1][0] : null;
		if (mode === 'gauntlet' && loser) state.out.push(loser);
		if (mode === 'thumb' && loser) state.sips[loser] = (state.sips[loser] || 0) + 1;
		for (const [id] of valid) if (id !== loser) state.scores[id] += 1;
	}
	state.result = { ranking: valid.map(([id, t]) => ({ id, ms: t.ms })), early, missed, winner, loser };
	state.phase = 'result';
	const left = ctx.players.filter((p) => !state.out.includes(p.id));
	if ((mode === 'gauntlet' && left.length <= 1) || (mode !== 'gauntlet' && state.round >= state.rounds)) {
		state.phase = 'over';
		if (mode === 'gauntlet') {
			if (left[0]) state.scores[left[0].id] += 100;
		}
		ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: mode === 'thumb' ? -(state.sips[p.id] || 0) : state.scores[p.id] || 0 })));
	} else ctx.schedule(4500, { type: 'autoArm', n: state.armedN });
}

export default {
	setup(ctx) {
		const mode = ctx.config.mode || 'duel';
		const state = { mode, round: 0, rounds: Number(ctx.options.rounds) || (mode === 'gauntlet' ? 99 : 5), scores: zeroScores(ctx.players), sips: {}, out: [], taps: {}, best: {} };
		state.phase = 'ready';
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
		if (state.mode === 'gauntlet' && state.round > 0) state.out.push(p.id);
	},
	action(state, a, ctx) {
		switch (a.type) {
			case 'arm':
				assert(state.phase === 'ready' || state.phase === 'result', 'Round in progress');
				assert(a.playerId === ctx.hostId || a.playerId === 'system' || ctx.players.length === 1, 'Host starts each round');
				arm(state, ctx);
				break;
			case 'autoArm':
				if (a.n === state.armedN && state.phase === 'result') arm(state, ctx);
				break;
			case 'go':
				if (a.n !== state.armedN || state.phase !== 'wait') return;
				state.phase = 'go';
				state.goAt = ctx.now();
				ctx.schedule(3000, { type: 'close', n: state.armedN });
				break;
			case 'close':
				if (a.n === state.armedN) resolve(state, ctx);
				break;
			case 'tap': {
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot play');
				assert(!state.out.includes(a.playerId), "You're out — cheer the others on!");
				assert(state.phase === 'wait' || state.phase === 'go', 'Not now');
				if (state.taps[a.playerId]) return;
				if (state.phase === 'wait') state.taps[a.playerId] = { early: true };
				else {
					// Trust the client's measured reaction (it saw the GO locally) but sanity-check against the server clock.
					const serverMs = ctx.now() - state.goAt;
					const ms = Math.round(Math.max(MIN_MS, Math.min(Number(a.ms) || serverMs, serverMs + 50, 3000)));
					state.taps[a.playerId] = { ms };
					if (!state.best[a.playerId] || ms < state.best[a.playerId]) state.best[a.playerId] = ms;
				}
				const contenders = ctx.players.filter((p) => !state.out.includes(p.id));
				if (contenders.every((p) => state.taps[p.id])) resolve(state, ctx);
				break;
			}
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.phase = 'over';
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.mode === 'thumb' ? -(state.sips[p.id] || 0) : state.scores[p.id] || 0 })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		return {
			mode: state.mode,
			phase: state.phase,
			round: state.round,
			rounds: state.mode === 'gauntlet' ? null : state.rounds,
			goAt: state.phase === 'go' ? state.goAt : null,
			tapped: Object.keys(state.taps),
			myTap: me ? state.taps[me] ?? null : null,
			out: state.out,
			result: state.result,
			scores: state.scores,
			sips: state.sips,
			best: state.best
		};
	}
};
