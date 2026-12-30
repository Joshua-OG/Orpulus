// Auction House: bid on mystery lots with limited cash. Each lot's true value is revealed after the sale.
import { AUCTION_ITEMS } from '../content/party.js';
import { assert, freshPick } from './_util.js';
import { setPhase, isCurrentTimeout, isPlayer } from './_phase.js';

const START_CASH = 3000;
const BID_WINDOW = 10; // seconds after each bid
const OPEN_SECS = 20;
const SOLD_SECS = 6;

function openLot(state, ctx) {
	state.lot = state.lots[state.i];
	state.bid = null; // { by, amount }
	state.history = [];
	setPhase(state, ctx, 'bidding', OPEN_SECS);
}
function sell(state, ctx) {
	const lot = state.lot;
	if (state.bid) {
		state.cash[state.bid.by] -= state.bid.amount;
		(state.won[state.bid.by] = state.won[state.bid.by] || []).push({ ...lot, paid: state.bid.amount });
	}
	state.sold = { lot, bid: state.bid, profit: state.bid ? lot.value - state.bid.amount : 0 };
	setPhase(state, ctx, 'sold', SOLD_SECS);
}
function total(state, id) {
	return (state.cash[id] || 0) + (state.won[id] || []).reduce((s, x) => s + x.value, 0);
}

export default {
	setup(ctx) {
		const n = Number(ctx.options.rounds) || 8;
		const state = { lots: freshPick(ctx, 'auction', AUCTION_ITEMS, n), i: 0, cash: Object.fromEntries(ctx.players.map((p) => [p.id, START_CASH])), won: {}, sold: null };
		openLot(state, ctx);
		return state;
	},
	join(state, p) {
		state.cash[p.id] = START_CASH;
	},
	action(state, a, ctx) {
		const next = () => {
			state.i++;
			if (state.i >= state.lots.length) {
				state.phase = 'done';
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: total(state, p.id) })));
			} else openLot(state, ctx);
		};
		if (isCurrentTimeout(state, a)) return state.phase === 'bidding' ? sell(state, ctx) : state.phase === 'sold' ? next() : undefined;
		switch (a.type) {
			case 'timeout':
				return;
			case 'bid': {
				assert(state.phase === 'bidding', 'Bidding is closed');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot bid');
				const amount = Math.round(Number(a.amount));
				const min = state.bid ? state.bid.amount + 10 : 10;
				assert(Number.isFinite(amount) && amount >= min, `Bid at least $${min}`);
				assert(amount <= state.cash[a.playerId], "You can't afford that");
				assert(state.bid?.by !== a.playerId, "You're already the top bidder");
				state.bid = { by: a.playerId, amount };
				state.history.unshift(state.bid);
				// extend the clock so others can respond
				if (state.deadline - ctx.now() < BID_WINDOW * 1000) setPhase(state, ctx, 'bidding', BID_WINDOW);
				break;
			}
			case 'hammer':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.phase === 'bidding' ? sell(state, ctx) : next();
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.phase = 'done';
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: total(state, p.id) })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me, ctx) {
		return {
			phase: state.phase,
			i: state.i,
			total: state.lots.length,
			lot: { name: state.lot.name, hint: state.lot.hint, value: state.phase === 'sold' ? state.lot.value : null },
			bid: state.bid,
			history: state.history.slice(0, 6),
			deadline: state.deadline,
			secs: state.secs,
			cash: state.cash,
			myCash: me ? state.cash[me] : null,
			won: Object.fromEntries(Object.entries(state.won).map(([k, v]) => [k, v.map((x) => ({ name: x.name, paid: x.paid, value: x.value }))])),
			sold: state.phase === 'sold' ? state.sold : null,
			totals: state.phase === 'sold' || state.phase === 'done' ? Object.fromEntries(ctx.players.map((p) => [p.id, total(state, p.id)])) : null
		};
	}
};
