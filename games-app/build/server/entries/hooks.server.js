import { f as publicUser, h as resolveSession, m as renewSession, t as SESSION_COOKIE } from "../chunks/auth.js";
import { a as writeSessionCookie } from "../chunks/http.js";
import { n as readGuestCookie, r as writeGuestCookie, t as GUEST_COOKIE } from "../chunks/guests.js";
// src/hooks.server.js
/** @type {import('@sveltejs/kit').Handle} */
async function handle({ event, resolve }) {
	var _auth$user, _auth$session;
	const token = event.cookies.get(SESSION_COOKIE);
	const auth = resolveSession(token);
	event.locals.user = (_auth$user = auth === null || auth === void 0 ? void 0 : auth.user) !== null && _auth$user !== void 0 ? _auth$user : null;
	event.locals.session = (_auth$session = auth === null || auth === void 0 ? void 0 : auth.session) !== null && _auth$session !== void 0 ? _auth$session : null;
	event.locals.publicUser = publicUser(auth === null || auth === void 0 ? void 0 : auth.user, auth === null || auth === void 0 ? void 0 : auth.session);
	if (auth && renewSession(auth.session)) writeSessionCookie(event.cookies, token, 31536e3, event.url);
	const guest = readGuestCookie(event.cookies.get(GUEST_COOKIE));
	event.locals.guest = guest;
	if (guest && guest.renewedAt < Date.now() - 864e5) writeGuestCookie(event.cookies, guest, event.url);
	const response = await resolve(event);
	response.headers.set("X-Content-Type-Options", "nosniff");
	response.headers.set("Referrer-Policy", "same-origin");
	response.headers.set("X-Frame-Options", "SAMEORIGIN");
	response.headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=()");
	return response;
}
export { handle };

//# sourceMappingURL=hooks.server.js.map