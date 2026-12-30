import { t as BASE } from "./base.js";
import { t as error } from "./exports.js";
import { i as createSession, t as SESSION_COOKIE } from "./auth.js";
// src/lib/server/http.js
function requireUser(locals) {
	if (!locals.user) error(401, "Sign in required");
	return locals.user;
}
function requireAdmin(locals) {
	const u = requireUser(locals);
	if (u.role !== "admin") error(403, "Admins only");
	return u;
}
async function body(request) {
	try {
		return await request.json();
	} catch {
		error(400, "Invalid JSON");
	}
}
function setSessionCookie(cookies, userId, url) {
	const { token, maxAge } = createSession(userId);
	writeSessionCookie(cookies, token, maxAge, url);
}
/** (Re)send the session cookie; also used to keep a returning player's cookie from ever lapsing. */
function writeSessionCookie(cookies, token, maxAge, url) {
	cookies.set(SESSION_COOKIE, token, {
		path: BASE,
		httpOnly: true,
		sameSite: "lax",
		secure: url.protocol === "https:",
		maxAge
	});
}
export { writeSessionCookie as a, setSessionCookie as i, requireAdmin as n, requireUser as r, body as t };

//# sourceMappingURL=http.js.map