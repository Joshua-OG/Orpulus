// Game families, room saving across restarts, no-winner endings, and database backups.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'gjl-improve-'));
const { CATALOG, CATALOG_BY_ID } = await import('../src/lib/games/catalog.js');
const { FAMILIES, familyOf, collapse } = await import('../src/lib/games/families.js');
const { writeRooms, readRooms, unpackRoom } = await import('../src/lib/server/roomstore.js');
const { dailyBackup, checkpoint } = await import('../src/lib/server/maintenance.js');
const { setSetting } = await import('../src/lib/server/db.js');
const { makeRoom } = await import('./harness.mjs');

test('families: real games, each in one family, never a PIN-locked one', () => {
	const seen = new Set();
	for (const f of FAMILIES) {
		assert.ok(f.versions.length > 1, f.id);
		for (const [id, label] of f.versions) {
			assert.ok(CATALOG_BY_ID[id], `${id} exists`);
			assert.ok(label);
			assert.ok(!seen.has(id), `${id} is in one family only`);
			assert.notEqual(CATALOG_BY_ID[id].rating, 'intimate', `${id} is not PIN-locked`);
			seen.add(id);
		}
	}
});

test('collapse shows one playable card per family and loses no other game', () => {
	const all = CATALOG.filter((g) => g.kind !== 'tool');
	const c = collapse(all, (g) => g.rating === 'family' || g.rating === 'teen');
	const fams = c.map((x) => familyOf(x.game.id)).filter(Boolean);
	assert.equal(new Set(fams).size, fams.length);
	assert.equal(fams.length, FAMILIES.length);
	assert.equal(c.reduce((n, x) => n + x.versions, 0), all.length);
	assert.equal(c.find((x) => familyOf(x.game.id)?.id === 'would-you-rather').game.id, 'wyr-party');
});

function liveRoom(gameId = 'quiz-night') {
	const r = makeRoom(gameId, 3);
	const timers = new Set([7]);
	return {
		code: 'ABCD', gameId, hostId: 'p0', status: 'playing', options: r.options, state: r.state, results: null, playlist: ['chess'],
		players: r.players.map((p) => ({ ...p, connected: true, leftAt: 0, sockets: new Set(['s1']) })), watchers: new Set(['tv']), timers,
		pending: new Map([[7, { at: 123, action: { type: 'timeout' } }], [8, { at: 1, action: { type: 'stale' } }]]),
		waiting: new Set([{ type: 'aiDone', extra: { gen: 2 }, state: r.state }, { type: 'old', extra: {}, state: {} }]),
		nightCounted: r.state, createdAt: 1, lastActive: Date.now()
	};
}

test('rooms survive a restart: state, players, timers and the queue come back', () => {
	const file = join(process.env.DATA_DIR, 'rooms.bin');
	const room = liveRoom();
	assert.equal(writeRooms(file, [room]), 1);
	const [saved] = readRooms(file);
	const back = unpackRoom(saved, 5000);
	assert.deepEqual(back.room.state, room.state);
	assert.equal(back.room.nightCounted, back.room.state, 'still the same game for the Game Night score');
	assert.deepEqual(back.room.playlist, ['chess']);
	assert.ok(back.room.players.every((p) => !p.connected && p.leftAt === 5000 && p.sockets.size === 0));
	assert.deepEqual(back.timers, [{ at: 123, action: { type: 'timeout' } }], 'cleared timers stay cleared');
	assert.deepEqual(back.waiting, [{ type: 'aiDone', extra: { gen: 2 } }]);
	assert.equal(writeRooms(file, []), 0);
	assert.ok(!existsSync(file), 'no rooms, no file');
});

test('every multiplayer game can be saved; a broken file or room is harmless', () => {
	const file = join(process.env.DATA_DIR, 'rooms2.bin');
	for (const g of CATALOG.filter((x) => x.kind === 'room')) {
		const r = makeRoom(g.id, Math.max(2, g.players[0]) > g.players[1] ? g.players[1] : Math.max(Math.min(2, g.players[1]), g.players[0]));
		const room = { ...liveRoom(), gameId: g.id, state: r.state };
		assert.equal(writeRooms(file, [room]), 1, g.id);
		assert.deepEqual(readRooms(file)[0].state, r.state, g.id);
	}
	assert.equal(writeRooms(file, [{ ...liveRoom(), state: { f() {} } }, liveRoom()]), 1);
	writeFileSync(file, 'garbage');
	assert.deepEqual(readRooms(file), []);
});

test('talking games end with a recap, scoring games with scores', () => {
	const end = (id, n, play) => {
		const r = makeRoom(id, n);
		const real = r.ctx;
		let opts;
		play?.(r);
		r.engine.action(r.state, { type: 'end', playerId: 'p0' }, { ...real(), finish: (s, o) => { r.results = s; opts = o; } });
		return { r, recap: opts?.recap };
	};
	assert.match(end('deep-talk', 3).recap, /^1 card played/);
	assert.match(end('wyr-couples', 2).recap, /^You matched on 0 of 1 card$/);
	assert.ok(end('wyr-party', 3).recap);
	const scored = end('superlatives', 3, (r) => ['p0', 'p1', 'p2'].forEach((p) => r.as(p, 'vote', { value: 'p1' })));
	assert.equal(scored.recap, null);
	assert.ok(scored.r.results.find((x) => x.playerId === 'p1').score > 0);
	const drink = end('pick-your-poison', 3, (r) => { r.as('p0', 'vote', { value: 'a' }); r.as('p1', 'vote', { value: 'a' }); r.as('p2', 'vote', { value: 'b' }); });
	assert.equal(drink.r.results.find((x) => x.playerId === 'p2').score, 1, 'the minority drink is counted');
});

test('daily backup is a complete copy, made once a day, a week kept', () => {
	setSetting('hello', 'world');
	checkpoint();
	for (let d = 1; d <= 9; d++) assert.ok(dailyBackup(new Date(Date.UTC(2026, 0, d, 12))));
	assert.equal(dailyBackup(new Date(Date.UTC(2026, 0, 9, 18))), null);
	const dir = join(process.env.DATA_DIR, 'backups');
	assert.deepEqual(readdirSync(dir).sort().map((f) => f.slice(6, 16)), ['03', '04', '05', '06', '07', '08', '09'].map((x) => `2026-01-${x}`));
	const copy = new DatabaseSync(join(dir, 'games-2026-01-09.db'), { readOnly: true });
	assert.equal(copy.prepare("SELECT value FROM settings WHERE key = 'hello'").get().value, '"world"');
	copy.close();
});
