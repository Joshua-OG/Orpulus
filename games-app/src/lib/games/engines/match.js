// Swipe & match: both partners rate items privately; only mutual matches are revealed.
import { DECKS } from '../content/decks.js';
import { DESIRES } from '../content/party.js';
import { assert } from './_util.js';
import { isPlayer } from './_phase.js';

const VALUES = ['yes', 'maybe', 'no'];

export default {
	setup(ctx) {
		const items = ctx.config.items === 'desires' ? DESIRES.map((t) => ({ text: t })) : (DECKS[ctx.config.items] || []).map((c) => ({ text: c.text }));
		return { items: ctx.shuffle(items).map((it, i) => ({ ...it, id: i })), ratings: {}, phase: 'swipe', done: {} };
	},
	action(state, a, ctx) {
		const me = a.playerId;
		switch (a.type) {
			case 'rate': {
				assert(state.phase === 'swipe', 'Ratings are locked');
				assert(isPlayer(ctx, me), 'Spectators cannot play');
				const item = state.items[Number(a.id)];
				assert(item, 'Unknown item');
				assert(VALUES.includes(a.value), 'Yes, maybe or no');
				(state.ratings[me] = state.ratings[me] || {})[item.id] = a.value;
				break;
			}
			case 'done':
				assert(state.phase === 'swipe', 'Already revealed');
				state.done[me] = true;
				if (ctx.players.every((p) => state.done[p.id])) state.phase = 'reveal';
				break;
			case 'undoDone':
				assert(state.phase === 'swipe', 'Already revealed');
				delete state.done[me];
				break;
			case 'end': {
				assert(me === ctx.hostId || state.phase === 'reveal', 'Host only');
				const m = matches(state, ctx);
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: m.yes.length })), { recap: `You both said yes to ${m.yes.length} idea${m.yes.length === 1 ? '' : 's'}` });
				break;
			}
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me, ctx) {
		const reveal = state.phase === 'reveal';
		return {
			phase: state.phase,
			items: state.items,
			mine: me ? state.ratings[me] || {} : {},
			done: Object.keys(state.done),
			progress: Object.fromEntries(Object.entries(state.ratings).map(([k, v]) => [k, Object.keys(v).length])),
			total: state.items.length,
			matches: reveal ? matches(state, ctx) : null,
			showMaybe: ctx.options.showMaybe !== false
		};
	}
};

function matches(state, ctx) {
	const ids = ctx.players.map((p) => p.id);
	const yes = [];
	const maybe = [];
	for (const it of state.items) {
		const vals = ids.map((id) => state.ratings[id]?.[it.id]);
		if (vals.some((v) => !v || v === 'no')) continue;
		if (vals.every((v) => v === 'yes')) yes.push(it);
		else if (ctx.options.showMaybe !== false) maybe.push(it);
	}
	return { yes, maybe };
}
