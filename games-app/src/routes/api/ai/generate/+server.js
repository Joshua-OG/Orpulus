// Structured AI generation: decks, quizzes, quest lines, 30-day plans, mystery cases.
import { json, error, body, requireUser } from '#lib/server/http.js';
import { aiJSON, aiEnabled, aiErrorMessage } from '#lib/server/ai.js';
import { GENERATE, SCHEMAS, MODES } from '#lib/server/prompts.js';
import { rateLimit, canAccess } from '#lib/server/auth.js';

export async function POST({ request, locals }) {
	const user = requireUser(locals);
	if (!aiEnabled()) error(503, 'AI_UNAVAILABLE');
	if (!rateLimit(`aigen:${user.id}`, 6, 60_000)) error(429, 'Slow down a little');
	const b = await body(request);
	const topic = String(b.prompt || '').slice(0, 1500).trim();
	if (!topic) error(400, 'Describe what you want');
	const count = Math.max(4, Math.min(40, Number(b.count) || 20));
	let rating = ['family', 'teen', 'adult', 'intimate'].includes(b.rating) ? b.rating : 'family';
	if (!canAccess(rating, user, locals.session)) rating = user.role === 'child' ? 'family' : 'teen';
	const heat = ['mild', 'medium', 'hot'].includes(b.heat) ? b.heat : 'medium';

	let system, prompt, schema;
	switch (b.kind) {
		case 'deck':
			system = GENERATE.deck(heat, rating);
			prompt = `Create a deck of ${count} cards. Theme / instructions: ${topic}`;
			schema = SCHEMAS.deck;
			break;
		case 'quiz':
			system = GENERATE.quiz(rating);
			prompt = `Create ${count} trivia questions. Topic / instructions: ${topic}`;
			schema = SCHEMAS.quiz;
			break;
		case 'lifequest':
			system = MODES.lifequest.system;
			prompt = `Goal: ${topic}\nCreate 4–8 quests: a mix of daily habits, side quests, and one epic quest. XP: daily 10–25, side 30–80, epic 150–400.`;
			schema = SCHEMAS.lifequest;
			break;
		case 'dreams':
			system = MODES.dreams.system;
			prompt = `Dream: ${topic}\nCreate a 30-day challenge with exactly 30 short daily tasks (one sentence each) that build progressively.`;
			schema = SCHEMAS.dreams;
			break;
		case 'mystery':
			system = MODES.mystery.system;
			prompt = `Create a mystery case. Setting / theme: ${topic}. 4 suspects, 5–7 pieces of evidence, 2–3 interview lines per suspect. "culprit" must exactly equal one suspect's name.`;
			schema = SCHEMAS.mystery;
			break;
		default:
			error(400, 'Unknown kind');
	}
	if (user.role === 'child') system += '\nThe user is a child: keep everything G-rated.';
	try {
		const data = await aiJSON({ system, prompt, schema, userId: user.id });
		return json({ data, rating });
	} catch (err) {
		console.warn('AI generate failed', err?.message);
		error(502, aiErrorMessage(err));
	}
}
