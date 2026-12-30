// Fantasy Builder: each partner secretly picks ingredients, then Claude writes a tasteful,
// romantic scene from the combination (fades to black; nothing explicit). Offline fallback included.
import { FANTASY } from '../content/party.js';
import { assert, clampText } from './_util.js';
import { isPlayer } from './_phase.js';

const SYSTEM = `You write short, tasteful, romantic and sensual vignettes for an adult couple who chose this experience together.
Rules: second person plural ("you two") or names given; consent and mutual enthusiasm are clear; build atmosphere, emotion, anticipation and sensory detail;
keep it suggestive, not explicit — no graphic sexual description; fade to black at the most intimate moment. 220-320 words. No title, no preamble.`;

function fallbackStory(p, names) {
	const [a, b] = names;
	return `${p.setting}. The world outside goes quiet, and it's just the two of you.\n\n${a} catches ${b}'s eye and the mood settles into something ${p.mood.toLowerCase()}. There's no rush tonight — only the slow, warm feeling of being exactly where you want to be.\n\n${p.detail} turns out to be the perfect touch. ${b} laughs softly, ${a} leans closer, and every small moment — a brush of fingers, a whispered word — feels deliberate and new.\n\nYou check in with a look, then a smile: yes. Absolutely yes.\n\nThe candlelight flickers. The rest of the story is yours to write…`;
}

export default {
	setup(ctx) {
		return { picks: {}, phase: 'pick', story: '', combo: null, error: null, gen: 0 };
	},
	action(state, a, ctx) {
		const me = a.playerId;
		switch (a.type) {
			case 'pick': {
				assert(state.phase === 'pick', 'Already combined');
				assert(isPlayer(ctx, me), 'Spectators cannot play');
				const p = {
					setting: FANTASY.setting.includes(a.setting) ? a.setting : null,
					mood: FANTASY.mood.includes(a.mood) ? a.mood : null,
					detail: FANTASY.detail.includes(a.detail) ? a.detail : null,
					wish: clampText(a.wish, 140)
				};
				assert(p.setting && p.mood && p.detail, 'Pick one of each');
				state.picks[me] = p;
				if (ctx.players.every((pl) => state.picks[pl.id])) combine(state, ctx);
				break;
			}
			case 'storyDone':
				if (a.gen !== state.gen) return;
				if (a.error || !a.result) {
					state.error = a.error || 'No story';
					state.story = fallbackStory(state.combo, ctx.players.map((p) => p.name));
					state.offline = true;
				} else state.story = a.result;
				state.phase = 'story';
				break;
			case 'again':
				assert(state.phase === 'story', 'Not yet');
				state.phase = 'pick';
				state.picks = {};
				state.story = '';
				state.combo = null;
				state.error = null;
				break;
			case 'end':
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: 1 })), { recap: 'A story made by both of you' });
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me, ctx) {
		return {
			phase: state.phase,
			options: FANTASY,
			picked: Object.keys(state.picks),
			mine: me ? state.picks[me] ?? null : null,
			combo: state.combo,
			story: state.story,
			offline: !!state.offline,
			aiEnabled: ctx.ai.enabled,
			error: state.error
		};
	}
};

function combine(state, ctx) {
	const picks = Object.values(state.picks);
	const pick = (k) => ctx.pick(picks.map((p) => p[k]));
	state.combo = { setting: pick('setting'), mood: pick('mood'), detail: pick('detail'), wishes: picks.map((p) => p.wish).filter(Boolean) };
	state.gen++;
	const names = ctx.players.map((p) => p.name);
	if (!ctx.ai.enabled) {
		state.story = fallbackStory(state.combo, names);
		state.offline = true;
		state.phase = 'story';
		return;
	}
	state.phase = 'writing';
	state.story = '';
	state.offline = false;
	const heat = ctx.options.heat || 'medium';
	const prompt = `Partners: ${names.join(' and ')}.\nSetting: ${state.combo.setting}\nMood: ${state.combo.mood}\nA detail to include: ${state.combo.detail}\nHeat level: ${heat} (mild = romantic and sweet, medium = flirty and sensual, hot = steamy tension, still non-explicit)\n${state.combo.wishes.length ? 'Their whispered wishes: ' + state.combo.wishes.join(' / ') : ''}`;
	const gen = state.gen;
	let lastBroadcast = 0;
	ctx.async(
		ctx.ai.text({
			system: SYSTEM,
			messages: [{ role: 'user', content: prompt }],
			maxTokens: 1500,
			onText: (t) => {
				if (state.gen !== gen) return;
				state.story += t;
				if (Date.now() - lastBroadcast > 350) {
					lastBroadcast = Date.now();
					ctx.broadcast();
				}
			}
		}),
		'storyDone',
		{ gen }
	);
}
