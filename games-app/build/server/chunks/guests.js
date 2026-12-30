import { t as BASE } from "./base.js";
import { E as now } from "./auth.js";
var GUEST_COOKIE = "gjl_guest";
var cleanName = (s) => String(s !== null && s !== void 0 ? s : "").replace(/\s+/g, " ").trim().slice(0, 20);
var ID_RE = /^[a-zA-Z0-9_-]{8,40}$/;
function guestCookieValue({ name, avatar, guestId }) {
	const n = cleanName(name);
	if (!n) return null;
	const g = {
		n,
		a: typeof avatar === "string" && avatar.length && avatar.length <= 8 ? avatar : "🦊",
		t: now()
	};
	if (typeof guestId === "string" && ID_RE.test(guestId)) g.id = guestId;
	return Buffer.from(JSON.stringify(g)).toString("base64url");
}
/** @returns {{name:string, avatar:string, guestId?:string, renewedAt:number} | null} */
function readGuestCookie(value) {
	if (!value) return null;
	try {
		const g = JSON.parse(Buffer.from(String(value), "base64url").toString("utf8"));
		const name = cleanName(g === null || g === void 0 ? void 0 : g.n);
		if (!name) return null;
		const out = {
			name,
			avatar: typeof g.a === "string" && g.a.length <= 8 ? g.a : "🦊",
			renewedAt: Number(g.t) || 0
		};
		if (typeof g.id === "string" && ID_RE.test(g.id)) out.guestId = g.id;
		return out;
	} catch {
		return null;
	}
}
function writeGuestCookie(cookies, guest, url) {
	const v = guestCookieValue(guest);
	if (!v) return false;
	cookies.set(GUEST_COOKIE, v, {
		path: BASE,
		httpOnly: true,
		sameSite: "lax",
		secure: url.protocol === "https:",
		maxAge: 3456e4
	});
	return true;
}
export { readGuestCookie as n, writeGuestCookie as r, GUEST_COOKIE as t };

//# sourceMappingURL=guests.js.map