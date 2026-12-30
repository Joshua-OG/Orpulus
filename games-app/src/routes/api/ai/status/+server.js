import { json } from '#lib/server/http.js';
import { aiEnabled, usageToday, AI_MODEL } from '#lib/server/ai.js';

export function GET({ locals }) {
	return json({
		enabled: aiEnabled(),
		model: locals.user?.role === 'admin' ? AI_MODEL : undefined,
		usedToday: locals.user ? usageToday(locals.user.id) : 0,
		limit: Number(process.env.AI_DAILY_LIMIT || 300)
	});
}
