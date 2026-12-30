import { BASE } from '#lib/base.js';
// Realtime room server (Socket.IO).
//
// Every multiplayer game is a pure-ish "engine" module with this shape:
//   setup(ctx) -> state
//   action(state, action, ctx)          // action = { type, playerId, ...payload }
//   view(state, playerId|null, ctx) -> object sent to that player (null = TV/spectator)
//   join?(state, player, ctx) / leave?(state, playerId, ctx)
// The server is authoritative: clients only ever receive their own view, so
// hidden roles, hands and secret answers never leak to other devices.
import { Server } from 'socket.io';
import crypto from 'node:crypto';
import { resolveSession, tokenFromCookieHeader, canAccess, rateLimit } from './auth.js';
import { recordPlay, recordResults, getCustom, listCustom } from './db.js';
import { freshOrder, markSeen } from './freshness.js';
import { startQuestionBank } from './questionbank.js';
import { newNight, addGame, undoLast, nightView } from './gamenight.js';
import { aiStream, aiJSON, aiEnabled, aiErrorMessage } from './ai.js';
import { CATALOG_BY_ID } from '../games/catalog.js';
import { ENGINES } from '../games/engines/index.js';
import { writeRooms, readRooms, unpackRoom } from './roomstore.js';
import path from 'node:path';
import { supportsTeams, dealTeams, smallestTeam, teamStandings, TEAM_COUNTS } from '../games/teams.js';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I/O to avoid confusion
const ROOM_IDLE_MS = 6 * 60 * 60 * 1000;
const LOBBY_DROP_MS = 90 * 1000;
// A host whose phone sleeps or drops off the wifi keeps the crown this long before someone else gets it.
const HOST_GRACE_MS = Number(process.env.HOST_GRACE_MS || 45_000);
const ROOMS_FILE = path.join(process.env.DATA_DIR || path.resolve('data'), 'rooms.bin');

/** @type {Map<string, any>} */
const rooms = (globalThis.__gjlRooms ??= new Map());

export function roomStats() {
	return { rooms: rooms.size, players: [...rooms.values()].reduce((n, r) => n + r.players.filter((p) => p.connected).length, 0) };
}

// ---------------------------------------------------------------------------
// Public listings contain no player identities or custom game content.
export function openRooms(user) {
	const result = [];
	for (const r of rooms.values()) {
		if (!r.listed || r.status !== 'lobby' || !r.players.some(p => p.id === r.hostId && p.connected)) continue;
		const game = entryFor(r);
		if (!['family', 'teen'].includes(game.rating) || !canAccess(game.rating, user, null)) continue;
		const count = r.players.filter(p => !p.spectator).length;
		if (count < game.players[1]) result.push({ code: r.code, gameId: game.id, count });
	}
	return result.reverse().slice(0, 60);
}

// Used by the AI-app connector (/mcp): open and inspect rooms without a socket.
// ---------------------------------------------------------------------------
/** Open a lobby hosted by `user` (a users-table row). They take over as host when they open the link. */
export function createRoomForUser(user, gameId, options = {}, teams = 0) {
	const entry = CATALOG_BY_ID[gameId];
	if (!entry || entry.kind !== 'room') throw new Error(`Unknown multiplayer game: ${gameId}`);
	if (entry.rating === 'intimate') throw new Error('Intimate games are PIN-locked: open them on the site instead');
	if (isAdultRating(entry.rating) && !user.adult_ok) throw new Error('18+ games are switched off for this account');
	const code = newCode();
	const room = {
		code, gameId, hostId: `u${user.id}`, status: 'lobby', players: [], watchers: new Set(),
		options: sanitizeOptions(entry, options), state: null, timers: new Set(), results: null,
		teamCount: 0, teamResults: null, playlist: [], createdAt: Date.now(), lastActive: Date.now()
	};
	if (teams && supportsTeams(entry) && TEAM_COUNTS.includes(teams)) room.teamCount = teams;
	rooms.set(code, room);
	const p = addPlayer(room, { id: `u${user.id}`, userId: user.id, name: user.display_name, avatar: user.avatar, color: user.color, isGuest: false, user });
	// Not here yet: they join properly when they open the room link. (leftAt 0 = never auto-dropped.)
	p.connected = false;
	return code;
}

