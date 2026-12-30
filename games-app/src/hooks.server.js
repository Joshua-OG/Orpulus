import { resolveSession, renewSession, SESSION_COOKIE, SESSION_DAYS, publicUser } from '#lib/server/auth.js';
import { writeSessionCookie } from '#lib/server/http.js';
import { GUEST_COOKIE, readGuestCookie, writeGuestCookie } from '#lib/server/guests.js';

/** @type {import('@sveltejs/kit').Handle} */
export async function handle({ event, resolve }) {
	const token = event.cookies.get(SESSION_COOKIE);
	const auth = resolveSession(token);
	event.locals.user = auth?.user ?? null;
	event.locals.session = auth?.session ?? null;
	event.locals.publicUser = publicUser(auth?.user, auth?.session);
	// Stay signed in: every visit (at most once a day) pushes the session and its cookie another year out.
	if (auth && renewSession(auth.session)) writeSessionCookie(event.cookies, token, SESSION_DAYS * 86400, event.url);
	// Guests: their name/avatar cookie, renewed (at most daily) so it never runs out while they keep playing.
	const guest = readGuestCookie(event.cookies.get(GUEST_COOKIE));
	event.locals.guest = guest;
	if (guest && guest.renewedAt < Date.now() - 86400_000) writeGuestCookie(event.cookies, guest, event.url);

	const response = await resolve(event);
	// Basic hardening for an internet-exposed server.
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'same-origin');
	response.headers.set('X-Frame-Options', 'SAMEORIGIN');
	response.headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
	return response;
}
