import { r as json, t as error } from "../../../../../chunks/exports.js";
import { r as requireUser, t as body } from "../../../../../chunks/http.js";
import { A as setShared, C as getShared, j as setUserData, w as getUserData } from "../../../../../chunks/auth.js";
// src/routes/api/data/[key]/+server.js
var KEY_RE = /^[a-zA-Z0-9:_.-]{1,96}$/;
function checkShared(key, user) {
	const m = key.match(/^pair:(\d+)-(\d+):/);
	if (m && ![Number(m[1]), Number(m[2])].includes(user.id)) error(403, "Not your shared space");
	const inbox = key.match(/^inbox:(\d+):/);
	return { inboxOwner: inbox ? Number(inbox[1]) : null };
}
function GET({ params, url, locals }) {
	const user = requireUser(locals);
	if (!KEY_RE.test(params.key)) error(400, "Bad key");
	if (url.searchParams.get("scope") === "shared") {
		const { inboxOwner } = checkShared(params.key, user);
		if (inboxOwner !== null && inboxOwner !== user.id) error(403, "Not your inbox");
		return json({ value: getShared(params.key) });
	}
	return json({ value: getUserData(user.id, params.key) });
}
async function PUT({ params, url, request, locals }) {
	var _b$value, _b$value3;
	const user = requireUser(locals);
	if (!KEY_RE.test(params.key)) error(400, "Bad key");
	const b = await body(request);
	if (JSON.stringify((_b$value = b.value) !== null && _b$value !== void 0 ? _b$value : null).length > 4e5) error(413, "Too much data");
	if (url.searchParams.get("scope") === "shared") {
		var _b$value2;
		checkShared(params.key, user);
		setShared(params.key, (_b$value2 = b.value) !== null && _b$value2 !== void 0 ? _b$value2 : null);
	} else setUserData(user.id, params.key, (_b$value3 = b.value) !== null && _b$value3 !== void 0 ? _b$value3 : null);
	return json({ ok: true });
}
export { GET, PUT };

//# sourceMappingURL=_server.js.map