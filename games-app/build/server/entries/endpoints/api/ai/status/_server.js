import { r as json } from "../../../../../chunks/exports.js";
import "../../../../../chunks/http.js";
import { n as aiEnabled, o as usageToday, t as AI_MODEL } from "../../../../../chunks/ai.js";
// src/routes/api/ai/status/+server.js
function GET({ locals }) {
	var _locals$user;
	return json({
		enabled: aiEnabled(),
		model: ((_locals$user = locals.user) === null || _locals$user === void 0 ? void 0 : _locals$user.role) === "admin" ? AI_MODEL : void 0,
		usedToday: locals.user ? usageToday(locals.user.id) : 0,
		limit: Number(process.env.AI_DAILY_LIMIT || 300)
	});
}
export { GET };

//# sourceMappingURL=_server.js.map