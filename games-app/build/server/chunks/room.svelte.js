import { G as _classPrivateMethodInitSpec, xt as _defineProperty } from "./server2.js";
import { t as BASE } from "./base.js";
import { io } from "socket.io-client";
import { r as markPending } from "./fx.js";
import { i as _classPrivateFieldInitSpec, n as _classPrivateFieldSet2, r as _assertClassBrand, t as _classPrivateFieldGet2 } from "./classPrivateFieldGet2.js";
// src/lib/client/room.svelte.js
var GUEST_KEY = "gjl_guest";
var WATCH = "__watch";
function newId() {
	if (typeof crypto.randomUUID === "function") try {
		return crypto.randomUUID().replace(/-/g, "");
	} catch {}
	return Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}
function guestProfile() {
	if (typeof localStorage === "undefined") return {};
	let g = {};
	try {
		g = JSON.parse(localStorage.getItem(GUEST_KEY) || "{}") || {};
	} catch {}
	if (!g.guestId) {
		g.guestId = newId();
		try {
			localStorage.setItem(GUEST_KEY, JSON.stringify(g));
		} catch {}
	}
	return g;
}
function saveGuest(patch) {
	const g = {
		...guestProfile(),
		...patch
	};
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
function restoreGuest(server) {
	if (typeof localStorage === "undefined") return {};
	let local = {};
	try {
		local = JSON.parse(localStorage.getItem(GUEST_KEY) || "{}") || {};
	} catch {}
	if (local.name || !(server === null || server === void 0 ? void 0 : server.name)) return guestProfile();
	return saveGuest({
		name: server.name,
		avatar: server.avatar || "🦊",
		...server.guestId ? { guestId: server.guestId } : {}
	});
}
var _code = /* @__PURE__ */ new WeakMap();
var _mode = /* @__PURE__ */ new WeakMap();
var _joinArgs = /* @__PURE__ */ new WeakMap();
var _RoomClient_brand = /* @__PURE__ */ new WeakSet();
var RoomClient = class {
	constructor() {
		_classPrivateMethodInitSpec(this, _RoomClient_brand);
		_defineProperty(
			this,
			/**
			* Latest room payload per seat on this device. Normally just one (you); with pass-and-play
			* the server sends one payload per player sharing the device, each with its own private view.
			*/
			"bySeat",
			{}
		);
		_defineProperty(
			this,
			/** Which seat on this device is holding it right now (null = the device owner). */
			"active",
			null
		);
		_defineProperty(this, "connected", false);
		_defineProperty(this, "error", "");
		_defineProperty(this, "kicked", false);
		_defineProperty(this, "identity", null);
		_defineProperty(
			this,
			/** serverTime - clientTime, for countdowns */
			"offset",
			0
		);
		_defineProperty(
			this,
			/**
			* True on a TV / big screen. A TV belongs to nobody: even if its browser is signed in as one of
			* the players (or the host), it shows only the shared view, with no "you", no host controls.
			*/
			"watching",
			false
		);
		_defineProperty(this, "socket", null);
		_classPrivateFieldInitSpec(this, _code, null);
		_classPrivateFieldInitSpec(this, _mode, "join");
		_classPrivateFieldInitSpec(this, _joinArgs, {});
	}
	ensure() {
		if (this.socket) return this.socket;
		const g = guestProfile();
		this.socket = io({
			path: BASE + "/socket.io",
			auth: {
				guestId: g.guestId,
				guestName: g.name,
				guestAvatar: g.avatar
			},
			transports: ["websocket", "polling"],
			tryAllTransports: true
		});
		this.socket.on("connect", () => {
			this.connected = true;
			if (_classPrivateFieldGet2(_code, this)) _assertClassBrand(_RoomClient_brand, this, _rejoin).call(this);
		});
		this.socket.on("disconnect", () => this.connected = false);
		this.socket.on("hello", (id) => this.identity = id);
		this.socket.on("room:update", (d) => {
			var _d$me;
			if (_classPrivateFieldGet2(_code, this) && d.code !== _classPrivateFieldGet2(_code, this)) return;
			if (d.now) this.offset = d.now - Date.now();
			const key = (_d$me = d.me) !== null && _d$me !== void 0 ? _d$me : WATCH;
			const ids = new Set(d.players.map((p) => p.id));
			for (const k of Object.keys(this.bySeat)) if (k !== WATCH && (!ids.has(k) || this.bySeat[k].code !== d.code)) delete this.bySeat[k];
			this.bySeat[key] = d;
			if (this.active && !ids.has(this.active)) this.active = null;
		});
		this.socket.on("room:kicked", () => {
			this.kicked = true;
			this.data = null;
			_classPrivateFieldSet2(_code, this, null);
		});
		return this.socket;
	}
	/** The payload for whoever is holding this device right now. */
	get data() {
		var _s$WATCH, _this$identity, _ref, _all$find;
		const s = this.bySeat;
		if (this.watching) return (_s$WATCH = s[WATCH]) !== null && _s$WATCH !== void 0 ? _s$WATCH : null;
		if (this.active && s[this.active]) return s[this.active];
		const own = (_this$identity = this.identity) === null || _this$identity === void 0 ? void 0 : _this$identity.id;
		if (own && s[own]) return s[own];
		if (s[WATCH]) return s[WATCH];
		const all = Object.values(s);
		return (_ref = (_all$find = all.find((d) => {
			var _d$players$find;
			return !((_d$players$find = d.players.find((p) => p.id === d.me)) === null || _d$players$find === void 0 ? void 0 : _d$players$find.ownerId);
		})) !== null && _all$find !== void 0 ? _all$find : all[0]) !== null && _ref !== void 0 ? _ref : null;
	}
	set data(v) {
		if (v === null) {
			this.bySeat = {};
			this.active = null;
		}
	}
	/** This device's own player id. */
	get ownId() {
		var _this$identity$id, _this$identity2;
		if (this.watching) return null;
		return (_this$identity$id = (_this$identity2 = this.identity) === null || _this$identity2 === void 0 ? void 0 : _this$identity2.id) !== null && _this$identity$id !== void 0 ? _this$identity$id : null;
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
		return this.emit("room:addLocal", {
			name,
			avatar,
			ageOk
		});
	}
	/** Group play: join a team (for whoever holds this device). */
	joinTeam(team) {
		const as = this.active && this.active !== this.ownId ? this.active : void 0;
		return this.emit("room:team", {
			team,
			...as ? { as } : {}
		});
	}
	async removeLocal(playerId) {
		if (this.active === playerId) this.active = null;
		return this.emit("room:removeLocal", { playerId });
	}
	/** Reconnect identity (after login/logout or guest rename). */
	reset() {
		var _this$socket;
		(_this$socket = this.socket) === null || _this$socket === void 0 || _this$socket.disconnect();
		this.socket = null;
		this.data = null;
		_classPrivateFieldSet2(_code, this, null);
		this.watching = false;
	}
	emit(event, payload = {}) {
		this.ensure();
		const done = markPending();
		return new Promise((resolve) => {
			this.socket.timeout(8e3).emit(event, payload, (err, res) => {
				done();
				if (err) return resolve({
					ok: false,
					error: "Connection timeout"
				});
				if (!(res === null || res === void 0 ? void 0 : res.ok)) this.error = (res === null || res === void 0 ? void 0 : res.error) || "Error";
				resolve(res || { ok: false });
			});
		});
	}
	async create(gameId, options) {
		const res = await this.emit("room:create", {
			gameId,
			options
		});
		if (res.ok) {
			_classPrivateFieldSet2(_code, this, res.code);
			_classPrivateFieldSet2(_mode, this, "join");
			this.watching = false;
		}
		return res;
	}
	async join(code, args = {}) {
		_classPrivateFieldSet2(_code, this, String(code).toUpperCase());
		_classPrivateFieldSet2(_mode, this, "join");
		this.watching = false;
		_classPrivateFieldSet2(_joinArgs, this, args);
		this.kicked = false;
		const res = await this.emit("room:join", {
			code: _classPrivateFieldGet2(_code, this),
			...args
		});
		if (!res.ok) _classPrivateFieldSet2(_code, this, null);
		return res;
	}
	async watch(code) {
		_classPrivateFieldSet2(_code, this, String(code).toUpperCase());
		_classPrivateFieldSet2(_mode, this, "watch");
		this.watching = true;
		this.active = null;
		const res = await this.emit("room:watch", { code: _classPrivateFieldGet2(_code, this) });
		if (!res.ok) _classPrivateFieldSet2(_code, this, null);
		return res;
	}
	/** Back to nothing on screen (TV idle). */
	async unwatch() {
		if (_classPrivateFieldGet2(_mode, this) === "watch" && _classPrivateFieldGet2(_code, this)) await this.emit("room:unwatch");
		_classPrivateFieldSet2(_code, this, null);
		this.data = null;
	}
	/** Send a game action. Returns the ack so callers can show errors. */
	act(type, payload = {}) {
		const as = this.active && this.active !== this.ownId ? this.active : void 0;
		return this.emit("room:action", {
			type,
			...payload,
			...as ? { as } : {}
		});
	}
	host(type, payload = {}) {
		return this.emit("room:host", {
			type,
			...payload
		});
	}
	async leave() {
		await this.emit("room:leave");
		_classPrivateFieldSet2(_code, this, null);
		this.data = null;
	}
	serverNow() {
		return Date.now() + this.offset;
	}
	get me() {
		var _this$data$me, _this$data;
		return (_this$data$me = (_this$data = this.data) === null || _this$data === void 0 ? void 0 : _this$data.me) !== null && _this$data$me !== void 0 ? _this$data$me : null;
	}
	get isHost() {
		if (this.watching) return false;
		return !!this.data && (this.data.hostId === this.data.me || !!this.ownId && this.data.hostId === this.ownId);
	}
	get view() {
		var _this$data$view, _this$data2;
		return (_this$data$view = (_this$data2 = this.data) === null || _this$data2 === void 0 ? void 0 : _this$data2.view) !== null && _this$data$view !== void 0 ? _this$data$view : null;
	}
	player(id) {
		var _this$data3;
		return (_this$data3 = this.data) === null || _this$data3 === void 0 ? void 0 : _this$data3.players.find((p) => p.id === id);
	}
	nameOf(id) {
		var _this$player$name, _this$player;
		return (_this$player$name = (_this$player = this.player(id)) === null || _this$player === void 0 ? void 0 : _this$player.name) !== null && _this$player$name !== void 0 ? _this$player$name : "???";
	}
};
function _rejoin() {
	if (_classPrivateFieldGet2(_mode, this) === "watch") this.socket.emit("room:watch", { code: _classPrivateFieldGet2(_code, this) }, () => {});
	else this.socket.emit("room:join", {
		code: _classPrivateFieldGet2(_code, this),
		..._classPrivateFieldGet2(_joinArgs, this)
	}, () => {});
}
var room = new RoomClient();
export { saveGuest as i, restoreGuest as n, room as r, guestProfile as t };

//# sourceMappingURL=room.svelte.js.map