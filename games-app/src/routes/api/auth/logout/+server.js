import { BASE } from '#lib/base.js';
import { json } from '#lib/server/http.js';
import { destroySession, SESSION_COOKIE } from '#lib/server/auth.js';

export async function POST({ cookies }) {
	destroySession(cookies.get(SESSION_COOKIE));
	cookies.delete(SESSION_COOKIE, { path: BASE });
	return json({ ok: true });
}
