// Paranoia: the asker secretly reads a question and names someone. A coin flip decides if
// everyone learns the question. The named player can take a sip to reveal it anyway.
import { PARANOIA } from '../content/party.js';
import { assert, byHeat, nextTurn, nameOf, fresh, markShown } from './_util.js';
import { isPlayer } from './_phase.js';

function deal(state, ctx) {
	if (!state.pile.length) state.pile = fresh(ctx, 'paranoia', byHeat(PARANOIA, ctx.options.heat || 'medium')).reverse();
	state.question = state.pile.pop();
	markShown(ctx, 'paranoia', state.question);
	state.named = null;
	state.coin = null;
	state.revealed = false;
	state.phase = 'ask';
}

export default {
	setup(ctx) {
		const state = { pile: [], order: ctx.shuffle(ctx.players.map((p) => p.id)), turn: 0, sips: {}, count: 0, history: [] };
		deal(state, ctx);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
	},
	action(state, a, ctx) {
		const asker = state.order[state.turn];
		switch (a.type) {
			case 'name':
				assert(state.phase === 'ask', 'Already answered');
				assert(a.playerId === asker, `${nameOf(ctx, asker)} is answering`);
				assert(isPlayer(ctx, a.target) && a.target !== asker, 'Name someone else');
				state.named = a.target;
				state.phase = 'named';
				state.count++;
				break;
			case 'swap':
				assert(a.playerId === asker && state.phase === 'ask', 'Only the asker can swap');
				deal(state, ctx);
				break;
			case 'flip':
				assert(state.phase === 'named', 'Not yet');
				assert([asker, state.named, ctx.hostId].includes(a.playerId), 'Only the asker or the named player flips');
				state.coin = ctx.rand() < 0.5 ? 'heads' : 'tails';
				state.revealed = state.coin === 'heads';
				state.phase = 'flipped';
				break;
			case 'buy': // named player drinks to reveal it anyway
				assert(state.phase === 'flipped' && !state.revealed, 'Nothing to reveal');
				assert(a.playerId === state.named, 'Only the named player can do that');
				state.sips[a.playerId] = (state.sips[a.playerId] || 0) + 1;
				state.revealed = true;
				state.bought = true;
				break;
			case 'next':
				assert(state.phase === 'flipped', 'Flip the coin first');
				assert([asker, state.named, ctx.hostId].includes(a.playerId), 'Not your call');
				state.history.unshift({ asker, named: state.named, q: state.revealed ? state.question.text : null });
				state.history = state.history.slice(0, 10);
				state.turn = nextTurn(state.order, state.turn, ctx);
				state.bought = false;
				deal(state, ctx);
				break;
			case 'sip':
				if (isPlayer(ctx, a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.history.filter((h) => h.named === p.id).length })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		const asker = state.order[state.turn];
		return {
			phase: state.phase,
			asker,
			named: state.named,
			question: me === asker || state.revealed ? state.question.text : null,
			heat: state.question.heat,
			coin: state.coin,
			revealed: state.revealed,
			bought: !!state.bought,
			sips: state.sips,
			history: state.history,
			count: state.count
		};
	}
};
