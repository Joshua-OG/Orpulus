// Admin: question pools (sizes, what's unseen), AI top-ups and removing added questions.
import { json, body, requireAdmin } from '#lib/server/http.js';
import { poolStatus, generate, setAuto, clearPool } from '#lib/server/questionbank.js';
import { aiErrorMessage } from '#lib/server/ai.js';

export function GET({ locals }) {
	requireAdmin(locals);
	return json(poolStatus());
}

export async function POST({ request, locals }) {
	requireAdmin(locals);
	const b = await body(request);
	try {
		if (b.action === 'auto') {
			setAuto(!!b.on);
			return json({ ok: true, ...poolStatus() });
		}
		if (b.action === 'generate') {
			const r = await generate(String(b.pool || ''), Number(b.count) || 20, 'admin');
			return json({ ok: true, result: { added: r.added, skipped: r.skipped }, ...poolStatus() });
		}
		if (b.action === 'clear') {
			const r = clearPool(String(b.pool || ''), b.source ? String(b.source) : null);
			return json({ ok: true, result: { removed: r.removed }, ...poolStatus() });
		}
		return json({ error: 'Unknown action' }, { status: 400 });
	} catch (e) {
		// Our own errors (unknown pool, no AI key, already running) are already worded for people.
		return json({ error: e.code === 'AI_UNAVAILABLE' || e.constructor === Error ? e.message : aiErrorMessage(e) }, { status: 400 });
	}
}
