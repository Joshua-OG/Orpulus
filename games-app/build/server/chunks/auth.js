import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
// src/lib/server/sqlite.js
var _process$getBuiltinMo;
var _process;
var builtin = (_process$getBuiltinMo = (_process = process).getBuiltinModule) === null || _process$getBuiltinMo === void 0 ? void 0 : _process$getBuiltinMo.call(_process, "node:sqlite");
/** @returns {import('node:sqlite').DatabaseSync} */
function openDatabase(file) {
	if (builtin) return new builtin.DatabaseSync(file);
	const { Database } = createRequire(import.meta.url)("node-sqlite3-wasm");
	clearStaleLock(`${file}.lock`);
	const db = new Database(file);
	return {
		exec: (sql) => db.exec(sql),
		prepare: (sql) => ({
			get: (...args) => {
				var _db$get;
				return (_db$get = db.get(sql, args)) !== null && _db$get !== void 0 ? _db$get : void 0;
			},
			all: (...args) => db.all(sql, args),
			run: (...args) => db.run(sql, args)
		}),
		close: () => db.close()
	};
}
/** The lock is a folder held for milliseconds. One left by a killed process would block every write. */
function clearStaleLock(lock) {
	try {
		if (Date.now() - fs.statSync(lock).mtimeMs > 3e4) fs.rmdirSync(lock);
	} catch {}
}
// src/lib/server/db.js
var _globalThis$1;
var _globalThis$__gjlDb;
var DATA_DIR = process.env.DATA_DIR || path.resolve("data");
var DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, "games.db");
var SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	username TEXT NOT NULL UNIQUE COLLATE NOCASE,
	display_name TEXT NOT NULL,
	pass_hash TEXT NOT NULL,
	avatar TEXT NOT NULL DEFAULT '🙂',
	color TEXT NOT NULL DEFAULT '#8b5cf6',
	role TEXT NOT NULL DEFAULT 'member',          -- admin | member | child
	adult_ok INTEGER NOT NULL DEFAULT 0,          -- confirmed 18+ and opted in
	pin_hash TEXT,                                -- intimate-content PIN
	created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
	id TEXT PRIMARY KEY,                          -- sha256 of the cookie token
	user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	expires_at INTEGER NOT NULL,
	pin_until INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS user_data (
	user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	key TEXT NOT NULL,
	value TEXT NOT NULL,
	updated_at INTEGER NOT NULL,
	PRIMARY KEY (user_id, key)
);
CREATE TABLE IF NOT EXISTS shared_data (
	key TEXT PRIMARY KEY,
	value TEXT NOT NULL,
	updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS custom_content (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	kind TEXT NOT NULL,                           -- deck | quiz | story | rules
	title TEXT NOT NULL,
	rating TEXT NOT NULL DEFAULT 'family',
	data TEXT NOT NULL,
	shared INTEGER NOT NULL DEFAULT 1,
	created_at INTEGER NOT NULL,
	updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS results (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	game_id TEXT NOT NULL,
	room_code TEXT,
	user_id INTEGER,
	name TEXT NOT NULL,
	score INTEGER NOT NULL DEFAULT 0,
	rank INTEGER NOT NULL DEFAULT 0,
	created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS results_user ON results(user_id);
CREATE INDEX IF NOT EXISTS results_game ON results(game_id);
CREATE TABLE IF NOT EXISTS plays (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	game_id TEXT NOT NULL,
	user_id INTEGER,
	players INTEGER NOT NULL DEFAULT 1,
	created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ai_usage (
	user_id INTEGER NOT NULL,
	day TEXT NOT NULL,
	count INTEGER NOT NULL DEFAULT 0,
	PRIMARY KEY (user_id, day)
);
CREATE TABLE IF NOT EXISTS guest_names (           -- a guest's last name + avatar, per device address
	ip_hash TEXT PRIMARY KEY,                     -- sha256, never the raw address
	name TEXT NOT NULL,
	avatar TEXT NOT NULL,
	updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
	key TEXT PRIMARY KEY,
	value TEXT NOT NULL
);
`;
function open() {
	if (DB_FILE !== ":memory:") fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
	const db = openDatabase(DB_FILE);
	db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
	db.exec(SCHEMA);
	return db;
}
/** @type {import('node:sqlite').DatabaseSync} */
var db = (_globalThis$__gjlDb = (_globalThis$1 = globalThis).__gjlDb) !== null && _globalThis$__gjlDb !== void 0 ? _globalThis$__gjlDb : _globalThis$1.__gjlDb = open();
/** @param {any} row */
var plain = (row) => row ? { ...row } : row;
var q = {
	/** @param {string} sql @param {...any} args */
	get: (sql, ...args) => plain(db.prepare(sql).get(...args)),
	/** @param {string} sql @param {...any} args */
	all: (sql, ...args) => db.prepare(sql).all(...args).map(plain),
	/** @param {string} sql @param {...any} args */
	run: (sql, ...args) => db.prepare(sql).run(...args)
};
var now = () => Date.now();
function getSetting(key, fallback = null) {
	const row = q.get("SELECT value FROM settings WHERE key = ?", key);
	return row ? JSON.parse(row.value) : fallback;
}
function setSetting(key, value) {
	q.run("INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, JSON.stringify(value));
}
function getUserData(userId, key, fallback = null) {
	const row = q.get("SELECT value FROM user_data WHERE user_id = ? AND key = ?", userId, key);
	return row ? JSON.parse(row.value) : fallback;
}
function setUserData(userId, key, value) {
	q.run(`INSERT INTO user_data(user_id, key, value, updated_at) VALUES(?, ?, ?, ?)
		 ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`, userId, key, JSON.stringify(value), now());
}
function getShared(key, fallback = null) {
	const row = q.get("SELECT value FROM shared_data WHERE key = ?", key);
	return row ? JSON.parse(row.value) : fallback;
}
function setShared(key, value) {
	q.run(`INSERT INTO shared_data(key, value, updated_at) VALUES(?, ?, ?)
		 ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`, key, JSON.stringify(value), now());
}
function listCustom(kind, userId) {
	return q.all(`SELECT c.*, u.display_name AS owner_name FROM custom_content c JOIN users u ON u.id = c.owner_id
			 WHERE c.kind = ? AND (c.shared = 1 OR c.owner_id = ?) ORDER BY c.updated_at DESC`, kind, userId !== null && userId !== void 0 ? userId : -1).map((r) => ({
		...r,
		data: JSON.parse(r.data)
	}));
}
function getCustom(id) {
	const r = q.get("SELECT * FROM custom_content WHERE id = ?", id);
	return r ? {
		...r,
		data: JSON.parse(r.data)
	} : null;
}
function recordResults(gameId, roomCode, rows) {
	var _r$userId, _r$score, _r$rank;
	const stmt = db.prepare("INSERT INTO results(game_id, room_code, user_id, name, score, rank, created_at) VALUES(?, ?, ?, ?, ?, ?, ?)");
	const t = now();
	for (const r of rows) stmt.run(gameId, roomCode !== null && roomCode !== void 0 ? roomCode : null, (_r$userId = r.userId) !== null && _r$userId !== void 0 ? _r$userId : null, r.name, Math.round((_r$score = r.score) !== null && _r$score !== void 0 ? _r$score : 0), (_r$rank = r.rank) !== null && _r$rank !== void 0 ? _r$rank : 0, t);
}
// src/lib/server/auth.js
var _globalThis;
var _globalThis$__gjlBuck;
var SESSION_COOKIE = "gjl_session";
var RENEW_AFTER_MS = 864e5;
var PIN_UNLOCK_MS = 72e5;
function hashSecret(secret) {
	const salt = crypto.randomBytes(16);
	const hash = crypto.scryptSync(String(secret), salt, 64);
	return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}
function verifySecret(secret, stored) {
	if (!stored) return false;
	const [scheme, saltB64, hashB64] = stored.split("$");
	if (scheme !== "scrypt") return false;
	const expected = Buffer.from(hashB64, "base64");
	const actual = crypto.scryptSync(String(secret), Buffer.from(saltB64, "base64"), expected.length);
	return crypto.timingSafeEqual(expected, actual);
}
var sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
/** Public-safe projection of a user row. */
function publicUser(u, session = null) {
	if (!u) return null;
	return {
		id: u.id,
		username: u.username,
		displayName: u.display_name,
		avatar: u.avatar,
		color: u.color,
		role: u.role,
		adultOk: !!u.adult_ok && u.role !== "child",
		hasPin: !!u.pin_hash,
		pinUnlocked: !!session && session.pin_until > now()
	};
}
function userCount() {
	return q.get("SELECT COUNT(*) AS n FROM users").n;
}
var INVITE_MS = Math.max(.25, Number(process.env.INVITE_HOURS || 3)) * 60 * 60 * 1e3;
var INVITE_GRACE_MS = 9e5;
var CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function inviteSecret() {
	let s = getSetting("invite_secret", null);
	if (!s) {
		s = crypto.randomBytes(32).toString("hex");
		setSetting("invite_secret", s);
	}
	return s;
}
function codeForWindow(w) {
	const mac = crypto.createHmac("sha256", inviteSecret()).update(`invite:${w}`).digest();
	let out = "";
	for (let i = 0; i < 6; i++) out += CODE_ALPHABET[mac[i] % 31];
	return `${out.slice(0, 3)}-${out.slice(3)}`;
}
var normCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
/** The invite code to show the admin right now, and when it changes. */
function currentInvite(at = Date.now()) {
	if (process.env.SIGNUP_CODE) return {
		code: process.env.SIGNUP_CODE,
		rotating: false,
		expiresAt: null,
		hours: null
	};
	const w = Math.floor(at / INVITE_MS);
	return {
		code: codeForWindow(w),
		rotating: true,
		expiresAt: (w + 1) * INVITE_MS,
		hours: INVITE_MS / 36e5
	};
}
/** Is this a valid invite code right now? (current window, or the last one within the grace period) */
function checkInvite(code, at = Date.now()) {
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
function rotateInvite() {
	setSetting("invite_secret", crypto.randomBytes(32).toString("hex"));
	return currentInvite();
}
function validateUsername(username) {
	return typeof username === "string" && /^[a-zA-Z0-9_.-]{3,24}$/.test(username);
}
function createUser({ username, password, displayName, avatar = "🙂", color = "#8b5cf6", role = "member", adultOk = false }) {
	const first = userCount() === 0;
	const res = q.run(`INSERT INTO users(username, display_name, pass_hash, avatar, color, role, adult_ok, created_at)
		 VALUES(?, ?, ?, ?, ?, ?, ?, ?)`, username, (displayName || username).slice(0, 32), hashSecret(password), avatar, color, first ? "admin" : role, adultOk ? 1 : 0, now());
	if (first) inviteSecret();
	return q.get("SELECT * FROM users WHERE id = ?", res.lastInsertRowid);
}
function findUserByName(username) {
	return q.get("SELECT * FROM users WHERE username = ?", username);
}
function getUser(id) {
	return q.get("SELECT * FROM users WHERE id = ?", id);
}
function createSession(userId) {
	const token = crypto.randomBytes(32).toString("base64url");
	q.run("INSERT INTO sessions(id, user_id, expires_at) VALUES(?, ?, ?)", sha(token), userId, now() + 31536e6);
	return {
		token,
		maxAge: 31536e3
	};
}
/** @returns {{user:any, session:any} | null} */
function resolveSession(token) {
	if (!token) return null;
	const session = q.get("SELECT * FROM sessions WHERE id = ?", sha(token));
	if (!session) return null;
	if (session.expires_at < now()) {
		q.run("DELETE FROM sessions WHERE id = ?", session.id);
		return null;
	}
	const user = getUser(session.user_id);
	if (!user) return null;
	return {
		user,
		session
	};
}
/** Slide an in-use session's expiry forward. Returns true when the cookie should be re-sent. */
function renewSession(session) {
	const fresh = now() + 31536e6;
	if (!session || fresh - session.expires_at < RENEW_AFTER_MS) return false;
	q.run("UPDATE sessions SET expires_at = ? WHERE id = ?", fresh, session.id);
	session.expires_at = fresh;
	return true;
}
function destroySession(token) {
	if (token) q.run("DELETE FROM sessions WHERE id = ?", sha(token));
}
function unlockPin(sessionId) {
	q.run("UPDATE sessions SET pin_until = ? WHERE id = ?", now() + PIN_UNLOCK_MS, sessionId);
}
function lockPin(sessionId) {
	q.run("UPDATE sessions SET pin_until = 0 WHERE id = ?", sessionId);
}
var buckets = (_globalThis$__gjlBuck = (_globalThis = globalThis).__gjlBuckets) !== null && _globalThis$__gjlBuck !== void 0 ? _globalThis$__gjlBuck : _globalThis.__gjlBuckets = /* @__PURE__ */ new Map();
/** Returns true when allowed. */
function rateLimit(key, max, windowMs) {
	const t = now();
	const b = buckets.get(key);
	if (!b || b.reset < t) {
		if (buckets.size > 2e3) {
			for (const [k, v] of buckets) if (v.reset < t) buckets.delete(k);
		}
		buckets.set(key, {
			n: 1,
			reset: t + windowMs
		});
		return true;
	}
	b.n++;
	return b.n <= max;
}
/** Ratings: family < teen < adult < intimate */
var RATING_ORDER = [
	"family",
	"teen",
	"adult",
	"intimate"
];
/** What content level can this viewer reach right now? */
function maxRating(user, session) {
	if (!user) return "teen";
	if (user.role === "child") return "family";
	if (!user.adult_ok) return "teen";
	if (user.pin_hash && session && session.pin_until > now()) return "intimate";
	return "adult";
}
function canAccess(rating, user, session) {
	return RATING_ORDER.indexOf(rating) <= RATING_ORDER.indexOf(maxRating(user, session));
}
export { setShared as A, getShared as C, q as D, now as E, recordResults as O, getSetting as S, listCustom as T, unlockPin as _, createUser as a, verifySecret as b, findUserByName as c, lockPin as d, publicUser as f, rotateInvite as g, resolveSession as h, createSession as i, setUserData as j, setSetting as k, getUser as l, renewSession as m, canAccess as n, currentInvite as o, rateLimit as p, checkInvite as r, destroySession as s, SESSION_COOKIE as t, hashSecret as u, userCount as v, getUserData as w, getCustom as x, validateUsername as y };

//# sourceMappingURL=auth.js.map