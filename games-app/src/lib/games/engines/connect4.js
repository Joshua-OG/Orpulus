// Four in a Row (7x6) with a minimax bot.
import { assert } from './_util.js';
import { makeSeats, isBot, finishSeats } from './_seats.js';

const W = 7;
const H = 6;
const idx = (c, r) => r * W + c; // r=0 is the top row

function drop(board, col) {
	for (let r = H - 1; r >= 0; r--) if (board[idx(col, r)] === null) return r;
	return -1;
}
function findWin(board) {
	const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
	for (let r = 0; r < H; r++)
		for (let c = 0; c < W; c++) {
			const v = board[idx(c, r)];
			if (v === null) continue;
			for (const [dc, dr] of dirs) {
				const cells = [0, 1, 2, 3].map((k) => [c + dc * k, r + dr * k]);
				if (cells.every(([x, y]) => x >= 0 && x < W && y >= 0 && y < H && board[idx(x, y)] === v)) return { seat: v, cells: cells.map(([x, y]) => idx(x, y)) };
			}
		}
	return null;
}
function scoreWindow(w, me) {
	const mine = w.filter((x) => x === me).length;
	const theirs = w.filter((x) => x === 1 - me).length;
	const empty = w.filter((x) => x === null).length;
	if (mine === 4) return 1000;
	if (mine === 3 && empty === 1) return 6;
	if (mine === 2 && empty === 2) return 2;
	if (theirs === 3 && empty === 1) return -8;
	return 0;
}
function evaluate(b, me) {
	let s = 0;
	for (let r = 0; r < H; r++) if (b[idx(3, r)] === me) s += 3;
	for (let r = 0; r < H; r++) for (let c = 0; c < W - 3; c++) s += scoreWindow([0, 1, 2, 3].map((k) => b[idx(c + k, r)]), me);
	for (let c = 0; c < W; c++) for (let r = 0; r < H - 3; r++) s += scoreWindow([0, 1, 2, 3].map((k) => b[idx(c, r + k)]), me);
	for (let r = 0; r < H - 3; r++) for (let c = 0; c < W - 3; c++) {
		s += scoreWindow([0, 1, 2, 3].map((k) => b[idx(c + k, r + k)]), me);
		s += scoreWindow([0, 1, 2, 3].map((k) => b[idx(c + 3 - k, r + k)]), me);
	}
	return s;
}
const ORDER = [3, 2, 4, 1, 5, 0, 6];
function negamax(b, depth, alpha, beta, turn, me) {
	const w = findWin(b);
	if (w) return w.seat === me ? 100000 + depth : -100000 - depth;
	if (b.every((x) => x !== null)) return 0;
	if (depth === 0) return evaluate(b, me);
	const maximizing = turn === me;
	let best = maximizing ? -Infinity : Infinity;
	for (const c of ORDER) {
		const r = drop(b, c);
		if (r < 0) continue;
		b[idx(c, r)] = turn;
		const v = negamax(b, depth - 1, alpha, beta, 1 - turn, me);
		b[idx(c, r)] = null;
		if (maximizing) {
			best = Math.max(best, v);
			alpha = Math.max(alpha, v);
		} else {
			best = Math.min(best, v);
			beta = Math.min(beta, v);
		}
		if (alpha >= beta) break;
	}
	return best;
}
function botMove(state, ctx) {
	const level = ctx.options.bot || 'medium';
	const valid = ORDER.filter((c) => drop(state.board, c) >= 0);
	if (level === 'easy' && ctx.rand() < 0.6) return ctx.pick(valid);
	const depth = level === 'hard' ? 6 : 4;
	let best = valid[0];
	let bestV = -Infinity;
	for (const c of valid) {
		const b = [...state.board];
		b[idx(c, drop(b, c))] = state.turn;
		const v = negamax(b, depth - 1, -Infinity, Infinity, 1 - state.turn, state.turn);
		if (v > bestV) {
			bestV = v;
			best = c;
		}
	}
	return best;
}
function play(state, ctx, col) {
	const r = drop(state.board, col);
	assert(r >= 0, 'That column is full');
	state.board[idx(col, r)] = state.turn;
	state.last = idx(col, r);
	state.moves++;
	const w = findWin(state.board);
	if (w || state.board.every((x) => x !== null)) {
		state.over = true;
		state.winner = w ? w.seat : null;
		state.cells = w?.cells ?? null;
		state.tally[w ? w.seat : 'draw']++;
		finishSeats(ctx, state.seats, state.winner);
		return;
	}
	state.turn = 1 - state.turn;
	if (isBot(state.seats[state.turn])) ctx.schedule(500, { type: 'bot', n: state.moves });
}

export default {
	setup(ctx) {
		const state = { seats: makeSeats(ctx), board: Array(W * H).fill(null), turn: 0, moves: 0, over: false, winner: null, cells: null, last: null, tally: { 0: 0, 1: 0, draw: 0 } };
		if (isBot(state.seats[0])) ctx.schedule(600, { type: 'bot', n: 0 });
		return state;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case 'move':
				assert(!state.over, 'Game over');
				assert(state.seats[state.turn] === a.playerId, 'Not your turn');
				play(state, ctx, Math.max(0, Math.min(W - 1, Number(a.col) | 0)));
				break;
			case 'bot':
				if (state.over || !isBot(state.seats[state.turn]) || a.n !== state.moves) return;
				play(state, ctx, botMove(state, ctx));
				break;
			case 'rematch':
				assert(state.over, 'Finish this one first');
				Object.assign(state, { board: Array(W * H).fill(null), turn: 0, moves: 0, over: false, winner: null, cells: null, last: null });
				state.seats.reverse();
				state.tally = { 0: state.tally[1], 1: state.tally[0], draw: state.tally.draw };
				if (isBot(state.seats[0])) ctx.schedule(600, { type: 'bot', n: 0 });
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				finishSeats(ctx, state.seats, state.tally[0] === state.tally[1] ? null : state.tally[0] > state.tally[1] ? 0 : 1);
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		return { W, H, seats: state.seats, mySeat: state.seats.indexOf(me), board: state.board, turn: state.turn, last: state.last, over: state.over, winner: state.winner, cells: state.cells, tally: state.tally };
	}
};
