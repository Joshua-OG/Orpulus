import { BASE } from '#lib/base.js';
// Client-side room connection. One socket per tab; reactive state via runes.
import { io } from 'socket.io-client';
import { markPending } from './fx.js';

const GUEST_KEY = 'gjl_guest';
const WATCH = '__watch';

// Use getRandomValues on devices without randomUUID.
function newId() {
	if (typeof crypto.randomUUID === 'function') {
		try {
			return crypto.randomUUID().replace(/-/g, '');
		} catch {}
	}
	return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function guestProfile() {
	if (typeof localStorage === 'undefined') return {};
	let g = {};
	try {
		g = JSON.parse(localStorage.getItem(GUEST_KEY) || '{}') || {};
	} catch {}
	if (!g.guestId) {
		g.guestId = newId();
		try {
			localStorage.setItem(GUEST_KEY, JSON.stringify(g));
		} catch {}
	}
	return g;
}
export function saveGuest(patch) {
	const g = { ...guestProfile(), ...patch };
	try {
		localStorage.setItem(GUEST_KEY, JSON.stringify(g));
	} catch {}
	return g;
}
/**
 * Browsers (Safari especially) can wipe page storage after a week away. The server keeps a
 * long-lived cookie copy and hands it to the page; put it back before we connect, so the guest
 * comes back with the same name, avatar and player id. Returns the profile.
 */
export function restoreGuest(server) {
	if (typeof localStorage === 'undefined') return {};
	let local = {};
	try {
		local = JSON.parse(localStorage.getItem(GUEST_KEY) || '{}') || {};
	} catch {}
	if (local.name || !server?.name) return guestProfile();
	return saveGuest({ name: server.name, avatar: server.avatar || '🦊', ...(server.guestId ? { guestId: server.guestId } : {}) });
}

class RoomClient {
	/**
	 * Latest room payload per seat on this device. Normally just one (you); with pass-and-play
	 * the server sends one payload per player sharing the device, each with its own private view.
	 */
	bySeat = $state({});
	/** Which seat on this device is holding it right now (null = the device owner). */
	active = $state(null);
	connected = $state(false);
	error = $state('');
	kicked = $state(false);
	identity = $state(null);
	/** serverTime - clientTime, for countdowns */
	offset = $state(0);
	/**
	 * True on a TV / big screen. A TV belongs to nobody: even if its browser is signed in as one of
	 * the players (or the host), it shows only the shared view, with no "you", no host controls.
	 */
	watching = $state(false);
	socket = null;
	#code = null;
	#mode = 'join';
	#joinArgs = {};

	ensure() {
		if (this.socket) return this.socket;
		const g = guestProfile();
		this.socket = io({ path: BASE + '/socket.io', auth: { guestId: g.guestId, guestName: g.name, guestAvatar: g.avatar }, transports: ['websocket', 'polling'], tryAllTransports: true });
		this.socket.on('connect', () => {
			this.connected = true;
			// Re-join after reconnects so we pick up where we left off.
			if (this.#code) this.#rejoin();
		});
		this.socket.on('disconnect', () => (this.connected = false));
		this.socket.on('hello', (id) => (this.identity = id));
		this.socket.on('room:update', (d) => {
			if (this.#code && d.code !== this.#code) return;
			if (d.now) this.offset = d.now - Date.now();
			const key = d.me ?? WATCH;
			// Drop seats that are no longer in the room (removed, or a different room).
			const ids = new Set(d.players.map((p) => p.id));
			for (const k of Object.keys(this.bySeat)) if (k !== WATCH && (!ids.has(k) || this.bySeat[k].code !== d.code)) delete this.bySeat[k];
			this.bySeat[key] = d;
			if (this.active && !ids.has(this.active)) this.active = null;
		});
		this.socket.on('room:kicked', () => {
			this.kicked = true;
			this.data = null;
			this.#code = null;
		});
		return this.socket;
	}

	/** The payload for whoever is holding this device right now. */
	get data() {
		const s = this.bySeat;
		if (this.watching) return s[WATCH] ?? null;
		if (this.active && s[this.active]) return s[this.active];
		const own = this.identity?.id;
		if (own && s[own]) return s[own];
		if (s[WATCH]) return s[WATCH];
		// Before `hello` arrives: the payload whose viewer has no owner (the device's own player)
		const all = Object.values(s);
		return all.find((d) => !d.players.find((p) => p.id === d.me)?.ownerId) ?? all[0] ?? null;
	}
	set data(v) {
		if (v === null) {
			this.bySeat = {};
			this.active = null;
		}
	}
	/** This device's own player id. */
	get ownId() {
		if (this.watching) return null;
		return this.identity?.id ?? null;
	}
	/** Every player on this device: you first, then anyone sharing it. */
	get seats() {
		const d = this.data;
		const own = this.ownId;
		if (!d || !own || !d.players.some((p) => p.id === own)) return [];
		return [own, ...d.players.filter((p) => p.ownerId === own).map((p) => p.id)];
	}
	/** Hand the device to another seat on it. */
	setActive(id) {
		this.active = id && id !== this.ownId ? id : null;
	}
	async addLocal(name, avatar, ageOk = false) {
		return this.emit('room:addLocal', { name, avatar, ageOk });
	}
	/** Group play: join a team (for whoever holds this device). */
	joinTeam(team) {
		const as = this.active && this.active !== this.ownId ? this.active : undefined;
		return this.emit('room:team', { team, ...(as ? { as } : {}) });
	}
	async removeLocal(playerId) {
		if (this.active === playerId) this.active = null;
		return this.emit('room:removeLocal', { playerId });
	}

	/** Reconnect identity (after login/logout or guest rename). */
	reset() {
		this.socket?.disconnect();
		this.socket = null;
		this.data = null;
		this.#code = null;
		this.watching = false;
	}

	emit(event, payload = {}) {
		this.ensure();
		const done = markPending();
		return new Promise((resolve) => {
			this.socket.timeout(8000).emit(event, payload, (err, res) => {
				done();
				if (err) return resolve({ ok: false, error: 'Connection timeout' });
				if (!res?.ok) this.error = res?.error || 'Error';
				resolve(res || { ok: false });
			});
		});
	}

	async create(gameId, options) {
		const res = await this.emit('room:create', { gameId, options });
		if (res.ok) {
			this.#code = res.code;
			this.#mode = 'join';
			this.watching = false;
		}
		return res;
	}

	async join(code, args = {}) {
		this.#code = String(code).toUpperCase();
		this.#mode = 'join';
		this.watching = false;
		this.#joinArgs = args;
		this.kicked = false;
		const res = await this.emit('room:join', { code: this.#code, ...args });
		if (!res.ok) this.#code = null;
		return res;
	}

	async watch(code) {
		this.#code = String(code).toUpperCase();
		this.#mode = 'watch';
		this.watching = true;
		this.active = null;
		const res = await this.emit('room:watch', { code: this.#code });
		if (!res.ok) this.#code = null;
		return res;
	}

	/** Back to nothing on screen (TV idle). */
	async unwatch() {
		if (this.#mode === 'watch' && this.#code) await this.emit('room:unwatch');
		this.#code = null;
		this.data = null;
	}

	#rejoin() {
		if (this.#mode === 'watch') this.socket.emit('room:watch', { code: this.#code }, () => {});
		else this.socket.emit('room:join', { code: this.#code, ...this.#joinArgs }, () => {});
	}

	/** Send a game action. Returns the ack so callers can show errors. */
	act(type, payload = {}) {
		// Pass-and-play: act as whoever is holding the device.
		const as = this.active && this.active !== this.ownId ? this.active : undefined;
		return this.emit('room:action', { type, ...payload, ...(as ? { as } : {}) });
	}
	host(type, payload = {}) {
		return this.emit('room:host', { type, ...payload });
	}
	async leave() {
		await this.emit('room:leave');
		this.#code = null;
		this.data = null;
	}

	serverNow() {
		return Date.now() + this.offset;
	}
	get me() {
		return this.data?.me ?? null;
	}
	get isHost() {
		// Host controls belong to the host's device, whichever seat is holding it. Never on a TV.
		if (this.watching) return false;
		return !!this.data && (this.data.hostId === this.data.me || (!!this.ownId && this.data.hostId === this.ownId));
	}
	get view() {
		return this.data?.view ?? null;
	}
	player(id) {
		return this.data?.players.find((p) => p.id === id);
	}
	nameOf(id) {
		return this.player(id)?.name ?? '???';
	}
}

export const room = new RoomClient();
