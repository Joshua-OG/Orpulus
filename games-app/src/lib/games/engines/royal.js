// Royal Deck: draw from a 52-card deck, each rank triggers a rule.
import { ROYAL_RULES } from '../content/rules.js';
import { newDeck } from './_cards.js';
import { assert, nameOf, nextTurn, clampText } from './_util.js';

function rulesFor(ctx) {
	const rules = { ...ROYAL_RULES };
	if (ctx.options.rules) {
		const c = ctx.custom(ctx.options.rules);
		for (const [k, v] of Object.entries(c?.data?.rules || {})) if (rules[k] && v?.rule) rules[k] = { title: v.title || rules[k].title, rule: v.rule };
	}
	return rules;
}

export default {
	setup(ctx) {
		return {
			deck: newDeck(ctx),
			rules: rulesFor(ctx),
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			current: null,
			drawnBy: null,
			kings: 0,
			cup: [],
			madeRules: [],
			mates: [],
			sips: {},
			drawn: 0,
			history: [],
			over: false
		};
	},
	join(state, p) {
		state.order.push(p.id);
	},
	action(state, a, ctx) {
		switch (a.type) {
			case 'draw': {
				assert(!state.over, 'The deck is finished');
				const up = state.current ? nextTurn(state.order, state.turn, ctx) : state.turn;
				const upId = state.order[up];
				assert(a.playerId === upId || a.playerId === ctx.hostId, `It's ${nameOf(ctx, upId)}'s turn`);
				state.turn = up;
				const drawer = state.order[state.turn];
				const card = state.deck.pop();
				state.current = card;
				state.drawnBy = drawer;
				state.drawn++;
				state.history.unshift({ card, by: drawer });
				state.history = state.history.slice(0, 12);
				if (card.r === 'K') {
					state.kings++;
					state.cup.push(drawer);
				}
				if (!state.deck.length || state.kings >= 4) state.over = true;
				break;
			}
			case 'makeRule': {
				assert(state.current?.r === 'J' && a.playerId === state.drawnBy, 'Only the Jack drawer makes a rule');
				const text = clampText(a.text, 120);
				assert(text, 'Write a rule');
				state.madeRules.push({ text, by: a.playerId });
				break;
			}
			case 'dropRule':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.madeRules.splice(Number(a.index), 1);
				break;
			case 'mate': {
				assert(state.current?.r === '8' && a.playerId === state.drawnBy, 'Only the 8 drawer picks a mate');
				assert(ctx.players.some((p) => p.id === a.target) && a.target !== a.playerId, 'Pick someone else');
				state.mates = state.mates.filter((m) => m.a !== a.playerId);
				state.mates.push({ a: a.playerId, b: a.target });
				break;
			}
			case 'sip':
				if (ctx.players.some((p) => p.id === a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
				break;
			case 'end':
				assert(a.playerId === ctx.hostId || state.over, 'Host only');
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.sips[p.id] || 0 })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me, ctx) {
		const next = state.current ? state.order[nextTurn(state.order, state.turn, ctx)] : state.order[state.turn];
		return {
			current: state.current,
			rule: state.current ? state.rules[state.current.r] : null,
			drawnBy: state.drawnBy,
			next,
			left: state.deck.length,
			kings: state.kings,
			cup: state.cup,
			madeRules: state.madeRules,
			mates: state.mates,
			sips: state.sips,
			history: state.history,
			rules: state.rules,
			over: state.over
		};
	}
};
