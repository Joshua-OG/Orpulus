import { r as json, t as error } from "../../../../chunks/exports.js";
import { t as body } from "../../../../chunks/http.js";
import { r as writeGuestCookie } from "../../../../chunks/guests.js";
// src/routes/api/guest/+server.js
function GET({ locals }) {
	var _g$guestId;
	const g = locals.guest;
	if (g) return json({
		guest: {
			name: g.name,
			avatar: g.avatar,
			guestId: (_g$guestId = g.guestId) !== null && _g$guestId !== void 0 ? _g$guestId : null
		},
		source: "browser"
	});
	return json({
		guest: null,
		source: "browser"
	});
}
async function POST({ request, cookies, url }) {
	const b = await body(request);
	if (!writeGuestCookie(cookies, {
		name: b.name,
		avatar: b.avatar,
		guestId: b.guestId
	}, url)) error(400, "Name needed");
	return json({ ok: true });
}
export { GET, POST };

//# sourceMappingURL=_server.js.map