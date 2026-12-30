// Keeps live rooms across a server restart. Rooms live in memory; this writes them to a small file
// next to the database (every 30 s and on shutdown) and reads them back at startup, so an update or
// reboot in the middle of game night doesn't end the game: phones reconnect and carry on.
//
// PIN-locked games are never written to disk.
import fs from 'node:fs';
import path from 'node:path';
import v8 from 'node:v8';

const VERSION = 1;
const FIELDS = ['code', 'gameId', 'hostId', 'hostWas', 'status', 'options', 'state', 'results', 'recap', 'teamCount', 'teamResults', 'playlist', 'night', 'nightCounted', 'createdAt', 'lastActive'];

/** A plain copy of a room: no sockets or timers. Timers become {at, action} so they can be re-armed. */
export function packRoom(room) {
	const out = {};
	for (const k of FIELDS) out[k] = room[k];
	out.players = room.players.map(({ sockets, ...p }) => p);
	out.timers = [...(room.pending ?? new Map())].filter(([id]) => room.timers.has(id)).map(([, t]) => t);
	// AI calls that were under way can't be resumed: the game is told they failed and uses its fallback.
	out.waiting = [...(room.waiting ?? [])].filter((w) => w.state === room.state).map(({ type, extra }) => ({ type, extra }));
	return out;
}

/** Rebuild a live room from packRoom's copy. Everyone starts disconnected until their phone returns. */
export function unpackRoom(saved, now = Date.now()) {
	const { timers, waiting, players, ...rest } = saved;
	return {
		room: {
			...rest,
			players: players.map((p) => ({ ...p, sockets: new Set(), connected: false, leftAt: p.leftAt || (p.connected ? now : 0) })),
			watchers: new Set(),
			timers: new Set(),
			pending: new Map(),
			waiting: new Set()
		},
		timers,
		waiting
	};
}

export function writeRooms(file, rooms) {
	const packed = [];
	for (const room of rooms) {
		try {
			// Serialized one by one, so a room that can't be saved never costs the others.
			packed.push(v8.serialize(packRoom(room)));
		} catch (e) {
			console.warn(`[room ${room.code}] not saved:`, e?.message || e);
		}
	}
	if (!packed.length) {
		fs.rmSync(file, { force: true });
		return 0;
	}
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(`${file}.tmp`, v8.serialize({ v: VERSION, rooms: packed }), { mode: 0o600 });
	fs.renameSync(`${file}.tmp`, file);
	return packed.length;
}

export function readRooms(file) {
	if (!fs.existsSync(file)) return [];
	try {
		const d = v8.deserialize(fs.readFileSync(file));
		return d?.v === VERSION ? d.rooms.map((b) => v8.deserialize(b)) : [];
	} catch (e) {
		console.warn('Saved rooms could not be read:', e?.message || e);
		return [];
	}
}
