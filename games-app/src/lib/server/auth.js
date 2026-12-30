// Accounts, sessions, and the intimate-content PIN.
import crypto from 'node:crypto';
import { q, now, getSetting, setSetting } from './db.js';

export const SESSION_COOKIE = 'gjl_session';
// Sign in once per device: sessions last a year and renew themselves whenever they're used,
// so a regular player never sees the sign-in page again (until they press Log out).
export const SESSION_DAYS = 365;
const RENEW_AFTER_MS = 86400_000; // push the expiry forward at most once a day
const PIN_UNLOCK_MS = 2 * 60 * 60 * 1000; // intimate unlock lasts 2 hours

// ---------- password hashing (scrypt) ----------
export function hashSecret(secret) {
	const salt = crypto.randomBytes(16);
	const hash = crypto.scryptSync(String(secret), salt, 64);
	return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}
export function verifySecret(secret, stored) {
	if (!stored) return false;
	const [scheme, saltB64, hashB64] = stored.split('$');
	if (scheme !== 'scrypt') return false;
	const expected = Buffer.from(hashB64, 'base64');
	const actual = crypto.scryptSync(String(secret), Buffer.from(saltB64, 'base64'), expected.length);
	return crypto.timingSafeEqual(expected, actual);
}

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

// ---------- users ----------
/** Public-safe projection of a user row. */
export function publicUser(u, session = null) {
	if (!u) return null;
	return {
		id: u.id,
		username: u.username,
		displayName: u.display_name,
		avatar: u.avatar,
		color: u.color,
		role: u.role,
		adultOk: !!u.adult_ok && u.role !== 'child',
		hasPin: !!u.pin_hash,
		pinUnlocked: !!session && session.pin_until > now()
	};
}

export function userCount() {
	return q.get('SELECT COUNT(*) AS n FROM users').n;
}

// ---------- invite codes ----------
// By default the invite code rotates every INVITE_HOURS (3). It's derived from a server secret
// and the time window, so nothing needs a timer. A code shared just before it rolls over keeps
// working for a short grace period. Setting SIGNUP_CODE in the environment pins a fixed code instead.
const INVITE_MS = Math.max(0.25, Number(process.env.INVITE_HOURS || 3)) * 60 * 60 * 1000;
const INVITE_GRACE_MS = 15 * 60 * 1000;
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L

function inviteSecret() {
	let s = getSetting('invite_secret', null);
	if (!s) {
		s = crypto.randomBytes(32).toString('hex');
		setSetting('invite_secret', s);
	}
	return s;
}
function codeForWindow(w) {
	const mac = crypto.createHmac('sha256', inviteSecret()).update(`invite:${w}`).digest();
	let out = '';
	for (let i = 0; i < 6; i++) out += CODE_ALPHABET[mac[i] % CODE_ALPHABET.length];
	return `${out.slice(0, 3)}-${out.slice(3)}`;
}
const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/** The invite code to show the admin right now, and when it changes. */
export function currentInvite(at = Date.now()) {
	if (process.env.SIGNUP_CODE) return { code: process.env.SIGNUP_CODE, rotating: false, expiresAt: null, hours: null };
	const w = Math.floor(at / INVITE_MS);
	return { code: codeForWindow(w), rotating: true, expiresAt: (w + 1) * INVITE_MS, hours: INVITE_MS / 3600000 };
}

/** Is this a valid invite code right now? (current window, or the last one within the grace period) */
export function checkInvite(code, at = Date.now()) {
	const given = normCode(code);
	if (!given) return false;
	if (process.env.SIGNUP_CODE) return given === normCode(process.env.SIGNUP_CODE);
	const w = Math.floor(at / INVITE_MS);
	if (given.length !== 6) return false;
	const ok = (x) => crypto.timingSafeEqual(Buffer.from(normCode(codeForWindow(x))), Buffer.from(given));
	if (ok(w)) return true;
	return at - w * INVITE_MS < INVITE_GRACE_MS && ok(w - 1);
}

/** Make a brand-new code right now (the old one stops working immediately). */
export function rotateInvite() {
	setSetting('invite_secret', crypto.randomBytes(32).toString('hex'));
	return currentInvite();
}

export function validateUsername(username) {
	return typeof username === 'string' && /^[a-zA-Z0-9_.-]{3,24}$/.test(username);
}