/** A plain summary of a room for AI apps (no secret game state). */
export function roomSummary(code) {
	const room = rooms.get(String(code || '').toUpperCase());
	if (!room) return null;
	const entry = CATALOG_BY_ID[room.gameId];
	const host = room.players.find((p) => p.id === room.hostId);
	return {
		code: room.code,
		game: { id: entry.id, name: entry.name, emoji: entry.emoji, players: entry.players },
		status: room.results ? 'finished' : room.status,
		host: host?.name ?? null,
		teams: teamsOn(room),
		players: room.players.map((p) => ({ name: p.name, avatar: p.avatar, here: p.connected, watching: !!p.spectator, team: p.team ?? null, sharesDeviceWith: p.ownerId ? room.players.find((o) => o.id === p.ownerId)?.name ?? null : null })),
		tvWatching: room.watchers.size,
		results: room.results?.map((r) => ({ rank: r.rank, name: r.name, score: r.score, team: r.team ?? null })) ?? null,
		teamResults: room.results ? room.teamResults?.map((t) => ({ rank: t.rank, team: t.name, score: t.score })) ?? null : null,
		gameNight: (() => {
			const n = nightView(room.night, room.players);
			return n && { gamesPlayed: n.games, standings: n.standings.map((s) => ({ rank: s.rank, name: s.name, points: s.points, wins: s.wins, played: s.played, stillHere: s.here })), recentGames: n.history.map((g) => ({ game: CATALOG_BY_ID[g.gameId]?.name ?? g.gameId, winners: g.winners.map((id) => n.standings.find((s) => s.id === id)?.name ?? '?') })) };
		})(),
		ageMinutes: Math.round((Date.now() - room.createdAt) / 60000)
	};
}

/** Every live room, newest first. */
export function listRoomSummaries() {
	return [...rooms.values()].sort((a, b) => b.createdAt - a.createdAt).map((r) => roomSummary(r.code));
}

function newCode() {
	for (let i = 0; i < 1000; i++) {
		let c = '';
		for (let j = 0; j < 4; j++) c += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
		if (!rooms.has(c)) return c;
	}
	throw new Error('No room codes available');
}

const AVATARS = ['🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐯', '🐨', '🐵', '🐧', '🦉', '🐢', '🦋', '🐳', '🦖', '🐝'];
const COLORS = ['#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#a3e635'];

function identify(socket) {
	const token = tokenFromCookieHeader(socket.handshake.headers.cookie);
	const auth = resolveSession(token);
	if (auth) {
		const u = auth.user;
		return {
			id: `u${u.id}`,
			userId: u.id,
			name: u.display_name,
			avatar: u.avatar,
			color: u.color,
			isGuest: false,
			user: u,
			session: auth.session
		};
	}
	const a = socket.handshake.auth || {};
	const guestId = typeof a.guestId === 'string' && /^[a-zA-Z0-9_-]{8,40}$/.test(a.guestId) ? a.guestId : crypto.randomUUID();
	return {
		id: 'g' + crypto.createHash('sha256').update(guestId).digest('hex').slice(0, 32),
		userId: null,
		name: cleanName(a.guestName) || 'Guest',
		avatar: typeof a.guestAvatar === 'string' && a.guestAvatar.length <= 8 ? a.guestAvatar : AVATARS[crypto.randomInt(AVATARS.length)],
		color: COLORS[crypto.randomInt(COLORS.length)],
		isGuest: true,
		user: null,
		session: null
	};
}

function cleanName(n) {
	if (typeof n !== 'string') return '';
	return n.replace(/[<>]/g, '').trim().slice(0, 20);
}

function uniqueName(room, name, selfId) {
	let base = name || 'Player';
	let candidate = base;
	let i = 2;
	while (room.players.some((p) => p.id !== selfId && p.name.toLowerCase() === candidate.toLowerCase())) candidate = `${base} ${i++}`;
	return candidate;
}

const publicPlayer = (p) => ({
	id: p.id,
	name: p.name,
	avatar: p.avatar,
	color: p.color,
	connected: p.connected,
	isGuest: p.isGuest,
	ageOk: p.ageOk,
	spectator: p.spectator,
	// Pass-and-play: a player who shares another player's device (that player's id).
	ownerId: p.ownerId ?? null,
	// Group play: team index, when the room is playing in teams.
	team: p.team ?? null
});

