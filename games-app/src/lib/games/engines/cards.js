// Card guessing games: Higher/Lower and Bus Ride (four-stage gauntlet).
import { newDeck, rankValue, isRed } from './_cards.js';
import { assert, nameOf, nextTurn } from './_util.js';

const BUS_STAGES = [
	{ q: 'Red or black?', choices: [['red', '🟥 Red'], ['black', '⬛ Black']] },
	{ q: 'Higher or lower than your first card?', choices: [['higher', '⬆️ Higher'], ['lower', '⬇️ Lower']] },
	{ q: 'Inside or outside your first two?', choices: [['inside', '↔️ Inside'], ['outside', '⇔ Outside']] },
	{ q: 'Which suit?', choices: [['♠', '♠ Spades'], ['♥', '♥ Hearts'], ['♦', '♦ Diamonds'], ['♣', '♣ Clubs']] }
];

function draw(state, ctx) {
	if (!state.deck.length) {
		state.deck = newDeck(ctx);
		state.reshuffles++;
	}
	return state.deck.pop();
}

function judgeBus(stage, guess, card, hand) {
	const v = rankValue(card);
	if (stage === 0) return (guess === 'red') === isRed(card);
	if (stage === 1) {
		const f = rankValue(hand[0]);
		return guess === 'higher' ? v > f : v < f;
	}
	if (stage === 2) {
		const [lo, hi] = [rankValue(hand[0]), rankValue(hand[1])].sort((a, b) => a - b);
		return guess === 'inside' ? v > lo && v < hi : v < lo || v > hi;
	}
	return card.s === guess;
}

export default {
	setup(ctx) {
		const state = {
			mode: ctx.config.mode || 'higherlower',
			deck: newDeck(ctx),
			reshuffles: 0,
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			sips: {},
			last: null,
			// higherlower
			current: null,
			streak: 0,
			best: {},
			// bus
			hand: [],
			stage: 0,
			finished: [],
			attempts: 0,
			over: false
		};
		if (state.mode === 'higherlower') state.current = draw(state, ctx);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
	},
	action(state, a, ctx) {
		const cur = state.order[state.turn];
		const mine = a.playerId === cur || a.playerId === ctx.hostId;
		switch (a.type) {
			case 'guess': {
				assert(!state.over, 'Game over');
				assert(mine, `It's ${nameOf(ctx, cur)}'s turn`);
				const card = draw(state, ctx);
				if (state.mode === 'higherlower') {
					const prev = state.current;
					const dv = rankValue(card) - rankValue(prev);
					const right = a.guess === 'same' ? dv === 0 : a.guess === 'higher' ? dv > 0 : dv < 0;
					let sips = 0;
					if (right) {
						state.streak++;
						state.best[cur] = Math.max(state.best[cur] || 0, state.streak);
					} else {
						sips = Math.max(1, state.streak);
						state.sips[cur] = (state.sips[cur] || 0) + sips;
						state.streak = 0;
					}
					state.last = { prev, card, guess: a.guess, right, sips, by: cur, same: a.guess === 'same' && right };
					// "same" guessed right: hand out 3
					state.current = card;
					if (!right) state.turn = nextTurn(state.order, state.turn, ctx);
				} else {
					const right = judgeBus(state.stage, a.guess, card, state.hand);
					state.attempts++;
					state.hand.push(card);
					state.last = { card, guess: a.guess, right, stage: state.stage, by: cur };
					if (right) {
						state.stage++;
						if (state.stage >= 4) {
							state.finished.push({ id: cur, attempts: state.attempts });
							state.last.done = true;
						}
					} else {
						state.sips[cur] = (state.sips[cur] || 0) + state.stage + 1;
						state.last.sips = state.stage + 1;
						state.stage = 0;
						state.last.reset = true;
					}
				}
				break;
			}
			case 'continue': // bus: clear hand after a miss / move to next rider after finishing
				assert(state.mode === 'bus', 'Bus only');
				assert(mine, 'Not your turn');
				if (state.last?.reset) state.hand = [];
				if (state.last?.done) {
					state.hand = [];
					state.stage = 0;
					state.attempts = 0;
					const left = state.order.filter((id) => !state.finished.some((f) => f.id === id) && ctx.players.some((p) => p.id === id));
					if (!left.length) state.over = true;
					else {
						let i = state.turn;
						do i = (i + 1) % state.order.length;
						while (!left.includes(state.order[i]));
						state.turn = i;
					}
				}
				state.last = null;
				break;
			case 'pass': // higher/lower: bank your streak and pass after 3+
				assert(state.mode === 'higherlower' && mine, 'Not your turn');
				assert(state.streak >= 3, 'Get 3 right before passing');
				state.streak = 0;
				state.last = { passed: true, by: cur };
				state.turn = nextTurn(state.order, state.turn, ctx);
				break;
			case 'sip':
				if (ctx.players.some((p) => p.id === a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
				break;
			case 'end':
				assert(a.playerId === ctx.hostId || state.over, 'Host only');
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: -(state.sips[p.id] || 0) })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state) {
		return {
			mode: state.mode,
			current: state.current,
			player: state.order[state.turn],
			streak: state.streak,
			best: state.best,
			last: state.last,
			sips: state.sips,
			hand: state.hand,
			stage: state.stage,
			question: state.mode === 'bus' ? BUS_STAGES[Math.min(state.stage, 3)] : null,
			finished: state.finished,
			left: state.deck.length,
			over: state.over
		};
	}
};
