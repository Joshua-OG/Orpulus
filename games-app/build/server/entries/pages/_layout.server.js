import { n as aiEnabled } from "../../chunks/ai.js";
import { v as userCount } from "../../chunks/auth.js";
// src/routes/+layout.server.js
function load({ locals }) {
	var _g$guestId;
	const g = locals.guest;
	const guest = !locals.publicUser && g ? {
		name: g.name,
		avatar: g.avatar,
		guestId: (_g$guestId = g.guestId) !== null && _g$guestId !== void 0 ? _g$guestId : null
	} : null;
	return {
		user: locals.publicUser,
		guest,
		aiEnabled: aiEnabled(),
		setupNeeded: userCount() === 0
	};
}
export { load };

//# sourceMappingURL=_layout.server.js.map