export function createUser({ username, password, displayName, avatar = '🙂', color = '#8b5cf6', role = 'member', adultOk = false }) {
	const first = userCount() === 0;
	const res = q.run(
		`INSERT INTO users(username, display_name, pass_hash, avatar, color, role, adult_ok, created_at)
		 VALUES(?, ?, ?, ?, ?, ?, ?, ?)`,
		username,
		(displayName || username).slice(0, 32),
		hashSecret(password),
		avatar,
		color,
		first ? 'admin' : role,
		adultOk ? 1 : 0,
		now()
	);
	if (first) inviteSecret(); // set up the rotating invite code shown on the admin page
	return q.get('SELECT * FROM users WHERE id = ?', res.lastInsertRowid);
}

export function findUserByName(username) {
	return q.get('SELECT * FROM users WHERE username = ?', username);
}
export function getUser(id) {
	return q.get('SELECT * FROM users WHERE id = ?', id);
}

// ---------- sessions ----------
export function createSession(userId) {
	const token = crypto.randomBytes(32).toString('base64url');
	q.run(
		'INSERT INTO sessions(id, user_id, expires_at) VALUES(?, ?, ?)',
		sha(token),
		userId,
		now() + SESSION_DAYS * 86400_000
	);
	return { token, maxAge: SESSION_DAYS * 86400 };
}

/** @returns {{user:any, session:any} | null} */
export function resolveSession(token) {
	if (!token) return null;
	const session = q.get('SELECT * FROM sessions WHERE id = ?', sha(token));
	if (!session) return null;
	if (session.expires_at < now()) {
		q.run('DELETE FROM sessions WHERE id = ?', session.id);
		return null;
	}
	const user = getUser(session.user_id);
	if (!user) return null;
	return { user, session };
}

/** Slide an in-use session's expiry forward. Returns true when the cookie should be re-sent. */
export function renewSession(session) {
	const fresh = now() + SESSION_DAYS * 86400_000;
	if (!session || fresh - session.expires_at < RENEW_AFTER_MS) return false;
	q.run('UPDATE sessions SET expires_at = ? WHERE id = ?', fresh, session.id);
	session.expires_at = fresh;
	return true;
}

export function destroySession(token) {
	if (token) q.run('DELETE FROM sessions WHERE id = ?', sha(token));
}

export function unlockPin(sessionId) {
	q.run('UPDATE sessions SET pin_until = ? WHERE id = ?', now() + PIN_UNLOCK_MS, sessionId);
}
export function lockPin(sessionId) {
	q.run('UPDATE sessions SET pin_until = 0 WHERE id = ?', sessionId);
}

/** Parse a raw Cookie header (used by the socket server). */
export function tokenFromCookieHeader(header) {
	if (!header) return null;
	for (const part of header.split(';')) {
		const [k, ...v] = part.trim().split('=');
		if (k === SESSION_COOKIE) { try { return decodeURIComponent(v.join('=')); } catch { return null; } }
	}
	return null;
}

// ---------- simple in-memory rate limiter ----------
const buckets = (globalThis.__gjlBuckets ??= new Map());
/** Returns true when allowed. */
export function rateLimit(key, max, windowMs) {
	const t = now();
	const b = buckets.get(key);
	if (!b || b.reset < t) {
		// Every socket and address gets a bucket: sweep out finished ones now and then.
		if (buckets.size > 2000) for (const [k, v] of buckets) if (v.reset < t) buckets.delete(k);
		buckets.set(key, { n: 1, reset: t + windowMs });
		return true;
	}
	b.n++;
	return b.n <= max;
}

// ---------- content access ----------
/** Ratings: family < teen < adult < intimate */
export const RATING_ORDER = ['family', 'teen', 'adult', 'intimate'];

/** What content level can this viewer reach right now? */
export function maxRating(user, session) {
	if (!user) return 'teen';
	if (user.role === 'child') return 'family';
	if (!user.adult_ok) return 'teen';
	if (user.pin_hash && session && session.pin_until > now()) return 'intimate';
	return 'adult';
}

export function canAccess(rating, user, session) {
	return RATING_ORDER.indexOf(rating) <= RATING_ORDER.indexOf(maxRating(user, session));
}

