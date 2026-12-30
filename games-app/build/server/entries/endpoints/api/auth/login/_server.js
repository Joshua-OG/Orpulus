import { r as json, t as error } from "../../../../../chunks/exports.js";
import { i as setSessionCookie, t as body } from "../../../../../chunks/http.js";
import { b as verifySecret, c as findUserByName, f as publicUser, p as rateLimit } from "../../../../../chunks/auth.js";
// src/routes/api/auth/login/+server.js
async function POST({ request, cookies, url, getClientAddress }) {
	const b = await body(request);
	const ip = getClientAddress();
	if (!rateLimit(`login:${ip}`, 20, 9e5) || !rateLimit(`login-u:${String(b.username).toLowerCase()}`, 10, 9e5)) error(429, "Too many attempts — wait 15 minutes");
	const user = findUserByName(String(b.username || ""));
	if (!user || !verifySecret(String(b.password || ""), user.pass_hash)) error(401, "Wrong username or password");
	setSessionCookie(cookies, user.id, url);
	return json({ user: publicUser(user) });
}
export { POST };

//# sourceMappingURL=_server.js.map