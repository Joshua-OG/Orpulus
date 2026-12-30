// Database housekeeping: folds the write-ahead log into games.db every hour (so the main file is
// never weeks behind) and keeps one backup per day for a week in $DATA_DIR/backups.
import fs from 'node:fs';
import path from 'node:path';
import { db } from './db.js';

const KEEP = 7;
const HOUR = 3600_000;
const dir = () => path.join(process.env.DATA_DIR || path.resolve('data'), 'backups');

export function checkpoint() {
	try {
		db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
	} catch (e) {
		console.warn('checkpoint failed', e?.message || e);
	}
}

/** Write today's backup if there isn't one yet; drop all but the newest KEEP. Returns the new file or null. */
export function dailyBackup(at = new Date()) {
	const d = dir();
	fs.mkdirSync(d, { recursive: true, mode: 0o700 });
	const file = path.join(d, `games-${at.toISOString().slice(0, 10)}.db`);
	let made = null;
	if (!fs.existsSync(file)) {
		// VACUUM INTO makes a complete, consistent copy while the site is running.
		fs.rmSync(`${file}.tmp`, { force: true });
		db.prepare('VACUUM INTO ?').run(`${file}.tmp`);
		fs.chmodSync(`${file}.tmp`, 0o600);
		fs.renameSync(`${file}.tmp`, file);
		made = file;
	}
	const all = fs.readdirSync(d).filter((f) => /^games-\d{4}-\d\d-\d\d\.db$/.test(f)).sort();
	for (const f of all.slice(0, -KEEP)) fs.rmSync(path.join(d, f), { force: true });
	return made;
}

function tick() {
	checkpoint();
	try {
		const f = dailyBackup();
		if (f) console.log(`💾 backup saved: ${path.basename(f)}`);
	} catch (e) {
		console.warn('backup failed', e?.message || e);
	}
}

export function startMaintenance() {
	tick();
	setInterval(tick, HOUR).unref();
}

export function closeDb() {
	checkpoint();
	try {
		db.close();
	} catch {}
}
