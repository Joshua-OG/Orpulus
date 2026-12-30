// Opens a SQLite file. Node 22.13+ has SQLite built in. On Node 20 (common on shared hosting) this
// uses node-sqlite3-wasm, which needs no compiler, behind the same few methods the app calls.
import fs from 'node:fs';
import { createRequire } from 'node:module';

const builtin = process.getBuiltinModule?.('node:sqlite');

/** @returns {import('node:sqlite').DatabaseSync} */
export function openDatabase(file) {
	if (builtin) return new builtin.DatabaseSync(file);
	const { Database } = createRequire(import.meta.url)('node-sqlite3-wasm');
	clearStaleLock(`${file}.lock`);
	const db = new Database(file);
	return /** @type {any} */ ({
		exec: (sql) => db.exec(sql),
		// Each call prepares and finalizes its own statement, so nothing leaks.
		prepare: (sql) => ({
			get: (...args) => db.get(sql, args) ?? undefined,
			all: (...args) => db.all(sql, args),
			run: (...args) => db.run(sql, args)
		}),
		close: () => db.close()
	});
}

/** The lock is a folder held for milliseconds. One left by a killed process would block every write. */
function clearStaleLock(lock) {
	try {
		if (Date.now() - fs.statSync(lock).mtimeMs > 30_000) fs.rmdirSync(lock);
	} catch {}
}
