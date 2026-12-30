// Chess via chess.js, with a friendly alpha-beta bot (Beginner / Club / Tough).
import { Chess } from 'chess.js';
import { assert } from './_util.js';
import { makeSeats, isBot, finishSeats } from './_seats.js';

const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const CENTER = (sq) => {
	const f = sq.charCodeAt(0) - 97;
	const r = Number(sq[1]) - 1;
	return 6 - (Math.abs(3.5 - f) + Math.abs(3.5 - r));
};

function evaluate(game, color) {
	let s = 0;
	const board = game.board();
	for (const row of board)
		for (const p of row) {
			if (!p) continue;
			let v = VAL[p.type];
			if (p.type === 'n' || p.type === 'b' || p.type === 'p') v += CENTER(p.square) * (p.type === 'p' ? 2 : 4);
			if (p.type === 'p') v += (p.color === 'w' ? Number(p.square[1]) - 2 : 7 - Number(p.square[1])) * 6;
			s += p.color === color ? v : -v;
		}
	return s;
}
function ordered(game) {
	return game.moves({ verbose: true }).sort((a, b) => (b.captured ? VAL[b.captured] - VAL[b.piece] / 10 : 0) - (a.captured ? VAL[a.captured] - VAL[a.piece] / 10 : 0) || (b.promotion ? 1 : 0) - (a.promotion ? 1 : 0));
}
function search(game, depth, alpha, beta, color) {
	if (game.isCheckmate()) return game.turn() === color ? -100000 - depth : 100000 + depth;
	if (game.isDraw() || game.isStalemate()) return 0;
	if (depth === 0) return evaluate(game, color);
	const maximizing = game.turn() === color;
	let best = maximizing ? -Infinity : Infinity;
	for (const m of ordered(game)) {
		game.move(m);
		const v = search(game, depth - 1, alpha, beta, color);
		game.undo();
		if (maximizing) {
			if (v > best) best = v;
			if (v > alpha) alpha = v;
		} else {
			if (v < best) best = v;
			if (v < beta) beta = v;
		}
		if (alpha >= beta) break;
	}
	return best;
}
export function botMove(fen, level, rand = Math.random) {
	const game = new Chess(fen);
	const moves = ordered(game);
	if (!moves.length) return null;
	if (level === 'easy') {
		const caps = moves.filter((m) => m.captured);
		return rand() < 0.5 && caps.length ? caps[0] : moves[Math.floor(rand() * moves.length)];
	}
	const depth = level === 'hard' ? 3 : 2;
	const color = game.turn();
	let best = moves[0];
	let bestV = -Infinity;
	for (const m of moves) {
		game.move(m);
		const v = search(game, depth - 1, -Infinity, Infinity, color) + rand() * 8;
		game.undo();
		if (v > bestV) {
			bestV = v;
			best = m;
		}
	}
	return best;
}

function status(game) {
	if (game.isCheckmate()) return 'checkmate';
	if (game.isStalemate()) return 'stalemate';
	if (game.isThreefoldRepetition()) return 'repetition';
	if (game.isInsufficientMaterial()) return 'insufficient';
	if (game.isDraw()) return 'draw';
	return game.inCheck() ? 'check' : 'play';
}

function afterMove(state, ctx, game) {
	state.fen = game.fen();
	state.history = game.history();
	state.status = status(game);
	if (game.isGameOver()) {
		state.over = true;
		state.winner = state.status === 'checkmate' ? (game.turn() === 'w' ? 1 : 0) : null;
		finishSeats(ctx, state.seats, state.winner);
		return;
	}
	const seat = game.turn() === 'w' ? 0 : 1;
	if (isBot(state.seats[seat])) ctx.schedule(500, { type: 'bot', n: state.history.length });
}

export default {
	setup(ctx) {
		const state = { seats: makeSeats(ctx), fen: new Chess().fen(), pgnMoves: [], history: [], last: null, status: 'play', over: false, winner: null, captured: { w: [], b: [] } };
		if (isBot(state.seats[0])) ctx.schedule(700, { type: 'bot', n: 0 });
		return state;
	},
	action(state, a, ctx) {
		const game = new Chess();
		for (const m of state.pgnMoves) game.move(m);
		const seat = game.turn() === 'w' ? 0 : 1;
		const record = (m) => {
			state.pgnMoves.push(m.lan);
			state.last = { from: m.from, to: m.to, san: m.san };
			if (m.captured) state.captured[m.color].push(m.captured);
		};
		switch (a.type) {
			case 'move': {
				assert(!state.over, 'Game over');
				assert(state.seats[seat] === a.playerId, 'Not your turn');
				let m;
				try {
					m = game.move({ from: String(a.from), to: String(a.to), promotion: ['q', 'r', 'b', 'n'].includes(a.promotion) ? a.promotion : 'q' });
				} catch {
					m = null;
				}
				assert(m, 'Illegal move');
				record(m);
				afterMove(state, ctx, game);
				break;
			}
			case 'bot': {
				if (state.over || !isBot(state.seats[seat]) || a.n !== state.history.length) return;
				const bm = botMove(game.fen(), ctx.options.bot || 'medium', ctx.rand);
				if (!bm) return;
				const m = game.move(bm);
				record(m);
				afterMove(state, ctx, game);
				break;
			}
			case 'undo': {
				// Undo your last move (and the bot's reply) — friendly games only
				assert(!state.over, 'Game over');
				const vsBot = state.seats.some(isBot);
				assert(vsBot, 'Undo is only available against the bot');
				const n = state.pgnMoves.length;
				const myIdx = state.seats.indexOf(a.playerId);
				assert(myIdx >= 0 && n >= 1, 'Nothing to undo');
				const drop = (n % 2 === 0) === (myIdx === 0) ? 2 : 1; // whose move was last
				state.pgnMoves = state.pgnMoves.slice(0, Math.max(0, n - drop));
				const g = new Chess();
				state.captured = { w: [], b: [] };
				let last = null;
				for (const mv of state.pgnMoves) {
					const r = g.move(mv);
					if (r.captured) state.captured[r.color].push(r.captured);
					last = { from: r.from, to: r.to, san: r.san };
				}
				state.last = last;
				state.fen = g.fen();
				state.history = g.history();
				state.status = status(g);
				break;
			}
			case 'resign':
				assert(!state.over && state.seats.includes(a.playerId), 'Not playing');
				state.over = true;
				state.status = 'resigned';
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
	view(state, me, ctx) {
		return {
			seats: state.seats,
			mySeat: state.seats.indexOf(me),
			fen: state.fen,
			history: state.history,
			last: state.last,
			status: state.status,
			captured: state.captured,
			over: state.over,
			winner: state.winner,
			tutor: ctx.options.tutor !== false,
			vsBot: state.seats.some(isBot)
		};
	}
};
