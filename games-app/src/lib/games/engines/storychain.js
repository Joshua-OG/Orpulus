// Story Chain: take turns adding a line to a story. At the end, Claude (optionally) writes a title + finale.
import { STORY_STARTERS } from '../content/party.js';
import { assert, clampText, nextTurn } from './_util.js';
import { setPhase, isCurrentTimeout } from './_phase.js';

const TURN_SECS = 60;

export default {
	setup(ctx) {
		const state = {
			lines: [{ by: null, text: ctx.pick(STORY_STARTERS) }],
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			rounds: Number(ctx.options.rounds) || 3,
			count: 0,
			hearts: {},
			finale: null,
			title: null
		};
		setPhase(state, ctx, 'write', TURN_SECS);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
	},
	action(state, a, ctx) {
		const writer = state.order[state.turn];
		const advance = () => {
			state.count++;
			if (state.count >= state.rounds * state.order.length) return startFinale(state, ctx);
			state.turn = nextTurn(state.order, state.turn, ctx);
			setPhase(state, ctx, 'write', TURN_SECS);
		};
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'write') advance();
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'line': {
				assert(state.phase === 'write', 'Not writing now');
				assert(a.playerId === writer, "It's not your turn");
				const text = clampText(a.text, 240);
				assert(text, 'Write a line');
				state.lines.push({ by: a.playerId, text });
				advance();
				break;
			}
			case 'pass':
				assert(state.phase === 'write' && (a.playerId === writer || a.playerId === ctx.hostId), 'Not your turn');
				advance();
				break;
			case 'finish':
				assert(a.playerId === ctx.hostId, 'Host only');
				startFinale(state, ctx);
				break;
			case 'finaleDone':
				if (a.error || !a.result) {
					state.title = 'Our Story';
					state.finale = 'And they all lived (mostly) happily ever after. The End.';
				} else {
					const [first, ...rest] = String(a.result).trim().split('\n');
					state.title = first.replace(/^#+\s*|^title:\s*/i, '').replace(/[*"]/g, '').slice(0, 80);
					state.finale = rest.join('\n').trim();
				}
				state.phase = 'end';
				break;
			case 'heart': {
				const i = Number(a.index);
				assert(state.lines[i]?.by, 'Pick a line');
				const h = (state.hearts[a.playerId] = state.hearts[a.playerId] || {});
				if (h[i]) delete h[i];
				else h[i] = true;
				break;
			}
			case 'end': {
				assert(a.playerId === ctx.hostId || state.phase === 'end', 'Host only');
				const score = {};
				for (const h of Object.values(state.hearts)) for (const i of Object.keys(h)) {
					const by = state.lines[i]?.by;
					if (by) score[by] = (score[by] || 0) + 1;
				}
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: score[p.id] || 0 })));
				break;
			}
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me, ctx) {
		const count = {};
		for (const h of Object.values(state.hearts)) for (const i of Object.keys(h)) count[i] = (count[i] || 0) + 1;
		return {
			phase: state.phase,
			lines: state.lines,
			writer: state.order[state.turn],
			deadline: state.deadline,
			secs: state.secs,
			count: state.count,
			total: state.rounds * state.order.length,
			title: state.title,
			finale: state.finale,
			hearts: count,
			myHearts: me ? Object.keys(state.hearts[me] || {}).map(Number) : [],
			aiEnabled: ctx.ai.enabled
		};
	}
};

function startFinale(state, ctx) {
	if (state.phase === 'finale' || state.phase === 'end') return;
	state.phase = 'finale';
	state.deadline = 0;
	const story = state.lines.map((l) => l.text).join(' ');
	if (!ctx.ai.enabled) {
		state.title = 'Our Story';
		state.finale = 'And that is how it happened. Every word of it true (probably). The End.';
		state.phase = 'end';
		return;
	}
	ctx.async(
		ctx.ai.text({
			system: 'You are a playful storyteller for a family game. Given a story written line-by-line by a group, reply with a short fun title on the first line, then a 2-4 sentence ending that ties the threads together. Keep it family-friendly and joyful. No markdown.',
			messages: [{ role: 'user', content: story }],
			maxTokens: 600
		}),
		'finaleDone'
	);
}
