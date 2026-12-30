import crypto from "node:crypto";
import { D as q, S as getSetting, k as setSetting, o as currentInvite } from "./auth.js";
import { n as CATALOG_BY_ID, r as CATEGORIES, t as CATALOG } from "./catalog.js";
import { i as supportsTeams } from "./teams.js";
import { a as roomSummary, n as listRoomSummaries, t as createRoomForUser } from "./realtime.js";
import { a as poolStatus, i as poolGuide, r as generate, t as addItems } from "./questionbank.js";
// src/lib/server/mcp.js
var sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
var PROTOCOL = "2025-06-18";
function newAppKey(userId) {
	const key = `gjl_${crypto.randomBytes(24).toString("base64url")}`;
	setSetting("mcp_key", JSON.stringify({
		hash: sha(key),
		userId,
		created: Date.now()
	}));
	return key;
}
function revokeAppKey() {
	setSetting("mcp_key", "");
}
function appKeyInfo() {
	try {
		var _k$lastUsed;
		const k = JSON.parse(getSetting("mcp_key", "") || "null");
		return k ? {
			created: k.created,
			userId: k.userId,
			lastUsed: (_k$lastUsed = k.lastUsed) !== null && _k$lastUsed !== void 0 ? _k$lastUsed : null
		} : null;
	} catch {
		return null;
	}
}
/** The users-table row the key acts as, or null. */
function userForKey(authHeader) {
	const m = /^Bearer\s+(\S+)$/i.exec(authHeader || "");
	if (!m) return null;
	let k;
	try {
		k = JSON.parse(getSetting("mcp_key", "") || "null");
	} catch {
		return null;
	}
	if (!(k === null || k === void 0 ? void 0 : k.hash)) return null;
	const a = Buffer.from(sha(m[1]));
	if (!crypto.timingSafeEqual(a, Buffer.from(k.hash))) return null;
	const user = q.get("SELECT * FROM users WHERE id = ?", k.userId);
	if (!user || user.role !== "admin") return null;
	if (!k.lastUsed || Date.now() - k.lastUsed > 6e4) setSetting("mcp_key", JSON.stringify({
		...k,
		lastUsed: Date.now()
	}));
	return user;
}
var gameBrief = (g) => ({
	id: g.id,
	name: g.name,
	emoji: g.emoji,
	category: g.category,
	rating: g.age ? `${g.age}+` : g.rating,
	players: `${g.players[0]}–${g.players[1]}`,
	minutes: g.minutes,
	multiplayer: g.kind === "room",
	teamPlay: supportsTeams(g),
	tagline: g.tagline
});
function visibleTo(user, g) {
	if (g.kind === "tool") return false;
	if (g.rating === "intimate") return false;
	if (g.rating === "adult" && !user.adult_ok) return false;
	return true;
}
var TOOLS = [
	{
		name: "list_games",
		title: "List games",
		description: "Search the orpulus.com/games library. Filter by player count, category, text or team play. Returns ids to use with other tools.",
		inputSchema: {
			type: "object",
			properties: {
				players: {
					type: "integer",
					minimum: 1,
					maximum: 40,
					description: "How many people will play"
				},
				category: {
					type: "string",
					enum: CATEGORIES.filter((c) => c.id !== "creator" && c.id !== "intimate").map((c) => c.id)
				},
				search: {
					type: "string",
					description: "Words to match in the name or description"
				},
				teamPlay: {
					type: "boolean",
					description: "Only games that support playing in teams"
				},
				multiplayerOnly: {
					type: "boolean",
					description: "Only phone-controller room games (default true)"
				},
				limit: {
					type: "integer",
					minimum: 1,
					maximum: 60,
					description: "Default 25"
				}
			}
		},
		annotations: { readOnlyHint: true },
		run(user, a) {
			const s = (a.search || "").toLowerCase();
			const list = CATALOG.filter((g) => visibleTo(user, g)).filter((g) => a.multiplayerOnly === false || g.kind === "room").filter((g) => !a.players || a.players >= g.players[0] && a.players <= g.players[1]).filter((g) => !a.category || g.category === a.category).filter((g) => !a.teamPlay || supportsTeams(g)).filter((g) => !s || `${g.name} ${g.tagline} ${g.id}`.toLowerCase().includes(s));
			return {
				total: list.length,
				games: list.slice(0, a.limit || 25).map(gameBrief)
			};
		}
	},
	{
		name: "game_details",
		title: "Game details",
		description: "How to play a game, plus the lobby settings it accepts (for create_room options).",
		inputSchema: {
			type: "object",
			properties: { gameId: { type: "string" } },
			required: ["gameId"]
		},
		annotations: { readOnlyHint: true },
		run(user, a) {
			const g = CATALOG_BY_ID[a.gameId];
			if (!g || !visibleTo(user, g)) throw new Error(`No game called "${a.gameId}". Use list_games to find ids.`);
			return {
				...gameBrief(g),
				howToPlay: g.howTo,
				settings: (g.options || []).filter((o) => o.type !== "custom").map((o) => {
					var _o$choices;
					return {
						key: o.key,
						label: o.label,
						type: o.type,
						default: o.default,
						min: o.min,
						max: o.max,
						choices: (_o$choices = o.choices) === null || _o$choices === void 0 ? void 0 : _o$choices.map((c) => c.value)
					};
				})
			};
		}
	},
	{
		name: "create_room",
		title: "Open a game room",
		description: "Open a multiplayer room hosted by the admin. Returns the room code, the link for the host to open (they take over as host), the join link/QR for players and the TV link.",
		inputSchema: {
			type: "object",
			properties: {
				gameId: { type: "string" },
				options: {
					type: "object",
					description: "Lobby settings by key (see game_details). Optional."
				},
				teams: {
					type: "integer",
					enum: [
						0,
						2,
						3,
						4
					],
					description: "Play in teams (only for games with teamPlay)"
				}
			},
			required: ["gameId"]
		},
		run(user, a, origin) {
			const g = CATALOG_BY_ID[a.gameId];
			if (!g || !visibleTo(user, g)) throw new Error(`No game called "${a.gameId}". Use list_games to find ids.`);
			if (a.teams && !supportsTeams(g)) throw new Error(`${g.name} doesn't have a team mode`);
			const code = createRoomForUser(user, g.id, a.options || {}, a.teams || 0);
			return {
				code,
				game: g.name,
				hostLink: `${origin}/r/${code}`,
				joinLink: `${origin}/r/${code}`,
				tvLink: `${origin}/r/${code}/tv`,
				howToJoin: `Players open ${origin}/join and enter ${code}, or scan the QR on the TV. The admin opens the host link (signed in) to start the game.`
			};
		}
	},
	{
		name: "room_status",
		title: "Room status",
		description: "Who's in a room, whether it's in the lobby, playing or finished, teams, and the final scores.",
		inputSchema: {
			type: "object",
			properties: { code: {
				type: "string",
				description: "4-letter room code"
			} },
			required: ["code"]
		},
		annotations: { readOnlyHint: true },
		run(user, a) {
			const r = roomSummary(a.code);
			if (!r) throw new Error(`No live room ${String(a.code).toUpperCase()}. Rooms close after a few idle hours.`);
			return r;
		}
	},
	{
		name: "list_rooms",
		title: "Live rooms",
		description: "Every room open on the server right now.",
		inputSchema: {
			type: "object",
			properties: {}
		},
		annotations: { readOnlyHint: true },
		run() {
			const rooms = listRoomSummaries();
			return {
				count: rooms.length,
				rooms
			};
		}
	},
	{
		name: "get_invite_code",
		title: "Account invite code",
		description: "The current sign-up invite code and link (it changes every few hours) so new people can make an account. Guests can join rooms without one.",
		inputSchema: {
			type: "object",
			properties: {}
		},
		annotations: { readOnlyHint: true },
		run(user, a, origin) {
			const inv = currentInvite();
			return {
				code: inv.code,
				link: `${origin}/register?code=${inv.code}`,
				rotatesEveryHours: inv.hours,
				validUntil: inv.expiresAt ? new Date(inv.expiresAt).toISOString() : "no expiry (fixed code)"
			};
		}
	},
	{
		name: "leaderboard",
		title: "Leaderboard",
		description: "Recent winners and most-played games on the server.",
		inputSchema: {
			type: "object",
			properties: { days: {
				type: "integer",
				minimum: 1,
				maximum: 365,
				description: "Default 30"
			} }
		},
		annotations: { readOnlyHint: true },
		run(user, a) {
			const since = Date.now() - (a.days || 30) * 864e5;
			let top = [];
			let wins = [];
			try {
				top = q.all("SELECT game_id AS game, COUNT(*) AS plays FROM plays WHERE created_at >= ? GROUP BY game_id ORDER BY plays DESC LIMIT 10", since);
			} catch {}
			try {
				wins = q.all("SELECT u.display_name AS player, COUNT(*) AS wins FROM results r JOIN users u ON u.id = r.user_id WHERE r.rank = 1 AND r.created_at >= ? GROUP BY r.user_id ORDER BY wins DESC LIMIT 10", since);
			} catch {}
			return {
				days: a.days || 30,
				mostPlayed: top.map((t) => {
					var _CATALOG_BY_ID$t$game, _CATALOG_BY_ID$t$game2;
					return {
						...t,
						name: (_CATALOG_BY_ID$t$game = (_CATALOG_BY_ID$t$game2 = CATALOG_BY_ID[t.game]) === null || _CATALOG_BY_ID$t$game2 === void 0 ? void 0 : _CATALOG_BY_ID$t$game2.name) !== null && _CATALOG_BY_ID$t$game !== void 0 ? _CATALOG_BY_ID$t$game : t.game
					};
				}),
				mostWins: wins
			};
		}
	},
	{
		name: "question_pools",
		title: "Question pools",
		description: "The question/card pools behind the trivia, party and drinking games: how big each is and how many questions this group has NOT seen yet (\"unseen\"). Pass a pool id to get its exact item format, writing rules and examples before adding to it with add_questions.",
		inputSchema: {
			type: "object",
			properties: { pool: {
				type: "string",
				description: "A pool id, e.g. \"trivia:science\" or \"deck:never-ever\""
			} }
		},
		annotations: { readOnlyHint: true },
		run(user, a) {
			if (a.pool) {
				var _poolStatus$pools$;
				if (((_poolStatus$pools$ = poolStatus(a.pool).pools[0]) === null || _poolStatus$pools$ === void 0 ? void 0 : _poolStatus$pools$.adult) && !user.adult_ok) throw new Error("This pool is for adult games; enable 18+ content on your profile first.");
				return poolGuide(a.pool);
			}
			const s = poolStatus();
			return {
				serverAi: s.ai ? "on (tops up low pools every few hours)" : "off: write questions yourself and send them with add_questions",
				tip: "Pools with low \"unseen\" counts need fresh questions most.",
				pools: s.pools.filter((p) => !p.adult || user.adult_ok).map(({ id, label, total, added, unseen }) => ({
					id,
					label,
					total,
					added,
					unseen
				}))
			};
		}
	},
	{
		name: "add_questions",
		title: "Add questions",
		description: "Add new questions/cards to a pool (up to 100 at a time). Call question_pools with the pool id first to see the item format and rules. Items are checked, duplicates are skipped, and new games use them straight away.",
		inputSchema: {
			type: "object",
			properties: {
				pool: {
					type: "string",
					description: "Pool id from question_pools"
				},
				items: {
					type: "array",
					items: { type: "object" },
					description: "Items in the pool's format (see question_pools with this pool id)"
				}
			},
			required: ["pool", "items"]
		},
		run(user, a) {
			var _poolStatus$pools$2;
			if (((_poolStatus$pools$2 = poolStatus(a.pool).pools[0]) === null || _poolStatus$pools$2 === void 0 ? void 0 : _poolStatus$pools$2.adult) && !user.adult_ok) throw new Error("This pool is for adult games; enable 18+ content on your profile first.");
			return addItems(a.pool, a.items, "app");
		}
	},
	{
		name: "generate_questions",
		title: "Have the server write questions",
		description: "Ask the game server's own AI to write new questions for a pool. Only works when the server has an AI key; otherwise write them yourself and use add_questions.",
		inputSchema: {
			type: "object",
			properties: {
				pool: { type: "string" },
				count: {
					type: "integer",
					minimum: 5,
					maximum: 40
				}
			},
			required: ["pool"]
		},
		run(user, a) {
			var _poolStatus$pools$3;
			if (((_poolStatus$pools$3 = poolStatus(a.pool).pools[0]) === null || _poolStatus$pools$3 === void 0 ? void 0 : _poolStatus$pools$3.adult) && !user.adult_ok) throw new Error("This pool is for adult games; enable 18+ content on your profile first.");
			return generate(a.pool, a.count || 20, "ai");
		}
	}
];
var ok = (id, result) => ({
	jsonrpc: "2.0",
	id,
	result
});
var fail = (id, code, message) => ({
	jsonrpc: "2.0",
	id,
	error: {
		code,
		message
	}
});
/** Handle one JSON-RPC message; returns a response object, or null for notifications. */
function handleRpc(msg, user, origin) {
	var _msg$id;
	const id = (_msg$id = msg === null || msg === void 0 ? void 0 : msg.id) !== null && _msg$id !== void 0 ? _msg$id : null;
	if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return fail(id, -32600, "Invalid request");
	if (msg.id === void 0) return null;
	switch (msg.method) {
		case "initialize":
			var _msg$params;
			return ok(id, {
				protocolVersion: typeof ((_msg$params = msg.params) === null || _msg$params === void 0 ? void 0 : _msg$params.protocolVersion) === "string" ? msg.params.protocolVersion : PROTOCOL,
				capabilities: { tools: { listChanged: false } },
				serverInfo: {
					name: "games-josh-lab",
					title: "orpulus.com/games",
					version: "1.0.0"
				},
				instructions: "Game-night helper for the home game server orpulus.com/games. Use list_games to suggest games for a group (by player count, mood or team play), create_room to open one and share the links, and room_status to check who has joined or who won. The TV link shows the game on a big screen; players use their phones or pass one around. To keep games fresh, use question_pools to find pools running low on unseen questions, read that pool's format, write new high-quality questions and add them with add_questions."
			});
		case "ping": return ok(id, {});
		case "tools/list": return ok(id, { tools: TOOLS.map(({ run, ...t }) => t) });
		case "tools/call": {
			var _msg$params3;
			const tool = TOOLS.find((t) => {
				var _msg$params2;
				return t.name === ((_msg$params2 = msg.params) === null || _msg$params2 === void 0 ? void 0 : _msg$params2.name);
			});
			if (!tool) return fail(id, -32602, `Unknown tool ${(_msg$params3 = msg.params) === null || _msg$params3 === void 0 ? void 0 : _msg$params3.name}`);
			const done = (data) => ok(id, {
				content: [{
					type: "text",
					text: JSON.stringify(data, null, 2)
				}],
				structuredContent: data,
				isError: false
			});
			const failed = (e) => ok(id, {
				content: [{
					type: "text",
					text: (e === null || e === void 0 ? void 0 : e.message) || "Something went wrong"
				}],
				isError: true
			});
			try {
				var _msg$params4;
				const data = tool.run(user, ((_msg$params4 = msg.params) === null || _msg$params4 === void 0 ? void 0 : _msg$params4.arguments) || {}, origin);
				return typeof (data === null || data === void 0 ? void 0 : data.then) === "function" ? data.then(done, failed) : done(data);
			} catch (e) {
				return failed(e);
			}
		}
		default: return fail(id, -32601, `Method not found: ${msg.method}`);
	}
}
export { userForKey as a, revokeAppKey as i, handleRpc as n, newAppKey as r, appKeyInfo as t };

//# sourceMappingURL=mcp.js.map