// Ludo: race four tokens around the board and into your home column. Roll a 6 to leave the yard.
import { assert, nameOf } from './_util.js';

// progress: -1 yard, 0..50 main track (relative to the seat's start), 51..56 home column (56 = home)
const TRACK = 52;
const HOME = 56;
const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const COLORS = ['red', 'green', 'yellow', 'blue'];

const absOf = (seat, prog) => (prog >= 0 && prog <= 50 ? (seat * 13 + prog) % TRACK : null);

function legal(state, seatIdx, die) {
	const out = [];
	state.tokens[seatIdx].forEach((p, t) => {
		if (p === HOME) return;
		if (p === -1) {
			if (die === 6) out.push(t);
			return;
		}
		if (p + die <= HOME) out.push(t);
	});
	return out;
}
function nextSeat(state, ctx) {
	const n = state.seats.length;
	for (let k = 1; k <= n; k++) {
		const i = (state.turn + k) % n;
		if (!state.finished.includes(i)) return i;
	}
	return state.turn;
}

export default {
	setup(ctx) {
		const ids = ctx.shuffle(ctx.players.map((p) => p.id)).slice(0, 4);
		const colorIdx = ids.length === 2 ? [0, 2] : ids.map((_, i) => i);
		return {
			seats: ids.map((id, i) => ({ id, color: COLORS[colorIdx[i]], c: colorIdx[i] })),
			tokens: ids.map(() => [-1, -1, -1, -1]),
			turn: 0,
			die: null,
			rolls: 0,
			sixes: 0,
			phase: 'roll',
			movable: [],
			log: [],
			finished: [],
			over: false
		};
	},
	action(state, a, ctx) {
		const seat = state.seats[state.turn];
		const mine = a.playerId === seat.id || (a.playerId === ctx.hostId && !ctx.players.some((p) => p.id === seat.id));
		const say = (m) => {
			state.log.unshift(m);
			state.log = state.log.slice(0, 6);
		};
		const endTurn = (again) => {
			state.phase = 'roll';
			state.movable = [];
			if (!again) {
				state.sixes = 0;
				state.turn = nextSeat(state, ctx);
			}
		};
		switch (a.type) {
			case 'roll': {
				assert(!state.over, 'Game over');
				assert(mine, `It's ${nameOf(ctx, seat.id)}'s turn`);
				assert(state.phase === 'roll', 'Move a token first');
				const die = 1 + ctx.randInt(6);
				state.die = die;
				state.rolls++;
				if (die === 6) state.sixes++;
				if (state.sixes === 3) {
					say(`${nameOf(ctx, seat.id)} rolled three 6s — turn lost!`);
					endTurn(false);
					break;
				}
				const moves = legal(state, state.turn, die);
				if (!moves.length) {
					say(`${nameOf(ctx, seat.id)} rolled ${die} — no moves.`);
					endTurn(false);
				} else if (moves.length === 1 || new Set(moves.map((t) => state.tokens[state.turn][t])).size === 1) {
					move(state, ctx, moves[0], say, endTurn);
				} else {
					state.phase = 'move';
					state.movable = moves;
				}
				break;
			}
			case 'move':
				assert(state.phase === 'move' && mine, 'Not your move');
				assert(state.movable.includes(Number(a.token)), 'That token cannot move');
				move(state, ctx, Number(a.token), say, endTurn);
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.over = true;
				ctx.finish(ctx.players.map((p) => {
					const i = state.seats.findIndex((s) => s.id === p.id);
					const fin = state.finished.indexOf(i);
					return { playerId: p.id, score: fin >= 0 ? 1000 - fin : i >= 0 ? state.tokens[i].reduce((s, x) => s + Math.max(0, x), 0) : 0 };
				}));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state) {
		return {
			seats: state.seats,
			tokens: state.tokens,
			turn: state.turn,
			die: state.die,
			rolls: state.rolls,
			phase: state.phase,
			movable: state.movable,
			log: state.log,
			finished: state.finished,
			over: state.over,
			safe: [...SAFE]
		};
	}
};

function move(state, ctx, t, say, endTurn) {
	const si = state.turn;
	const seat = state.seats[si];
	const die = state.die;
	const cur = state.tokens[si][t];
	const next = cur === -1 ? 0 : cur + die;
	state.tokens[si][t] = next;
	let captured = false;
	const abs = absOf(seat.c, next);
	if (abs !== null && !SAFE.has(abs)) {
		state.seats.forEach((other, oi) => {
			if (oi === si) return;
			state.tokens[oi].forEach((p, ot) => {
				if (absOf(other.c, p) === abs) {
					state.tokens[oi][ot] = -1;
					captured = true;
					say(`💥 ${nameOf(ctx, seat.id)} sent ${nameOf(ctx, other.id)} back to the yard!`);
				}
			});
		});
	}
	let reachedHome = false;
	if (next === HOME) {
		reachedHome = true;
		say(`🏠 ${nameOf(ctx, seat.id)} got a token home!`);
		if (state.tokens[si].every((p) => p === HOME)) {
			state.finished.push(si);
			say(`🏆 ${nameOf(ctx, seat.id)} finished #${state.finished.length}!`);
			if (state.finished.length >= state.seats.length - 1) {
				state.over = true;
				const order = [...state.finished, ...state.seats.map((_, i) => i).filter((i) => !state.finished.includes(i))];
				ctx.finish(ctx.players.map((p) => {
					const i = state.seats.findIndex((s) => s.id === p.id);
					return { playerId: p.id, score: i >= 0 ? state.seats.length - order.indexOf(i) : 0 };
				}));
				return;
			}
			return endTurn(false);
		}
	}
	endTurn(die === 6 || captured || reachedHome);
}
