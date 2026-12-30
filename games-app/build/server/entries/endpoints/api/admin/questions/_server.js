import { r as json } from "../../../../../chunks/exports.js";
import { n as requireAdmin, t as body } from "../../../../../chunks/http.js";
import { a as poolStatus, n as clearPool, o as setAuto, r as generate } from "../../../../../chunks/questionbank.js";
import { r as aiErrorMessage } from "../../../../../chunks/ai.js";
// src/routes/api/admin/questions/+server.js
function GET({ locals }) {
	requireAdmin(locals);
	return json(poolStatus());
}
async function POST({ request, locals }) {
	requireAdmin(locals);
	const b = await body(request);
	try {
		if (b.action === "auto") {
			setAuto(!!b.on);
			return json({
				ok: true,
				...poolStatus()
			});
		}
		if (b.action === "generate") {
			const r = await generate(String(b.pool || ""), Number(b.count) || 20, "admin");
			return json({
				ok: true,
				result: {
					added: r.added,
					skipped: r.skipped
				},
				...poolStatus()
			});
		}
		if (b.action === "clear") {
			const r = clearPool(String(b.pool || ""), b.source ? String(b.source) : null);
			return json({
				ok: true,
				result: { removed: r.removed },
				...poolStatus()
			});
		}
		return json({ error: "Unknown action" }, { status: 400 });
	} catch (e) {
		return json({ error: e.code === "AI_UNAVAILABLE" || e.constructor === Error ? e.message : aiErrorMessage(e) }, { status: 400 });
	}
}
export { GET, POST };

//# sourceMappingURL=_server.js.map