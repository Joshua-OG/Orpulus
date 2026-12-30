// Dots & Boxes for 2-4 players. Close a box: claim it and go again.
import { assert, nextTurn, zeroScores, nameOf } from './_util.js';

// Lines: horizontal h[r][c] (r: 0..n, c: 0..n-1), vertical v[r][c] (r: 0..n-1, c: 0..n)
function boxesClosed(state, kind, r, c) {
	const n = state.n;
	const done = [];
	const full = (br, bc) => state.h[br][bc] !== null && state.h[br + 1][bc] !== null && state.v[br][bc] !== null && state.v[br][bc + 1] !== null;
	const check = (br, bc) => {
		if (br >= 0 && bc >= 0 && br < n && bc < n && state.boxes[br][bc] === null && full(br, bc)) done.push([br, bc]);
	};
	if (kind === 'h') {
		check(r - 1, c);
		check(r, c);
	} else {
		check(r, c - 1);
		check(r, c);
	}
	return done;
}

export default {
	setup(ctx) {
		const n = Math.max(3, Math.min(8, Number(ctx.options.size) || 5)) - 1; // dots -> boxes
		return {
			n,
			h: Array.from({ length: n + 1 }, () => Array(n).fill(null)),
			v: Array.from({ length: n }, () => Array(n + 1).fill(null)),
			boxes: Array.from({ length: n }, () => Array(n).fill(null)),
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			scores: zeroScores(ctx.players),
			last: null,
			over: false
		};
	},
	action(state, a, ctx) {
		const cur = state.order[state.turn];
		switch (a.type) {
			case 'line': {
				assert(!state.over, 'Game over');
				assert(a.playerId === cur, `It's ${nameOf(ctx, cur)}'s turn`);
				const kind = a.kind === 'v' ? 'v' : 'h';
				const r = Number(a.r) | 0;
				const c = Number(a.c) | 0;
				const grid = state[kind];
				assert(grid[r] && grid[r][c] === null, 'Pick an empty line');
				grid[r][c] = cur;
				state.last = { kind, r, c };
				const closed = boxesClosed(state, kind, r, c);
				for (const [br, bc] of closed) state.boxes[br][bc] = cur;
				state.scores[cur] += closed.length;
				if (state.boxes.every((row) => row.every((b) => b !== null))) {
					state.over = true;
					ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
				} else if (!closed.length) state.turn = nextTurn(state.order, state.turn, ctx);
				break;
			}
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.over = true;
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state) {
		return { n: state.n, h: state.h, v: state.v, boxes: state.boxes, turn: state.order[state.turn], order: state.order, scores: state.scores, last: state.last, over: state.over };
	}
};
