// Dice games: Dice of Destiny (2d6 combo rules) and Dice of Romance (action + place + time).
import { DICE_SETS } from '../content/rules.js';
import { assert, nameOf, nextTurn } from './_util.js';

function destinyRule(d1, d2, rules) {
	const t = d1 + d2;
	const keys = [];
	if (d1 === 1 && d2 === 1) keys.push('snake-eyes');
	else if (d1 === 6 && d2 === 6) keys.push('boxcars');
	else if (d1 === d2) keys.push('doubles');
	if (t === 7) keys.push('seven');
	if (t === 11) keys.push('eleven');
	if (!keys.length) {
		if (d1 === 1 || d2 === 1) keys.push('has-one');
		if (d1 === 3 || d2 === 3) keys.push('has-three');
		if (d1 === 5 || d2 === 5) keys.push('has-five');
		if (t < 6) keys.push('low');
		if (t > 9) keys.push('high');
	}
	if (!keys.length) keys.push('other');
	return keys.map((k) => ({ key: k, ...rules[k] })).filter((r) => r.rule);
}

export default {
	setup(ctx) {
		const set = ctx.config.set || 'destiny';
		const state = { set, order: ctx.shuffle(ctx.players.map((p) => p.id)), turn: 0, roll: null, rolls: 0, history: [], sips: {} };
		if (set === 'destiny') {
			state.rules = structuredClone(DICE_SETS.destiny.rules);
			if (ctx.options.rules) {
				const c = ctx.custom(ctx.options.rules);
				for (const [k, v] of Object.entries(c?.data?.rules || {})) if (state.rules[k] && v?.rule) state.rules[k] = { title: v.title || state.rules[k].title, rule: v.rule };
			}
		} else {
			const heat = ctx.options.heat || 'medium';
			state.actions = [...DICE_SETS.romance.actions[heat]];
			state.places = [...DICE_SETS.romance.places[heat]];
			state.times = [...DICE_SETS.romance.times];
		}
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
	},
	action(state, a, ctx) {
		switch (a.type) {
			case 'roll': {
				const up = state.roll ? nextTurn(state.order, state.turn, ctx) : state.turn;
				const upId = state.order[up];
				assert(a.playerId === upId || a.playerId === ctx.hostId || ctx.players.length === 1, `It's ${nameOf(ctx, upId)}'s turn`);
				state.turn = up;
				const by = state.order[state.turn];
				const d1 = 1 + ctx.randInt(6);
				const d2 = 1 + ctx.randInt(6);
				state.rolls++;
				if (state.set === 'destiny') {
					state.roll = { d1, d2, by, n: state.rolls, rules: destinyRule(d1, d2, state.rules) };
				} else {
					const d3 = 1 + ctx.randInt(6);
					const partner = ctx.players.find((p) => p.id !== by);
					state.roll = {
						d1, d2, d3, by, n: state.rolls,
						action: state.actions[d1 - 1],
						place: state.places[d2 - 1],
						secs: state.times[d3 - 1],
						partner: partner?.id ?? null,
						until: null
					};
				}
				state.history.unshift(state.roll);
				state.history = state.history.slice(0, 10);
				break;
			}
			case 'startTimer':
				assert(state.roll?.secs, 'Nothing to time');
				state.roll.until = ctx.now() + state.roll.secs * 1000;
				break;
			case 'sip':
				if (ctx.players.some((p) => p.id === a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.set === 'destiny' ? -(state.sips[p.id] || 0) : state.rolls })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me, ctx) {
		const next = state.roll ? state.order[nextTurn(state.order, state.turn, ctx)] : state.order[state.turn];
		return {
			set: state.set,
			roll: state.roll,
			next,
			history: state.history,
			sips: state.sips,
			rules: state.rules,
			actions: state.actions,
			places: state.places
		};
	}
};
