import { json, error, body, setSessionCookie } from '#lib/server/http.js';
import { findUserByName, verifySecret, rateLimit, publicUser } from '#lib/server/auth.js';

export async function POST({ request, cookies, url, getClientAddress }) {
	const b = await body(request);
	const ip = getClientAddress();
	if (!rateLimit(`login:${ip}`, 20, 15 * 60_000) || !rateLimit(`login-u:${String(b.username).toLowerCase()}`, 10, 15 * 60_000))
		error(429, 'Too many attempts — wait 15 minutes');
	const user = findUserByName(String(b.username || ''));
	if (!user || !verifySecret(String(b.password || ''), user.pass_hash)) error(401, 'Wrong username or password');
	setSessionCookie(cookies, user.id, url);
	return json({ user: publicUser(user) });
}
