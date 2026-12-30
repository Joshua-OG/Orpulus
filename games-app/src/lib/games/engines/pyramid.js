// Pyramid: memorize 4 cards, then flip the pyramid. Claim a match (truthfully or not) to hand out sips.
import { newDeck, RANKS } from './_cards.js';
import { assert, nameOf } from './_util.js';

const ROWS = 5; // 15 cards; row 1 (bottom) = 1 sip … row 5 (top) = 5 sips
const MEMO_SECS = 20;

export default {
	setup(ctx) {
		const deck = newDeck(ctx);
		const hands = {};
		for (const p of ctx.players) hands[p.id] = deck.splice(0, 4);
		const pyramid = deck.splice(0, 15);
		const state = {
			deck,
			hands,
			pyramid,
			flipped: 0,
			phase: 'memorize',
			memoUntil: ctx.now() + MEMO_SECS * 1000,
			peeks: Object.fromEntries(ctx.players.map((p) => [p.id, 2])),
			peeking: {},
			claims: [],
			sips: {},
			log: []
		};
		ctx.schedule(MEMO_SECS * 1000, { type: 'startFlip' });
		return state;
	},
	action(state, a, ctx) {
		const isHost = a.playerId === ctx.hostId || a.playerId === 'system';
		const card = state.pyramid[state.flipped - 1];
		const row = (i) => [1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 5][i];
		switch (a.type) {
			case 'startFlip':
				if (state.phase === 'memorize') state.phase = 'flip';
				break;
			case 'flip':
				assert(isHost, 'Host flips the cards');
				assert(state.phase === 'flip', 'Not yet');
				assert(!state.claims.some((c) => c.status === 'pending'), 'Resolve open claims first');
				if (state.flipped >= 15) {
					state.phase = 'done';
					break;
				}
				state.flipped++;
				state.claims = [];
				break;
			case 'claim': {
				assert(state.phase === 'flip' && card, 'Nothing to claim');
				assert(state.hands[a.playerId], 'You have no cards');
				assert(ctx.players.some((p) => p.id === a.target) && a.target !== a.playerId, 'Pick someone else');
				const slot = Number(a.slot);
				assert(slot >= 0 && slot < 4, 'Pick one of your cards');
				assert(!state.claims.some((c) => c.by === a.playerId), 'One claim per card');
				state.claims.push({ by: a.playerId, target: a.target, slot, status: 'pending', sips: row(state.flipped - 1) });
				break;
			}
			case 'respond': {
				const c = state.claims.find((x) => x.target === a.playerId && x.status === 'pending' && x.by === a.by);
				assert(c, 'No claim for you');
				const truthful = state.hands[c.by][c.slot].r === card.r;
				if (a.accept) {
					c.status = 'drank';
					state.sips[c.target] = (state.sips[c.target] || 0) + c.sips;
					state.log.unshift(`${nameOf(ctx, c.target)} drank ${c.sips}`);
				} else {
					c.status = truthful ? 'bluff-wrong' : 'caught';
					c.revealed = state.hands[c.by][c.slot];
					const loser = truthful ? c.target : c.by;
					state.sips[loser] = (state.sips[loser] || 0) + c.sips * 2;
					state.log.unshift(truthful ? `${nameOf(ctx, c.target)} called bluff wrongly: drinks ${c.sips * 2}` : `${nameOf(ctx, c.by)} was caught bluffing: drinks ${c.sips * 2}`);
				}
				// Replace the used card so hands stay mysterious
				if (truthful || !a.accept) {
					if (!state.deck.length) state.deck = newDeck(ctx);
					state.hands[c.by][c.slot] = state.deck.pop();
				}
				state.log = state.log.slice(0, 8);
				break;
			}
			case 'peek': {
				assert(state.phase === 'flip', 'Not now');
				assert((state.peeks[a.playerId] || 0) > 0, 'No peeks left');
				state.peeks[a.playerId]--;
				state.peeking[a.playerId] = ctx.now() + 4000;
				ctx.schedule(4100, { type: 'tick' });
				break;
			}
			case 'tick':
				break;
			case 'end':
				assert(isHost || state.phase === 'done', 'Host only');
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: -(state.sips[p.id] || 0) })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me, ctx) {
		const showHand = me && state.hands[me] && (state.phase === 'memorize' || (state.peeking[me] || 0) > ctx.now() || state.phase === 'done');
		return {
			phase: state.phase,
			memoUntil: state.memoUntil,
			pyramid: state.pyramid.map((c, i) => (i < state.flipped ? c : null)),
			flipped: state.flipped,
			hand: me && state.hands[me] ? (showHand ? state.hands[me] : [null, null, null, null]) : null,
			peeks: me ? state.peeks[me] : 0,
			peekUntil: me ? state.peeking[me] || 0 : 0,
			claims: state.claims,
			sips: state.sips,
			log: state.log,
			ranks: RANKS
		};
	}
};
