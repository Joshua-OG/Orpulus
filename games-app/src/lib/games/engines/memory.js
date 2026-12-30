// Memory Match: flip two cards per turn. Matches stay up and you go again.
import { MEMORY_THEMES } from '../content/party.js';
import { assert, nextTurn, zeroScores, nameOf } from './_util.js';
import { isPlayer } from './_phase.js';

export default {
	setup(ctx) {
		const theme = MEMORY_THEMES[ctx.options.theme] || MEMORY_THEMES.animals;
		const pairs = Math.max(4, Math.min(18, Number(ctx.options.pairs) || 10));
		const faces = ctx.shuffle(theme).slice(0, Math.min(pairs, theme.length));
		const cards = ctx.shuffle([...faces, ...faces]).map((e) => ({ e, by: null }));
		return { cards, open: [], order: ctx.shuffle(ctx.players.map((p) => p.id)), turn: 0, scores: zeroScores(ctx.players), moves: 0, hideN: 0, over: false };
	},
	join(state, p) {
		state.order.push(p.id);
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const cur = state.order[state.turn];
		switch (a.type) {
			case 'flip': {
				assert(!state.over, 'Game over');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot play');
				assert(a.playerId === cur, `It's ${nameOf(ctx, cur)}'s turn`);
				assert(state.open.length < 2, 'Wait a moment…');
				const i = Number(a.index);
				const c = state.cards[i];
				assert(c && !c.by && !state.open.includes(i), 'Pick a face-down card');
				state.open.push(i);
				if (state.open.length === 2) {
					state.moves++;
					const [x, y] = state.open;
					if (state.cards[x].e === state.cards[y].e) {
						state.cards[x].by = state.cards[y].by = cur;
						state.scores[cur]++;
						state.open = [];
						state.lastMatch = { by: cur, e: state.cards[x].e };
						if (state.cards.every((c) => c.by)) {
							state.over = true;
							ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: ctx.players.length === 1 ? Math.max(1, 100 - state.moves) : state.scores[p.id] })));
						}
					} else {
						state.hideN++;
						ctx.schedule(1300, { type: 'hide', n: state.hideN });
					}
				}
				break;
			}
			case 'hide':
				if (a.n !== state.hideN || state.open.length !== 2) return;
				state.open = [];
				state.turn = nextTurn(state.order, state.turn, ctx);
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.over = true;
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state) {
		return {
			cards: state.cards.map((c, i) => ({ e: c.by || state.open.includes(i) ? c.e : null, by: c.by })),
			open: state.open,
			turn: state.order[state.turn],
			scores: state.scores,
			moves: state.moves,
			lastMatch: state.lastMatch,
			over: state.over
		};
	}
};
