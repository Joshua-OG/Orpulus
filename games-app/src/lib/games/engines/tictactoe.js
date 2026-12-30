// Tic-Tac-Toe with an optional bot (easy / medium / unbeatable).
import { assert } from './_util.js';
import { makeSeats, isBot, finishSeats } from './_seats.js';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winnerOf = (b) => {
	for (const l of LINES) if (b[l[0]] !== null && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { seat: b[l[0]], line: l };
	return b.every((x) => x !== null) ? { seat: null, line: null } : null;
};
function minimax(b, turn, me) {
	const w = winnerOf(b);
	if (w) return { score: w.seat === null ? 0 : w.seat === me ? 10 : -10 };
	let best = { score: turn === me ? -Infinity : Infinity, move: -1 };
	for (let i = 0; i < 9; i++) {
		if (b[i] !== null) continue;
		b[i] = turn;
		const s = minimax(b, 1 - turn, me).score * 0.9;
		b[i] = null;
		if (turn === me ? s > best.score : s < best.score) best = { score: s, move: i };
	}
	return best;
}
function botMove(state, ctx) {
	const free = state.board.map((x, i) => (x === null ? i : -1)).filter((i) => i >= 0);
	const level = ctx.options.bot || 'medium';
	const smart = level === 'hard' || (level === 'medium' && ctx.rand() < 0.7);
	return smart ? minimax([...state.board], state.turn, state.turn).move : ctx.pick(free);
}
function play(state, ctx, i) {
	state.board[i] = state.turn;
	state.last = i;
	const w = winnerOf(state.board);
	if (w) {
		state.over = true;
		state.winner = w.seat;
		state.line = w.line;
		state.tally[w.seat === null ? 'draw' : w.seat]++;
		finishSeats(ctx, state.seats, w.seat);
		return;
	}
	state.turn = 1 - state.turn;
	if (isBot(state.seats[state.turn])) ctx.schedule(600, { type: 'bot', n: state.moves });
	state.moves++;
}

export default {
	setup(ctx) {
		const state = { seats: makeSeats(ctx), board: Array(9).fill(null), turn: 0, moves: 0, over: false, winner: null, line: null, tally: { 0: 0, 1: 0, draw: 0 } };
		if (isBot(state.seats[0])) ctx.schedule(700, { type: 'bot', n: 0 });
		return state;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case 'move': {
				assert(!state.over, 'Game over');
				assert(state.seats[state.turn] === a.playerId, 'Not your turn');
				const i = Number(a.index);
				assert(state.board[i] === null, 'Taken');
				play(state, ctx, i);
				break;
			}
			case 'bot':
				if (state.over || !isBot(state.seats[state.turn])) return;
				play(state, ctx, botMove(state, ctx));
				break;
			case 'rematch':
				assert(state.over, 'Finish this one first');
				state.board = Array(9).fill(null);
				state.seats.reverse();
				state.turn = 0;
				state.moves = 0;
				state.over = false;
				state.winner = null;
				state.line = null;
				state.tally = { 0: state.tally[1], 1: state.tally[0], draw: state.tally.draw };
				if (isBot(state.seats[0])) ctx.schedule(700, { type: 'bot', n: 0 });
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
		return { seats: state.seats, mySeat: state.seats.indexOf(me), board: state.board, turn: state.turn, last: state.last, over: state.over, winner: state.winner, line: state.line, tally: state.tally };
	}
};
