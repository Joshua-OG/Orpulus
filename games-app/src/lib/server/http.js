import { BASE } from '#lib/base.js';
import { json, error } from '@sveltejs/kit';
import { SESSION_COOKIE, createSession } from './auth.js';

export function requireUser(locals) {
	if (!locals.user) error(401, 'Sign in required');
	return locals.user;
}
export function requireAdmin(locals) {
	const u = requireUser(locals);
	if (u.role !== 'admin') error(403, 'Admins only');
	return u;
}
export async function body(request) {
	try {
		return await request.json();
	} catch {
		error(400, 'Invalid JSON');
	}
}
export function setSessionCookie(cookies, userId, url) {
	const { token, maxAge } = createSession(userId);
	writeSessionCookie(cookies, token, maxAge, url);
}
/** (Re)send the session cookie; also used to keep a returning player's cookie from ever lapsing. */
export function writeSessionCookie(cookies, token, maxAge, url) {
	cookies.set(SESSION_COOKIE, token, {
		path: BASE,
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		maxAge
	});
}
export { json, error };
