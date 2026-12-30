import { json, body, requireAdmin } from '#lib/server/http.js';
import { q } from '#lib/server/db.js';
import { aiEnabled, AI_MODEL } from '#lib/server/ai.js';
import { roomStats } from '#lib/server/realtime.js';
import { currentInvite, rotateInvite } from '#lib/server/auth.js';
import { newAppKey, revokeAppKey, appKeyInfo } from '#lib/server/mcp.js';

const inviteFields = (inv) => ({ signupCode: inv.code, signupFromEnv: !inv.rotating, inviteExpiresAt: inv.expiresAt, inviteHours: inv.hours, now: Date.now() });

const appFields = () => ({ appKey: appKeyInfo() });

export function GET({ locals }) {
	requireAdmin(locals);
	return json({
		...inviteFields(currentInvite()),
		...appFields(),
		ai: { enabled: aiEnabled(), model: AI_MODEL, limit: Number(process.env.AI_DAILY_LIMIT || 300) },
		aiToday: q.get("SELECT COALESCE(SUM(count),0) AS n FROM ai_usage WHERE day = ?", new Date().toISOString().slice(0, 10)).n,
		rooms: roomStats(),
		totals: {
			users: q.get('SELECT COUNT(*) AS n FROM users').n,
			plays: q.get('SELECT COUNT(*) AS n FROM plays').n,
			custom: q.get('SELECT COUNT(*) AS n FROM custom_content').n
		}
	});
}

export async function POST({ request, locals }) {
	requireAdmin(locals);
	const b = await body(request);
	// AI apps: make a new connector key (shown once) or switch the connector off.
	if (b.action === 'newAppKey') return json({ ok: true, key: newAppKey(locals.user.id), ...appFields() });
	if (b.action === 'revokeAppKey') {
		revokeAppKey();
		return json({ ok: true, ...appFields() });
	}
	const inv = b.action === 'rotateCode' && !process.env.SIGNUP_CODE ? rotateInvite() : currentInvite();
	return json({ ok: true, ...inviteFields(inv) });
}
