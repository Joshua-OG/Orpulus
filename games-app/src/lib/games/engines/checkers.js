// Checkers (American rules): mandatory captures, multi-jumps, kings. Bot for solo play.
import { assert } from './_util.js';
import { makeSeats, isBot, finishSeats } from './_seats.js';

// board[r*8+c]: null | { s: seat, k: king }. Seat 0 starts at the bottom (rows 5-7) and moves up.
function initial() {
	const b = Array(64).fill(null);
	for (let r = 0; r < 8; r++)
		for (let c = 0; c < 8; c++) {
			if ((r + c) % 2 === 0) continue;
			if (r < 3) b[r * 8 + c] = { s: 1, k: false };
			if (r > 4) b[r * 8 + c] = { s: 0, k: false };
		}
	return b;
}
const dirsFor = (p) => (p.k ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : p.s === 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);
const inb = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

function jumpsFrom(b, i) {
	const p = b[i];
	const r = Math.floor(i / 8);
	const c = i % 8;
	const out = [];
	for (const [dr, dc] of dirsFor(p)) {
		const mr = r + dr, mc = c + dc, tr = r + 2 * dr, tc = c + 2 * dc;
		if (!inb(tr, tc)) continue;
		const mid = b[mr * 8 + mc];
		if (mid && mid.s !== p.s && !b[tr * 8 + tc]) out.push({ from: i, to: tr * 8 + tc, cap: mr * 8 + mc });
	}
	return out;
}
function stepsFrom(b, i) {
	const p = b[i];
	const r = Math.floor(i / 8);
	const c = i % 8;
	const out = [];
	for (const [dr, dc] of dirsFor(p)) {
		const tr = r + dr, tc = c + dc;
		if (inb(tr, tc) && !b[tr * 8 + tc]) out.push({ from: i, to: tr * 8 + tc, cap: null });
	}
	return out;
}
export function legalMoves(b, seat, chain = null) {
	if (chain !== null) return jumpsFrom(b, chain);
	const jumps = [];
	const steps = [];
	b.forEach((p, i) => {
		if (!p || p.s !== seat) return;
		jumps.push(...jumpsFrom(b, i));
		steps.push(...stepsFrom(b, i));
	});
	return jumps.length ? jumps : steps;
}
/** Applies a move. Returns true if the same piece must keep jumping. */
function apply(b, m) {
	const p = b[m.from];
	b[m.to] = p;
	b[m.from] = null;
	if (m.cap !== null) b[m.cap] = null;
	const row = Math.floor(m.to / 8);
	let crowned = false;
	if (!p.k && ((p.s === 0 && row === 0) || (p.s === 1 && row === 7))) {
		b[m.to] = { ...p, k: true };
		crowned = true;
	}
	return m.cap !== null && !crowned && jumpsFrom(b, m.to).length > 0;
}
function material(b, seat) {
	let s = 0;
	b.forEach((p, i) => {
		if (!p) return;
		const row = Math.floor(i / 8);
		const adv = p.s === 0 ? 7 - row : row;
		const v = (p.k ? 1.7 : 1) + (p.k ? 0 : adv * 0.04);
		s += p.s === seat ? v : -v;
	});
	return s;
}
function botPick(state, ctx) {
	const seat = state.turn;
	const moves = legalMoves(state.board, seat, state.chain);
	if ((ctx.options.bot || 'medium') === 'easy' && ctx.rand() < 0.5) return ctx.pick(moves);
	let best = null;
	let bestV = -Infinity;
	for (const m of moves) {
		const b = state.board.map((x) => (x ? { ...x } : null));
		const more = apply(b, m);
		let v;
		if (more) v = material(b, seat) + 0.5;
		else {
			const replies = legalMoves(b, 1 - seat);
			if (!replies.length) v = 999;
			else {
				v = Infinity;
				for (const rp of replies) {
					const b2 = b.map((x) => (x ? { ...x } : null));
					apply(b2, rp);
					v = Math.min(v, material(b2, seat));
				}
			}
		}
		v += ctx.rand() * 0.05;
		if (v > bestV) {
			bestV = v;
			best = m;
		}
	}
	return best;
}
function doMove(state, ctx, m) {
	const more = apply(state.board, m);
	state.last = m;
	state.moves++;
	if (more) state.chain = m.to;
	else {
		state.chain = null;
		state.turn = 1 - state.turn;
		if (!legalMoves(state.board, state.turn).length) {
			state.over = true;
			state.winner = 1 - state.turn;
			finishSeats(ctx, state.seats, state.winner);
			return;
		}
		if (state.moves > 300) {
			state.over = true;
			state.winner = null;
			finishSeats(ctx, state.seats, null);
			return;
		}
	}
	if (isBot(state.seats[state.turn])) ctx.schedule(more ? 450 : 700, { type: 'bot', n: state.moves });
}

export default {
	setup(ctx) {
		const state = { seats: makeSeats(ctx), board: initial(), turn: 0, chain: null, moves: 0, last: null, over: false, winner: null };
		if (isBot(state.seats[0])) ctx.schedule(800, { type: 'bot', n: 0 });
		return state;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case 'move': {
				assert(!state.over, 'Game over');
				assert(state.seats[state.turn] === a.playerId, 'Not your turn');
				const legal = legalMoves(state.board, state.turn, state.chain);
				const m = legal.find((x) => x.from === Number(a.from) && x.to === Number(a.to));
				assert(m, legal.some((x) => x.cap !== null) ? 'You must capture!' : 'Illegal move');
				doMove(state, ctx, m);
				break;
			}
			case 'bot': {
				if (state.over || !isBot(state.seats[state.turn]) || a.n !== state.moves) return;
				const m = botPick(state, ctx);
				if (m) doMove(state, ctx, m);
				break;
			}
			case 'resign':
				assert(!state.over && state.seats.includes(a.playerId), 'Not playing');
				state.over = true;
				state.winner = 1 - state.seats.indexOf(a.playerId);
				finishSeats(ctx, state.seats, state.winner);
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.over = true;
				finishSeats(ctx, state.seats, null);
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		const mySeat = state.seats.indexOf(me);
		return {
			seats: state.seats,
			mySeat,
			board: state.board,
			turn: state.turn,
			chain: state.chain,
			legal: !state.over && mySeat === state.turn ? legalMoves(state.board, state.turn, state.chain) : [],
			last: state.last,
			counts: [0, 1].map((s) => state.board.filter((p) => p?.s === s).length),
			over: state.over,
			winner: state.winner
		};
	}
};
