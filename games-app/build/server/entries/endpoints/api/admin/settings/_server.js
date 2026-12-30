import { r as json } from "../../../../../chunks/exports.js";
import { n as requireAdmin, t as body } from "../../../../../chunks/http.js";
import { D as q, g as rotateInvite, o as currentInvite } from "../../../../../chunks/auth.js";
import { n as aiEnabled, t as AI_MODEL } from "../../../../../chunks/ai.js";
import { i as roomStats } from "../../../../../chunks/realtime.js";
import { i as revokeAppKey, r as newAppKey, t as appKeyInfo } from "../../../../../chunks/mcp.js";
// src/routes/api/admin/settings/+server.js
var inviteFields = (inv) => ({
	signupCode: inv.code,
	signupFromEnv: !inv.rotating,
	inviteExpiresAt: inv.expiresAt,
	inviteHours: inv.hours,
	now: Date.now()
});
var appFields = () => ({ appKey: appKeyInfo() });
function GET({ locals }) {
	requireAdmin(locals);
	return json({
		...inviteFields(currentInvite()),
		...appFields(),
		ai: {
			enabled: aiEnabled(),
			model: AI_MODEL,
			limit: Number(process.env.AI_DAILY_LIMIT || 300)
		},
		aiToday: q.get("SELECT COALESCE(SUM(count),0) AS n FROM ai_usage WHERE day = ?", (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)).n,
		rooms: roomStats(),
		totals: {
			users: q.get("SELECT COUNT(*) AS n FROM users").n,
			plays: q.get("SELECT COUNT(*) AS n FROM plays").n,
			custom: q.get("SELECT COUNT(*) AS n FROM custom_content").n
		}
	});
}
async function POST({ request, locals }) {
	requireAdmin(locals);
	const b = await body(request);
	if (b.action === "newAppKey") return json({
		ok: true,
		key: newAppKey(locals.user.id),
		...appFields()
	});
	if (b.action === "revokeAppKey") {
		revokeAppKey();
		return json({
			ok: true,
			...appFields()
		});
	}
	const inv = b.action === "rotateCode" && !process.env.SIGNUP_CODE ? rotateInvite() : currentInvite();
	return json({
		ok: true,
		...inviteFields(inv)
	});
}
export { GET, POST };

//# sourceMappingURL=_server.js.map