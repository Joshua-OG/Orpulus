// Bingo: Picture Bingo (the app calls pictures) and Human Bingo (find people who match each square).
import { BINGO_PICTURES, HUMAN_BINGO } from '../content/party.js';
import { assert, clampText } from './_util.js';
import { isPlayer } from './_phase.js';

const LINES = (() => {
	const L = [];
	for (let r = 0; r < 5; r++) L.push([0, 1, 2, 3, 4].map((c) => r * 5 + c));
	for (let c = 0; c < 5; c++) L.push([0, 1, 2, 3, 4].map((r) => r * 5 + c));
	L.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
	return L;
})();

function makeCard(ctx, pool) {
	const items = ctx.shuffle(pool).slice(0, 24);
	items.splice(12, 0, '⭐');
	return items;
}
function hasLine(marks) {
	return LINES.find((l) => l.every((i) => i === 12 || marks[i]));
}
function call(state, ctx) {
	if (state.phase !== 'playing') return;
	if (!state.bag.length) return;
	state.called.push(state.bag.pop());
	state.callN++;
	ctx.schedule(state.speed * 1000, { type: 'call', n: state.callN });
}

export default {
	setup(ctx) {
		const mode = ctx.config.mode || 'call';
		const pool = mode === 'self' ? HUMAN_BINGO : BINGO_PICTURES;
		const state = { mode, cards: {}, marks: {}, names: {}, called: [], bag: ctx.shuffle(pool), callN: 0, winners: [], speed: Number(ctx.options.speed) || 8, phase: 'playing' };
		for (const p of ctx.players) {
			state.cards[p.id] = makeCard(ctx, pool);
			state.marks[p.id] = {};
		}
		if (mode === 'call') ctx.schedule(3000, { type: 'call', n: 0 });
		return state;
	},
	join(state, p, ctx) {
		const pool = state.mode === 'self' ? HUMAN_BINGO : BINGO_PICTURES;
		state.cards[p.id] = makeCard(ctx, pool);
		state.marks[p.id] = {};
	},
	action(state, a, ctx) {
		const me = a.playerId;
		switch (a.type) {
			case 'call':
				if (a.n === state.callN) call(state, ctx);
				break;
			case 'pause':
				assert(me === ctx.hostId, 'Host only');
				state.paused = !state.paused;
				state.phase = state.paused ? 'paused' : 'playing';
				if (!state.paused) call(state, ctx);
				else state.callN++; // cancel pending call
				break;
			case 'mark': {
				assert(isPlayer(ctx, me) && state.cards[me], 'No card');
				const i = Number(a.index);
				assert(i >= 0 && i < 25 && i !== 12, 'Pick a square');
				const marks = state.marks[me];
				if (state.mode === 'call') {
					if (marks[i]) delete marks[i];
					else {
						assert(state.called.includes(state.cards[me][i]), "That one hasn't been called yet!");
						marks[i] = true;
					}
				} else {
					const name = clampText(a.name, 30);
					if (!name) delete marks[i];
					else {
						const used = Object.values(state.names[me] || {}).filter((n, j) => n.toLowerCase() === name.toLowerCase());
						assert(used.length < 1 || state.names[me]?.[i]?.toLowerCase() === name.toLowerCase(), 'Use a different person for each square');
						marks[i] = true;
						(state.names[me] = state.names[me] || {})[i] = name;
					}
				}
				break;
			}
			case 'bingo': {
				assert(!state.winners.includes(me), 'You already have bingo!');
				const line = hasLine(state.marks[me] || {});
				assert(line, 'Not yet! You need 5 in a row.');
				state.winners.push(me);
				state.lines = state.lines || {};
				state.lines[me] = line;
				if (state.winners.length === 1) state.firstAt = state.called.length;
				break;
			}
			case 'end':
				assert(me === ctx.hostId, 'Host only');
				state.phase = 'over';
				state.callN++;
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.winners.includes(p.id) ? 100 - state.winners.indexOf(p.id) * 10 : Object.keys(state.marks[p.id] || {}).length })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		return {
			mode: state.mode,
			phase: state.phase,
			card: me ? state.cards[me] : null,
			marks: me ? state.marks[me] : {},
			names: me ? state.names[me] || {} : {},
			called: state.called,
			last: state.called[state.called.length - 1] ?? null,
			speed: state.speed,
			winners: state.winners,
			myLine: me ? state.lines?.[me] : null,
			markCounts: Object.fromEntries(Object.entries(state.marks).map(([k, v]) => [k, Object.keys(v).length]))
		};
	}
};