// ---------------------------------------------------------------------------
// Group play (teams). Room-level so teams survive switching games.
// ---------------------------------------------------------------------------
/** Number of teams in effect for the current game (0 = everyone for themselves). */
const teamsOn = (room) => (supportsTeams(CATALOG_BY_ID[room.gameId]) ? room.teamCount || 0 : 0);
const teamMap = (room) => Object.fromEntries(room.players.filter((p) => p.team != null).map((p) => [p.id, p.team]));
function setTeamCount(room, count) {
	room.teamCount = count;
	if (!count) {
		for (const p of room.players) p.team = null;
		return;
	}
	const ids = shuffleIds(room.players.filter((p) => !p.spectator).map((p) => p.id));
	const dealt = dealTeams(ids, count);
	for (const p of room.players) p.team = dealt[p.id] ?? null;
}
function shuffleIds(ids) {
	const a = [...ids];
	for (let i = a.length - 1; i > 0; i--) {
		const j = crypto.randomInt(i + 1);
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}
function seatInTeam(room, p) {
	if (room.teamCount && !p.spectator && p.team == null) p.team = smallestTeam(teamMap(room), room.teamCount);
}

const MAX_LOCAL_SEATS = 12;
/** Local seats controlled by this identity's device(s). */
const seatsOf = (room, ownerId) => room.players.filter((p) => p.ownerId === ownerId);
/** May this identity act as `seatId`? (itself, or a local seat on its device) */
const controls = (room, ownerId, seatId) => seatId === ownerId || room.players.some((p) => p.id === seatId && p.ownerId === ownerId);

function entryFor(room) {
	return CATALOG_BY_ID[room.gameId];
}

function engineFor(room) {
	const entry = entryFor(room);
	return ENGINES[entry.engine];
}

const isAdultRating = (r) => r === 'adult' || r === 'intimate';

// ---------------------------------------------------------------------------
// Engine context: the only API engines use to touch the outside world.
// ---------------------------------------------------------------------------
function makeCtx(room, hostAs = null) {
	const entry = entryFor(room);
	const host = room.players.find((p) => p.id === room.hostId);
	return {
		code: room.code,
		gameId: room.gameId,
		config: entry.config || {},
		options: room.options,
		// When a seat on the host's own device acts, it carries the host's rights for that action.
		hostId: hostAs ?? room.hostId,
		players: room.players.filter((p) => !p.spectator).map(publicPlayer),
		now: () => Date.now(),
		rand: () => Math.random(),
		randInt: (n) => crypto.randomInt(n),
		shuffle(arr) {
			const a = [...arr];
			for (let i = a.length - 1; i > 0; i--) {
				const j = crypto.randomInt(i + 1);
				[a[i], a[j]] = [a[j], a[i]];
			}
			return a;
		},
		pick(arr) {
			return arr[crypto.randomInt(arr.length)];
		},
		/** Questions/cards for a new game: unseen first, then least recently seen (see freshness.js). */
		fresh(pool, items, markN = 0) {
			return freshOrder(pool, items, markN, this.shuffle);
		},
		/** Remember a card as shown, so the next game serves something else. */
		seen(pool, items) {
			markSeen(pool, items);
		},
		/** Dispatch `action` as a system action after `ms`. Returns a timer id. */
		schedule(ms, action) {
			// Remembered so the timer can be re-armed if the server restarts (roomstore.js).
			if (!room.timers.size) room.pending = new Map();
			const id = setTimeout(() => {
				room.timers.delete(id);
				room.pending?.delete(id);
				dispatch(room, { ...action, playerId: 'system' });
			}, ms);
			room.timers.add(id);
			room.pending.set(id, { at: Date.now() + ms, action });
			return id;
		},
		clearTimers() {
			for (const t of room.timers) clearTimeout(t);
			room.timers.clear();
		},
		/** Run a promise and dispatch {type, result} or {type, error} when it settles. */
		async(promise, type, extra = {}) {
			const wait = { type, extra, state: room.state };
			(room.waiting ??= new Set()).add(wait);
			Promise.resolve(promise)
				.finally(() => room.waiting.delete(wait))
				.then((result) => dispatch(room, { type, result, ...extra, playerId: 'system' }))
				.catch((err) => {
					console.warn(`[room ${room.code}] async ${type} failed:`, err?.message || err);
					dispatch(room, { type, error: aiErrorMessage(err), ...extra, playerId: 'system' });
				});
		},
		ai: {
			enabled: aiEnabled(),
			text: (opts) => aiStream({ ...opts, userId: host?.userId ?? null }),
			json: (opts) => aiJSON({ ...opts, userId: host?.userId ?? null })
		},
		custom: (id) => {
			const c = getCustom(Number(id));
			return c && (c.shared || c.owner_id === host?.userId) ? c : null;
		},
		customList: (kind) => listCustom(kind, host?.userId),
		/**
		 * Record final standings: [{playerId, score}] (higher is better).
		 * Games nobody can win (talking, matching…) pass `recap`, a one-line summary: no podium, and
		 * nothing goes on the leaderboard. The same happens when a game ends with everyone on 0.
		 */
		finish(scores, { recap = null } = {}) {
			const noContest = !!recap || (scores.length > 1 && scores.every((s) => !Number(s.score)));
			room.recap = noContest ? { text: recap ?? 'Nobody scored, so no winner this time' } : null;
			const sorted = [...scores].sort((a, b) => b.score - a.score);
			let rank = 0;
			let last = null;
			room.results = sorted.map((s, i) => {
				if (s.score !== last) rank = i + 1;
				last = s.score;
				const p = room.players.find((pl) => pl.id === s.playerId);
				return { playerId: s.playerId, name: p?.name ?? '?', avatar: p?.avatar, score: s.score, rank: noContest ? 0 : rank, userId: p?.userId, team: p?.team ?? null };
			});
			const nTeams = teamsOn(room);
			room.teamResults = nTeams && !noContest ? teamStandings(room.results, teamMap(room), nTeams) : null;
			// Game Night scoreboard: one entry per game. Games that report after every round (and again
			// when the host ends them) replace their earlier entry, so only the latest result counts.
			room.night ??= newNight();
			if (room.state && room.nightCounted === room.state) undoLast(room.night);
			room.nightCounted = noContest ? null : room.state;
			if (noContest) return;
			addGame(room.night, room.gameId, room.results);
			try {
				recordResults(room.gameId, room.code, room.results);
			} catch (e) {
				console.warn('recordResults failed', e);
			}
		},
		broadcast: () => broadcast(room)
	};
}

function dispatch(room, action, hostAs = null) {
	if (room.status !== 'playing' || !room.state) return;
	const engine = engineFor(room);
	try {
		engine.action(room.state, action, makeCtx(room, hostAs));
	} catch (err) {
		// System actions run from timers: never let them crash the process.
		if (action.playerId === 'system') console.error(`[room ${room.code}] system action error`, err);
		else throw err;
	} finally {
		room.lastActive = Date.now();
		broadcast(room);
	}
}

// ---------------------------------------------------------------------------
let io = null;

function payloadFor(room, viewerId, ctx) {
	const engine = engineFor(room);
	let view = null;
	if (room.status === 'playing' && room.state) {
		try {
			view = engine.view(room.state, viewerId, ctx);
		} catch (err) {
			console.error(`[room ${room.code}] view error`, err);
			view = { error: 'View failed' };
		}
	}
	return {
		code: room.code,
		gameId: room.gameId,
		status: room.status,
		listed: !!room.listed,
		hostId: room.hostId,
		me: viewerId,
		players: room.players.map(publicPlayer),
		options: room.options,
		rating: entryFor(room).rating,
		results: room.results,
		recap: room.results ? room.recap ?? null : null,
		teamCount: teamsOn(room),
		teamResults: room.results ? room.teamResults ?? null : null,
		playlist: room.playlist,
		night: nightView(room.night, room.players),
		now: Date.now(),
		view
	};
}

function broadcast(room) {
	if (!io) return;
	const ctx = makeCtx(room);
	for (const p of room.players) {
		if (!p.connected) continue;
		const data = payloadFor(room, p.id, ctx);
		for (const sid of p.sockets) io.to(sid).emit('room:update', data);
	}
	if (room.watchers.size) {
		const data = payloadFor(room, null, ctx);
		for (const sid of room.watchers) io.to(sid).emit('room:update', data);
	}
}

function defaultOptions(entry) {
	const o = {};
	for (const opt of entry.options || []) o[opt.key] = opt.default;
	return o;
}

function sanitizeOptions(entry, input) {
	const out = defaultOptions(entry);
	if (!input || typeof input !== 'object') return out;
	for (const opt of entry.options || []) {
		const v = input[opt.key];
		if (v === undefined) continue;
		if (opt.type === 'select' && opt.choices.some((c) => c.value === v)) out[opt.key] = v;
		else if (opt.type === 'number' && Number.isFinite(Number(v)))
			out[opt.key] = Math.max(opt.min ?? -Infinity, Math.min(opt.max ?? Infinity, Number(v)));
		else if (opt.type === 'toggle') out[opt.key] = !!v;
		else if (opt.type === 'text' && typeof v === 'string') out[opt.key] = v.slice(0, opt.maxLength ?? 4000);
		else if (opt.type === 'custom' && (typeof v === 'string' || typeof v === 'number')) out[opt.key] = v === '' ? '' : String(v);
	}
	return out;
}

function addPlayer(room, ident, { asSpectator = false } = {}) {
	let p = room.players.find((pl) => pl.id === ident.id);
	if (!p) {
		p = {
			id: ident.id,
			userId: ident.userId,
			name: uniqueName(room, ident.name, ident.id),
			avatar: ident.avatar,
			color: ident.color,
			isGuest: ident.isGuest,
			ageOk: !ident.isGuest && !!ident.user?.adult_ok,
			connected: true,
			spectator: asSpectator,
			sockets: new Set(),
			leftAt: 0
		};
		room.players.push(p);
		seatInTeam(room, p);
		if (room.status === 'playing' && !asSpectator) {
			const engine = engineFor(room);
			if (engine.join) engine.join(room.state, publicPlayer(p), makeCtx(room));
			else p.spectator = true; // engine doesn't support late join: watch until next round
		}
	}
	return p;
}

function removePlayer(room, playerId) {
	const idx = room.players.findIndex((p) => p.id === playerId);
	if (idx < 0) return;
	const [p] = room.players.splice(idx, 1);
	if (room.status === 'playing' && room.state && !p.spectator) {
		const engine = engineFor(room);
		try {
			engine.leave?.(room.state, playerId, makeCtx(room));
		} catch (e) {
			console.warn('leave failed', e);
		}
	}
	// Players sharing this person's device leave with them.
	for (const seat of seatsOf(room, playerId)) removePlayer(room, seat.id);
	if (!rooms.has(room.code)) return;
	if (room.hostId === playerId) pickNewHost(room);
	if (room.players.length === 0) destroyRoom(room);
}

function pickNewHost(room) {
	room.listed = false;
	// Local (shared-device) seats can't host: they have no device of their own.
	const candidates = room.players.filter((p) => p.connected && !p.ownerId);
	const next = candidates.find((p) => !p.isGuest) || candidates[0] || room.players.find((p) => !p.ownerId) || room.players[0];
	room.hostId = next?.id ?? null;
}

/**
 * The host's device went away. Give it HOST_GRACE_MS to come back; only then does someone who is
 * still here take over, and the crown goes back when the original host returns.
 */
function holdHost(room) {
	if (room.hostTimer) return;
	room.hostTimer = setTimeout(() => {
		room.hostTimer = null;
		if (rooms.get(room.code) !== room) return;
		const host = room.players.find((p) => p.id === room.hostId);
		if (host?.connected || !room.players.some((p) => p.connected && !p.ownerId)) return;
		const was = room.hostWas ?? room.hostId;
		pickNewHost(room);
		room.hostWas = was;
		broadcast(room);
	}, HOST_GRACE_MS);
	room.hostTimer.unref?.();
}
/** Someone's device is here: give a returning host the crown back, or start the clock on a missing one. */
function settleHost(room, player) {
	if (room.hostWas === player.id) {
		room.listed = false;
		room.hostId = player.id;
		room.hostWas = null;
		return;
	}
	const host = room.players.find((p) => p.id === room.hostId);
	// (leftAt 0 = a room opened from an AI app that its host hasn't entered yet: it waits for them.)
	if (host && !host.connected && host.leftAt) holdHost(room);
}

/** Save live rooms so a restart doesn't end the game. PIN-locked games are never written to disk. */
export function saveRooms() {
	try {
		return writeRooms(ROOMS_FILE, [...rooms.values()].filter((r) => entryFor(r)?.rating !== 'intimate'));
	} catch (e) {
		console.warn('saving rooms failed', e?.message || e);
		return 0;
	}
}
function restoreRooms() {
	let n = 0;
	for (const saved of readRooms(ROOMS_FILE)) {
		const entry = CATALOG_BY_ID[saved.gameId];
		if (!entry || !ENGINES[entry.engine] || rooms.has(saved.code) || Date.now() - saved.lastActive > ROOM_IDLE_MS) continue;
		const { room, timers, waiting } = unpackRoom(saved);
		rooms.set(room.code, room);
		n++;
		if (room.status !== 'playing' || !room.state) continue;
		// Give phones a few seconds to reconnect before the game's clock moves on.
		const ctx = makeCtx(room);
		for (const t of timers) ctx.schedule(Math.max(5000, t.at - Date.now()), t.action);
		for (const w of waiting) ctx.schedule(5000, { type: w.type, error: 'The server restarted', ...w.extra });
	}
	if (n) console.log(`♻️ ${n} room${n === 1 ? '' : 's'} restored`);
}

function destroyRoom(room) {
	clearTimeout(room.hostTimer);
	for (const t of room.timers) clearTimeout(t);
	rooms.delete(room.code);

}

function startGame(room) {
	const entry = entryFor(room);
	const engine = engineFor(room);
	const active = room.players.filter((p) => !p.spectator);
	const [min, max] = entry.players;
	if (active.length < min) throw new Error(`Need at least ${min} player${min > 1 ? 's' : ''}`);
	if (active.length > max) throw new Error(`Max ${max} players — move some to spectators`);
	if (isAdultRating(entry.rating)) {
		const notOk = active.filter((p) => !p.ageOk);
		if (notOk.length) throw new Error(`Waiting on 18+ confirmation from: ${notOk.map((p) => p.name).join(', ')}`);
	}
	for (const t of room.timers) clearTimeout(t);
	room.timers.clear();
	room.results = null;
	room.teamResults = null;
	room.recap = null;
	if (teamsOn(room)) {
		const sizes = new Set();
		for (const p of active) seatInTeam(room, p);
		for (const p of active) sizes.add(p.team);
		if (sizes.size < 2) throw new Error('Teams need players on at least two teams');
	}
	room.listed = false;
	room.status = 'playing';
	room.state = engine.setup(makeCtx(room));
	try {
		recordPlay(room.gameId, active.find((p) => p.id === room.hostId)?.userId, active.length);
	} catch {}
}

// ---------------------------------------------------------------------------
export function attachRealtime(httpServer) {
	if (globalThis.__gjlIo) return globalThis.__gjlIo;
	// Extra questions (added by AI apps / the server's AI) + automatic top-ups.
	startQuestionBank();
	restoreRooms();
	io = new Server(httpServer, {
		path: BASE + '/socket.io',
		maxHttpBufferSize: 2e6, // drawings
		cors: { origin: false },
		allowRequest(req, done) {
			const origin = req.headers.origin;
			done(null, !origin || origin === (process.env.ORIGIN || 'http://' + req.headers.host));
		}
	});
	globalThis.__gjlIo = io;

	io.on('connection', (socket) => {
		const address = socket.handshake.headers['x-real-ip'] || socket.handshake.address;
		const ident = identify(socket);
		socket.data.ident = ident;
		socket.data.room = null;
		socket.emit('hello', { id: ident.id, isGuest: ident.isGuest, name: ident.name, avatar: ident.avatar });

		const reply = (ack, data) => typeof ack === 'function' && ack(data);
		const fail = (ack, message) => reply(ack, { ok: false, error: message });

		const currentRoom = () => (socket.data.room ? rooms.get(socket.data.room) : null);
		const requireHost = (room) => {
			if (!room || room.hostId !== ident.id) throw new Error('Only the host can do that');
		};

		const guard = (fn) => (payload, ack) => {
			if (!rateLimit(`sock:${socket.id}`, 40, 1000)) return fail(ack, 'Slow down!');
			try {
				const out = fn(payload ?? {}, ack);
				if (out !== undefined) reply(ack, { ok: true, ...out });
			} catch (err) {
				fail(ack, err?.message || 'Error');
			}
		};

		// A TV watching the room is a screen, not a player: it can't act or host, even if its
		// browser is signed in as someone in the game.
		const play = (fn) =>
			guard((payload, ack) => {
				if (currentRoom()?.watchers.has(socket.id)) throw new Error('This screen is only watching');
				return fn(payload, ack);
			});

		const bindSocket = (room, player) => {
			if (socket.data.room && socket.data.room !== room.code) leaveCurrent();
			socket.data.room = room.code;
			socket.join(`room:${room.code}`);
			if (player) {
				// This device also carries any players sharing it (pass-and-play seats).
				for (const p of [player, ...seatsOf(room, player.id)]) {
					p.sockets.add(socket.id);
					p.connected = true;
					p.leftAt = 0;
				}
				settleHost(room, player);
			}
		};

		const leaveCurrent = () => {
			const room = currentRoom();
			if (!room) return;
			// A TV leaving is just a screen going away: it never affects the player it's signed in as.
			if (room.watchers.delete(socket.id)) {
				socket.leave(`room:${room.code}`);
				socket.data.room = null;
				broadcast(room);
				return;
			}
			const p = room.players.find((pl) => pl.id === ident.id);
			for (const q of p ? [p, ...seatsOf(room, p.id)] : []) {
				q.sockets.delete(socket.id);
				if (q.sockets.size === 0) {
					q.connected = false;
					q.leftAt = Date.now();
				}
			}
			socket.leave(`room:${room.code}`);
			socket.data.room = null;
			if (room.hostId === ident.id && p && !p.connected) holdHost(room);
			broadcast(room);
		};

		socket.on(
			'room:create',
			guard(({ gameId, options }) => {
				if (ident.isGuest) throw new Error('Sign in to host a game');
				const entry = CATALOG_BY_ID[gameId];
				if (!entry || entry.kind !== 'room') throw new Error('Unknown game');
				if (!canAccess(entry.rating, ident.user, ident.session)) throw new Error('This game is locked for your profile');
				const code = newCode();
				const room = {
					code,
					gameId,
					hostId: ident.id,
					status: 'lobby',
					players: [],
					watchers: new Set(),
					options: sanitizeOptions(entry, options),
					state: null,
					timers: new Set(),
					results: null,
					teamCount: 0,
					teamResults: null,
					playlist: [],
					createdAt: Date.now(),
					lastActive: Date.now()
				};
				rooms.set(code, room);
				const p = addPlayer(room, ident);
				bindSocket(room, p);
				broadcast(room);
				return { code };
			})
		);

		socket.on(
			'room:join',
			guard(({ code, name, avatar, ageOk }) => {
				if (!rateLimit('enter:' + address, 120, 60000)) throw new Error('Too many attempts. Try again in a minute.');
				const room = rooms.get(String(code || '').toUpperCase());
				if (!room) throw new Error('Room not found — check the code');
				const entry = entryFor(room);
				if (!ident.isGuest && !canAccess(entry.rating === 'intimate' ? 'adult' : entry.rating, ident.user, null))
					throw new Error('This room’s game is locked for your profile');
				let p = room.players.find((pl) => pl.id === ident.id);
				if (!p) {
					const active = room.players.filter((pl) => !pl.spectator).length;
					if (active >= entry.players[1] && room.status === 'lobby') throw new Error('Room is full');
					if (ident.isGuest) {
						const n = cleanName(name);
						if (!n) throw new Error('Enter a name');
						ident.name = n;
						if (typeof avatar === 'string' && avatar.length <= 8) ident.avatar = avatar;
					}
					p = addPlayer(room, ident);
				}
				if (ageOk && (p.isGuest || ident.user?.adult_ok)) p.ageOk = true;
				bindSocket(room, p);
				broadcast(room);
				return { code: room.code };
			})
		);

		socket.on(
			'room:watch',
			guard(({ code }) => {
				if (!rateLimit('enter:' + address, 120, 60000)) throw new Error('Too many attempts. Try again in a minute.');
				const room = rooms.get(String(code || '').toUpperCase());
				if (!room) throw new Error('Room not found');
				bindSocket(room, null);
				room.watchers.add(socket.id);
				broadcast(room);
				return { code: room.code };
			})
		);

		// Stop watching (TV going back to its idle screen). Never removes a player.
		socket.on(
			'room:unwatch',
			guard(() => {
				const room = currentRoom();
				if (room?.watchers.has(socket.id)) leaveCurrent();
				return {};
			})
		);

		socket.on(
			'room:confirmAge',
			play(() => {
				const room = currentRoom();
				const p = room?.players.find((pl) => pl.id === ident.id);
				if (!p) throw new Error('Not in a room');
				if (!p.isGuest && !ident.user?.adult_ok) throw new Error('Enable 18+ content in your profile first');
				p.ageOk = true;
				broadcast(room);
				return {};
			})
		);

		socket.on(
			'room:rename',
			play(({ name, avatar }) => {
				const room = currentRoom();
				const p = room?.players.find((pl) => pl.id === ident.id);
				if (!p) throw new Error('Not in a room');
				const n = cleanName(name);
				if (n) p.name = uniqueName(room, n, p.id);
				if (typeof avatar === 'string' && avatar.length <= 8) p.avatar = avatar;
				broadcast(room);
				return {};
			})
		);

		socket.on(
			'room:action',
			play(({ as, ...action }) => {
				const room = currentRoom();
				if (!room) throw new Error('Not in a room');
				// `as`: act for a player sharing this device (pass-and-play). Defaults to yourself.
				const seatId = typeof as === 'string' && as ? as : ident.id;
				if (!controls(room, ident.id, seatId)) throw new Error("That player isn't on this device");
				const p = room.players.find((pl) => pl.id === seatId);
				if (!p || p.spectator) throw new Error(seatId === ident.id ? 'You are watching this round' : `${p?.name ?? 'That player'} is watching this round`);
				if (typeof action.type !== 'string') throw new Error('Bad action');
				// A seat on the host's device keeps the host's controls (next, skip, end…).
				const hostAs = seatId !== ident.id && room.hostId === ident.id ? seatId : null;
				dispatch(room, { ...action, playerId: seatId }, hostAs);
				return {};
			})
		);

		// Group play: pick your own team in the lobby (or one for a player sharing your device).
		socket.on(
			'room:team',
			play(({ team, as }) => {
				const room = currentRoom();
				if (!room) throw new Error('Not in a room');
				if (room.status === 'playing') throw new Error('Switch teams in the lobby');
				const seatId = typeof as === 'string' && as ? as : ident.id;
				if (!controls(room, ident.id, seatId)) throw new Error("That player isn't on this device");
				const t = Number(team);
				if (!room.teamCount || !(t >= 0 && t < room.teamCount)) throw new Error('No such team');
				const p = room.players.find((pl) => pl.id === seatId);
				if (!p) throw new Error('Not in a room');
				p.team = t;
				broadcast(room);
				return {};
			})
		);

		// Pass-and-play: add someone who'll play on this device.
		socket.on(
			'room:addLocal',
			play(({ name, avatar, ageOk }) => {
				const room = currentRoom();
				const owner = room?.players.find((pl) => pl.id === ident.id);
				if (!owner) throw new Error('Join the room first');
				const entry = entryFor(room);
				const mine = seatsOf(room, owner.id);
				if (mine.length >= MAX_LOCAL_SEATS) throw new Error(`Up to ${MAX_LOCAL_SEATS} players per device`);
				const active = room.players.filter((pl) => !pl.spectator).length;
				if (active >= entry.players[1]) throw new Error('Room is full');
				const n = cleanName(name);
				if (!n) throw new Error('Enter a name');
				let k = mine.length + 1;
				while (room.players.some((pl) => pl.id === `${owner.id}~${k}`)) k++;
				const id = `${owner.id}~${k}`;
				const p = addPlayer(room, {
					id,
					userId: null,
					name: n,
					avatar: typeof avatar === 'string' && avatar.length <= 8 ? avatar : AVATARS[crypto.randomInt(AVATARS.length)],
					color: COLORS[crypto.randomInt(COLORS.length)],
					isGuest: true,
					user: null
				});
				p.ownerId = owner.id;
				// Same rule as joining: guests vouch for themselves; signed-in owners need 18+ enabled.
				p.ageOk = !!ageOk && (owner.isGuest || !!ident.user?.adult_ok);
				for (const sid of owner.sockets) p.sockets.add(sid);
				p.connected = owner.connected;
				broadcast(room);
				return { playerId: id };
			})
		);

		socket.on(
			'room:removeLocal',
			play(({ playerId }) => {
				const room = currentRoom();
				const p = room?.players.find((pl) => pl.id === playerId);
				if (!p?.ownerId) throw new Error('No such player');
				if (p.ownerId !== ident.id && room.hostId !== ident.id) throw new Error('Only their device or the host can remove them');
				removePlayer(room, p.id);
				if (rooms.has(room.code)) broadcast(room);
				return {};
			})
		);

		socket.on(
			'room:host',
			play(({ type, ...data }) => {
				const room = currentRoom();
				requireHost(room);
				switch (type) {
					case 'listing':
						if (ident.isGuest) throw new Error('Sign in to list a game');
						if (room.status !== 'lobby' || !['family', 'teen'].includes(entryFor(room).rating))
							throw new Error('Only family and teen lobbies can be listed');
						room.listed = data.value === true;
						break;
					case 'start':
					case 'restart':
						startGame(room);
						break;
					case 'lobby':
						for (const t of room.timers) clearTimeout(t);
						room.timers.clear();
						room.status = 'lobby';
						room.state = null;
						for (const p of room.players) if (p.spectator && p.connected) p.spectator = false;
						break;
					case 'options': {
						room.options = sanitizeOptions(entryFor(room), { ...room.options, ...data.options });
						break;
					}
					case 'setGame': {
						const entry = CATALOG_BY_ID[data.gameId];
						if (!entry || entry.kind !== 'room') throw new Error('Unknown game');
						if (!canAccess(entry.rating, ident.user, ident.session)) throw new Error('That game is locked for your profile (unlock with your PIN for intimate games)');
						for (const t of room.timers) clearTimeout(t);
						room.timers.clear();
						room.listed = false;
						room.gameId = data.gameId;
						room.options = sanitizeOptions(entry, data.options);
						room.status = 'lobby';
						room.state = null;
						room.results = null;
						room.teamResults = null;
						room.recap = null;
						break;
					}
					case 'playlist':
						if (!Array.isArray(data.playlist)) throw new Error('Bad playlist');
						room.playlist = data.playlist.filter((id) => CATALOG_BY_ID[id]?.kind === 'room').slice(0, 20);
						break;
					case 'kick':
						if (data.playerId === room.hostId) throw new Error('Cannot kick yourself');
						{
							const p = room.players.find((pl) => pl.id === data.playerId);
							// A shared-device seat's sockets belong to its owner, who stays in the room.
							if (p && !p.ownerId) for (const sid of p.sockets) io.to(sid).emit('room:kicked');
						}
						removePlayer(room, data.playerId);
						break;
					case 'spectator': {
						const p = room.players.find((pl) => pl.id === data.playerId);
						if (!p) throw new Error('No such player');
						if (room.status === 'playing') throw new Error('Change seats in the lobby');
						p.spectator = !!data.value;
						break;
					}
					case 'teams': {
						// Group play: 0 = solo, or 2–4 teams (auto-balanced, shuffled).
						if (room.status === 'playing') throw new Error('Set up teams in the lobby');
						const n = Number(data.count);
						if (!TEAM_COUNTS.includes(n)) throw new Error('Pick 2, 3 or 4 teams');
						if (n && !supportsTeams(entryFor(room))) throw new Error("This game doesn't have a team mode");
						setTeamCount(room, n);
						break;
					}
					case 'setTeam': {
						if (room.status === 'playing') throw new Error('Change teams in the lobby');
						const p = room.players.find((pl) => pl.id === data.playerId);
						const t = Number(data.team);
						if (!p || !room.teamCount || !(t >= 0 && t < room.teamCount)) throw new Error('No such team');
						p.team = t;
						break;
					}
					case 'resetNight':
						room.night = null;
						break;
					case 'transfer': {
						const p = room.players.find((pl) => pl.id === data.playerId);
						if (!p || p.isGuest) throw new Error('Host must be a signed-in player');
						room.listed = false;
						room.hostId = p.id;
						room.hostWas = null;
						break;
					}
					default:
						throw new Error('Unknown host command');
				}
				if (rooms.has(room.code)) broadcast(room);
				return {};
			})
		);

		socket.on(
			'room:leave',
			guard(() => {
				const room = currentRoom();
				if (!room) return {};
				if (room.hostWas === ident.id && !room.watchers.has(socket.id)) room.hostWas = null; // left on purpose
				leaveCurrent();
				if (rooms.has(room.code)) removePlayer(room, ident.id);
				if (rooms.has(room.code)) broadcast(room);
				return {};
			})
		);

		socket.on('disconnect', () => leaveCurrent());
	});

	// Housekeeping: drop idle rooms and long-gone lobby players.
	const sweep = setInterval(() => {
		const t = Date.now();
		for (const room of [...rooms.values()]) {
			const anyone = room.players.some((p) => p.connected) || room.watchers.size > 0;
			if (!anyone && t - room.lastActive > ROOM_IDLE_MS) {
				destroyRoom(room);
				continue;
			}
			if (room.status === 'lobby') {
				const gone = room.players.filter((p) => !p.connected && p.leftAt && t - p.leftAt > LOBBY_DROP_MS);
				for (const p of gone) removePlayer(room, p.id);
				if (gone.length && rooms.has(room.code)) broadcast(room);
			}
		}
		saveRooms();
	}, 30_000);
	sweep.unref?.();

	console.log('🔌 realtime rooms attached');
	return io;
}

