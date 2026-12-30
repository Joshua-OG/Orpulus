// Doodle Telephone: write a prompt, draw the prompt you get, describe the drawing you get… then reveal.
import { assert, clampText } from './_util.js';
import { setPhase, isCurrentTimeout, isPlayer } from './_phase.js';
import { cleanStroke, MAX_STROKES } from './_strokes.js';

const WRITE_SECS = 60;
const SUGGEST = ['A cat running a bakery', 'A shark at a job interview', 'Grandma riding a dragon', 'A pizza that is afraid of the dark', 'A robot falling in love with a toaster', 'An astronaut lost in a supermarket', 'A snowman on holiday in the desert', 'A giraffe stuck in an elevator', 'A ghost learning to skateboard', 'A penguin running for president'];

// Chain c is started by player order[c]. At step s (0 = write), chain c is handled by order[(c + s) % n].
function holder(state, chain, step) {
	return state.order[(chain + step) % state.order.length];
}
function chainFor(state, playerId, step) {
	const n = state.order.length;
	const i = state.order.indexOf(playerId);
	return (((i - step) % n) + n) % n;
}
function startStep(state, ctx) {
	state.submitted = {};
	const kind = state.step === 0 ? 'write' : state.step % 2 === 1 ? 'draw' : 'describe';
	setPhase(state, ctx, kind, kind === 'draw' ? Number(ctx.options.timer) || 60 : WRITE_SECS);
}
function finishStep(state, ctx) {
	// Fill blanks for anyone who didn't submit
	for (let c = 0; c < state.order.length; c++) {
		if (!state.chains[c][state.step]) {
			const by = holder(state, c, state.step);
			state.chains[c][state.step] = state.phase === 'draw' ? { by, strokes: [] } : { by, text: state.step === 0 ? ctx.pick(SUGGEST) : '(no idea!)' };
		}
	}
	state.step++;
	if (state.step >= state.steps) {
		state.revealChain = 0;
		state.revealItem = 0;
		state.phase = 'reveal';
		state.hearts = {};
	} else startStep(state, ctx);
}

export default {
	setup(ctx) {
		const order = ctx.shuffle(ctx.players.map((p) => p.id));
		const n = order.length;
		// steps: write + alternate draw/describe; use n steps so everyone touches each chain once (min 3)
		const steps = Math.max(3, n);
		const state = { order, steps, step: 0, chains: order.map(() => []), drafts: {}, submitted: {}, hearts: {} };
		startStep(state, ctx);
		return state;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) return finishStep(state, ctx);
		const me = a.playerId;
		switch (a.type) {
			case 'timeout':
				return;
			case 'text': {
				assert(state.phase === 'write' || state.phase === 'describe', 'Not a writing step');
				assert(isPlayer(ctx, me) && state.order.includes(me), 'Not in this game');
				const t = clampText(a.text, 140);
				assert(t, 'Write something');
				state.chains[chainFor(state, me, state.step)][state.step] = { by: me, text: t };
				state.submitted[me] = true;
				break;
			}
			case 'stroke': {
				assert(state.phase === 'draw', 'Not drawing now');
				assert(!state.submitted[me], 'Already submitted');
				const c = chainFor(state, me, state.step);
				const item = (state.chains[c][state.step] = state.chains[c][state.step] || { by: me, strokes: [] });
				assert(item.strokes.length < MAX_STROKES, 'Canvas full');
				item.strokes.push(cleanStroke(a.stroke));
				return; // no broadcast needed for every stroke… but dispatch broadcasts anyway (cheap)
			}
			case 'undo':
			case 'clear': {
				assert(state.phase === 'draw' && !state.submitted[me], 'Not now');
				const item = state.chains[chainFor(state, me, state.step)][state.step];
				if (item) a.type === 'undo' ? item.strokes.pop() : (item.strokes = []);
				break;
			}
			case 'submitDrawing':
				assert(state.phase === 'draw', 'Not drawing now');
				state.chains[chainFor(state, me, state.step)][state.step] ??= { by: me, strokes: [] };
				state.submitted[me] = true;
				break;
			case 'revealNext':
				assert(state.phase === 'reveal', 'Not revealing');
				assert(me === ctx.hostId, 'Host controls the reveal');
				if (state.revealItem < state.steps - 1) state.revealItem++;
				else if (state.revealChain < state.order.length - 1) {
					state.revealChain++;
					state.revealItem = 0;
				} else {
					state.phase = 'done';
					const score = {};
					for (const v of Object.values(state.hearts)) for (const key of Object.keys(v)) {
						const [c, s] = key.split(':').map(Number);
						const by = state.chains[c][s]?.by;
						if (by) score[by] = (score[by] || 0) + 1;
					}
					ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: score[p.id] || 0 })));
				}
				break;
			case 'heart': {
				assert(state.phase === 'reveal', 'Not now');
				const key = `${Number(a.chain)}:${Number(a.step)}`;
				const mine = (state.hearts[me] = state.hearts[me] || {});
				if (mine[key]) delete mine[key];
				else mine[key] = true;
				break;
			}
			case 'end':
				assert(me === ctx.hostId, 'Host only');
				if (state.phase !== 'reveal' && state.phase !== 'done') return finishStep(state, ctx);
				state.phase = 'done';
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: 0 })), { recap: 'Every drawing told its own story' });
				break;
			default:
				throw new Error('Unknown action');
		}
		const allIn = state.order.every((id) => state.submitted[id] || !isPlayer(ctx, id));
		if (['write', 'draw', 'describe'].includes(state.phase) && allIn) finishStep(state, ctx);
	},
	view(state, me) {
		const step = state.step;
		const myChain = me && state.order.includes(me) && state.phase !== 'reveal' && state.phase !== 'done' ? chainFor(state, me, step) : null;
		const prev = myChain !== null && step > 0 ? state.chains[myChain][step - 1] : null;
		const mineNow = myChain !== null ? state.chains[myChain][step] : null;
		const heartCount = {};
		for (const v of Object.values(state.hearts || {})) for (const k of Object.keys(v)) heartCount[k] = (heartCount[k] || 0) + 1;
		return {
			phase: state.phase,
			step,
			steps: state.steps,
			deadline: state.deadline,
			secs: state.secs,
			suggestion: SUGGEST[(state.order.indexOf(me) + 3) % SUGGEST.length],
			prev, // what I'm responding to
			mine: mineNow,
			submitted: Object.keys(state.submitted),
			done: me ? !!state.submitted[me] : false,
			reveal: state.phase === 'reveal' || state.phase === 'done' ? { chain: state.revealChain, item: state.revealItem, items: state.chains[state.revealChain ?? 0].slice(0, (state.revealItem ?? 0) + 1), starter: state.order[state.revealChain ?? 0] } : null,
			myHearts: me ? Object.keys(state.hearts?.[me] || {}) : [],
			heartCount,
			chains: state.order.length
		};
	}
};
