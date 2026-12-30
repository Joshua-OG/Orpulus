import { BASE } from '#lib/base.js';
// Remember a guest's name and avatar by the address their phone connects from, so a guest
// whose browser forgot them (cleared storage, a QR scan opening a different browser) gets
// their name back instead of typing it again. Only a hash of the address is stored.
import crypto from 'node:crypto';
import { q, now } from './db.js';

// As long as browsers allow: Chrome caps cookies at 400 days, and every visit renews both.
export const GUEST_DAYS = 400;
const KEEP_MS = GUEST_DAYS * 86400_000;
export const GUEST_COOKIE = 'gjl_guest';
const hashIp = (ip) => crypto.createHash('sha256').update(`gjl-guest:${ip}`).digest('hex');
const cleanName = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 20);

export function rememberGuest(ip, { name, avatar }) {
	const n = cleanName(name);
	if (!ip || !n) return false;
	const a = typeof avatar === 'string' && avatar.length && avatar.length <= 8 ? avatar : '🦊';
	q.run(
		`INSERT INTO guest_names(ip_hash, name, avatar, updated_at) VALUES(?, ?, ?, ?)
		 ON CONFLICT(ip_hash) DO UPDATE SET name = excluded.name, avatar = excluded.avatar, updated_at = excluded.updated_at`,
		hashIp(ip),
		n,
		a,
		now()
	);
	q.run('DELETE FROM guest_names WHERE updated_at < ?', now() - KEEP_MS);
	return true;
}

/** @returns {{name:string, avatar:string} | null} */
export function recallGuest(ip) {
	if (!ip) return null;
	const row = q.get('SELECT name, avatar, updated_at FROM guest_names WHERE ip_hash = ?', hashIp(ip));
	if (!row || row.updated_at < now() - KEEP_MS) return null;
	// Using it keeps it: push the expiry out again (at most once a day).
	if (row.updated_at < now() - 86400_000) q.run('UPDATE guest_names SET updated_at = ? WHERE ip_hash = ?', now(), hashIp(ip));
	return { name: row.name, avatar: row.avatar };
}

// ---------- per-browser cookie ----------
// Set by the server (not by page scripts), so Safari doesn't wipe it after 7 days the way it does
// localStorage. Holds just the guest's name, avatar and player id, plus when it was last renewed.
const ID_RE = /^[a-zA-Z0-9_-]{8,40}$/;
export function guestCookieValue({ name, avatar, guestId }) {
	const n = cleanName(name);
	if (!n) return null;
	const g = { n, a: typeof avatar === 'string' && avatar.length && avatar.length <= 8 ? avatar : '🦊', t: now() };
	if (typeof guestId === 'string' && ID_RE.test(guestId)) g.id = guestId;
	return Buffer.from(JSON.stringify(g)).toString('base64url');
}
/** @returns {{name:string, avatar:string, guestId?:string, renewedAt:number} | null} */
export function readGuestCookie(value) {
	if (!value) return null;
	try {
		const g = JSON.parse(Buffer.from(String(value), 'base64url').toString('utf8'));
		const name = cleanName(g?.n);
		if (!name) return null;
		const out = { name, avatar: typeof g.a === 'string' && g.a.length <= 8 ? g.a : '🦊', renewedAt: Number(g.t) || 0 };
		if (typeof g.id === 'string' && ID_RE.test(g.id)) out.guestId = g.id;
		return out;
	} catch {
		return null;
	}
}
export function writeGuestCookie(cookies, guest, url) {
	const v = guestCookieValue(guest);
	if (!v) return false;
	cookies.set(GUEST_COOKIE, v, { path: BASE, httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: GUEST_DAYS * 86400 });
	return true;
}