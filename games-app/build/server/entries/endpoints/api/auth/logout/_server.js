import { r as json } from "../../../../../chunks/exports.js";
import { t as BASE } from "../../../../../chunks/base.js";
import "../../../../../chunks/http.js";
import { s as destroySession, t as SESSION_COOKIE } from "../../../../../chunks/auth.js";
// src/routes/api/auth/logout/+server.js
async function POST({ cookies }) {
	destroySession(cookies.get(SESSION_COOKIE));
	cookies.delete(SESSION_COOKIE, { path: BASE });
	return json({ ok: true });
}
export { POST };

//# sourceMappingURL=_server.js.map