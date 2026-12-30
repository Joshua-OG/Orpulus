// SQLite persistence using Node's built-in `node:sqlite` (no native deps).
// Shared by SvelteKit endpoints and the Socket.IO realtime server; both run in
// the same Node process in production. A globalThis singleton keeps one handle.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = process.env.DATA_DIR || path.resolve('data');
const DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, 'games.db');

const SCHEMA = `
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
	if (DB_FILE !== ':memory:') fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
	const db = new DatabaseSync(DB_FILE);
	db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
	db.exec(SCHEMA);
	return db;
}

/** @type {import('node:sqlite').DatabaseSync} */
export const db = (globalThis.__gjlDb ??= open());

/** @param {any} row */
const plain = (row) => (row ? { ...row } : row);

export const q = {
	/** @param {string} sql @param {...any} args */
	get: (sql, ...args) => plain(db.prepare(sql).get(...args)),
	/** @param {string} sql @param {...any} args */
	all: (sql, ...args) => db.prepare(sql).all(...args).map(plain),
	/** @param {string} sql @param {...any} args */
	run: (sql, ...args) => db.prepare(sql).run(...args)
};

export const now = () => Date.now();

// ---------- settings ----------
export function getSetting(key, fallback = null) {
	const row = q.get('SELECT value FROM settings WHERE key = ?', key);
	return row ? JSON.parse(row.value) : fallback;
}
export function setSetting(key, value) {
	q.run(
		'INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
		key,
		JSON.stringify(value)
	);
}

// ---------- key/value data ----------
export function getUserData(userId, key, fallback = null) {
	const row = q.get('SELECT value FROM user_data WHERE user_id = ? AND key = ?', userId, key);
	return row ? JSON.parse(row.value) : fallback;
}
export function setUserData(userId, key, value) {
	q.run(
		`INSERT INTO user_data(user_id, key, value, updated_at) VALUES(?, ?, ?, ?)
		 ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
		userId,
		key,
		JSON.stringify(value),
		now()
	);
}
export function getShared(key, fallback = null) {
	const row = q.get('SELECT value FROM shared_data WHERE key = ?', key);
	return row ? JSON.parse(row.value) : fallback;
}
export function setShared(key, value) {
	q.run(
		`INSERT INTO shared_data(key, value, updated_at) VALUES(?, ?, ?)
		 ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
		key,
		JSON.stringify(value),
		now()
	);
}

// ---------- custom content ----------
export function listCustom(kind, userId) {
	return q
		.all(
			`SELECT c.*, u.display_name AS owner_name FROM custom_content c JOIN users u ON u.id = c.owner_id
			 WHERE c.kind = ? AND (c.shared = 1 OR c.owner_id = ?) ORDER BY c.updated_at DESC`,
			kind,
			userId ?? -1
		)
		.map((r) => ({ ...r, data: JSON.parse(r.data) }));
}
export function getCustom(id) {
	const r = q.get('SELECT * FROM custom_content WHERE id = ?', id);
	return r ? { ...r, data: JSON.parse(r.data) } : null;
}

// ---------- stats ----------
export function recordPlay(gameId, userId, players = 1) {
	q.run('INSERT INTO plays(game_id, user_id, players, created_at) VALUES(?, ?, ?, ?)', gameId, userId ?? null, players, now());
}
export function recordResults(gameId, roomCode, rows) {
	const stmt = db.prepare(
		'INSERT INTO results(game_id, room_code, user_id, name, score, rank, created_at) VALUES(?, ?, ?, ?, ?, ?, ?)'
	);
	const t = now();
	for (const r of rows) stmt.run(gameId, roomCode ?? null, r.userId ?? null, r.name, Math.round(r.score ?? 0), r.rank ?? 0, t);
}
