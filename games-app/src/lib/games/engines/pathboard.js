// Roll-and-move board games: Bar Crawl Board and Snakes & Ladders (with a bot for solo play).
import { BARCRAWL, LADDERS, SNAKES } from '../content/boards.js';
import { assert, nameOf } from './_util.js';

const BOT_ID = 'bot:Robo';

function seatsNext(state) {
	const n = state.seats.length;
	for (let k = 1; k <= n; k++) {
		const i = (state.turn + k) % n;
		if (!state.finished.includes(state.seats[i])) return i;
	}
	return state.turn;
}

function doRoll(state, ctx, by) {
	const die = 1 + ctx.randInt(6);
	const from = state.pos[by];
	let to = from + die;
	let note = null;
	if (state.board === 'ladders') {
		if (to > 100) {
			to = from;
			note = 'Need an exact roll to land on 100';
		} else if (LADDERS[to]) {
			note = `🪜 Ladder! ${to} → ${LADDERS[to]}`;
			to = LADDERS[to];
		} else if (SNAKES[to]) {
			note = `🐍 Snake! ${to} → ${SNAKES[to]}`;
			to = SNAKES[to];
		}
		if (to === 100) state.finished.push(by);
	} else {
		const last = BARCRAWL.length - 1;
		to = Math.min(last, to);
		const sq = BARCRAWL[to];
		if (sq.k === 'jump') {
			const j = Math.max(0, Math.min(last, to + sq.move));
			note = sq.t;
			to = j;
		}
		if (to === last) state.finished.push(by);
	}
	state.pos[by] = to;
	state.last = { by, die, from, to, note, square: state.board === 'barcrawl' ? BARCRAWL[to] : null, n: ++state.rolls };
	// Six rolls again (except when finished)
	const again = die === 6 && !state.finished.includes(by);
	if (!again) state.turn = seatsNext(state);
	state.last.again = again;
	const active = state.seats.filter((s) => !state.finished.includes(s));
	if (active.length <= (state.seats.length > 1 ? 1 : 0) || (state.board === 'barcrawl' && state.finished.length)) state.over = true;
	if (state.board === 'ladders' && state.finished.length && state.seats.includes(BOT_ID) && state.seats.length === 2) state.over = true;
}

function maybeBot(state, ctx) {
	if (!state.over && state.seats[state.turn]?.startsWith('bot')) ctx.schedule(1400, { type: 'botRoll' });
}

export default {
	setup(ctx) {
		const board = ctx.config.board || 'ladders';
		const seats = ctx.shuffle(ctx.players.map((p) => p.id));
		if (board === 'ladders' && seats.length === 1) seats.push(BOT_ID);
		const state = {
			board,
			seats,
			turn: 0,
			pos: Object.fromEntries(seats.map((s) => [s, board === 'ladders' ? 0 : 0])),
			finished: [],
			last: null,
			rolls: 0,
			over: false
		};
		maybeBot(state, ctx);
		return state;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case 'roll': {
				assert(!state.over, 'Game over');
				const cur = state.seats[state.turn];
				assert(!cur.startsWith('bot'), 'Wait for the bot');
				assert(a.playerId === cur || a.playerId === ctx.hostId, `It's ${nameOf(ctx, cur)}'s turn`);
				doRoll(state, ctx, cur);
				maybeBot(state, ctx);
				break;
			}
			case 'botRoll': {
				const cur = state.seats[state.turn];
				if (state.over || !cur.startsWith('bot')) break;
				doRoll(state, ctx, cur);
				maybeBot(state, ctx);
				break;
			}
			case 'end': {
				assert(a.playerId === ctx.hostId || state.over, 'Host only');
				const max = state.board === 'ladders' ? 100 : BARCRAWL.length - 1;
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.finished.includes(p.id) ? max + 10 - state.finished.indexOf(p.id) : state.pos[p.id] || 0 })));
				break;
			}
			default:
				throw new Error('Unknown action');
		}
	},
	view(state) {
		return {
			board: state.board,
			squares: state.board === 'barcrawl' ? BARCRAWL : null,
			ladders: state.board === 'ladders' ? LADDERS : null,
			snakes: state.board === 'ladders' ? SNAKES : null,
			seats: state.seats,
			turn: state.seats[state.turn],
			pos: state.pos,
			finished: state.finished,
			last: state.last,
			over: state.over
		};
	}
};
