import { json, error, body } from '#lib/server/http.js';
import { writeGuestCookie } from '#lib/server/guests.js';

export function GET({ locals }) {
	const g = locals.guest;
	if (g) return json({ guest: { name: g.name, avatar: g.avatar, guestId: g.guestId ?? null }, source: 'browser' });
	return json({ guest: null, source: 'browser' });
}

export async function POST({ request, cookies, url }) {
	const b = await body(request);
	// The browser's own copy (name, avatar, player id) lasts 400 days and renews on every visit.
	if (!writeGuestCookie(cookies, { name: b.name, avatar: b.avatar, guestId: b.guestId }, url)) error(400, 'Name needed');
	return json({ ok: true });
}
