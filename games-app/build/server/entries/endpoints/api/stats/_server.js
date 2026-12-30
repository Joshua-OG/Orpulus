import { r as json } from "../../../../chunks/exports.js";
import "../../../../chunks/http.js";
import { D as q, n as canAccess, p as rateLimit } from "../../../../chunks/auth.js";
import { n as CATALOG_BY_ID } from "../../../../chunks/catalog.js";
// src/lib/server/achievements.js
var DEFS = [
	{
		id: "first-game",
		emoji: "🎮",
		name: "Player One",
		desc: "Play your first game",
		test: (s) => s.plays >= 1
	},
	{
		id: "ten-games",
		emoji: "🔟",
		name: "Regular",
		desc: "Play 10 games",
		test: (s) => s.plays >= 10
	},
	{
		id: "fifty-games",
		emoji: "🏅",
		name: "Game Night Legend",
		desc: "Play 50 games",
		test: (s) => s.plays >= 50
	},
	{
		id: "first-win",
		emoji: "🥇",
		name: "Winner Winner",
		desc: "Win a multiplayer game",
		test: (s) => s.wins >= 1
	},
	{
		id: "ten-wins",
		emoji: "👑",
		name: "Champion",
		desc: "Win 10 games",
		test: (s) => s.wins >= 10
	},
	{
		id: "explorer",
		emoji: "🧭",
		name: "Explorer",
		desc: "Try 10 different games",
		test: (s) => s.distinct >= 10
	},
	{
		id: "collector",
		emoji: "📚",
		name: "Completionist",
		desc: "Try 40 different games",
		test: (s) => s.distinct >= 40
	},
	{
		id: "all-rounder",
		emoji: "🌈",
		name: "All-Rounder",
		desc: "Play a game in 5 categories",
		test: (s) => s.categories >= 5
	},
	{
		id: "host",
		emoji: "🎤",
		name: "Party Host",
		desc: "Host a game with 6+ players",
		test: (s) => s.bigRooms >= 1
	},
	{
		id: "creator",
		emoji: "🛠️",
		name: "Creator",
		desc: "Make a deck, quiz or story",
		test: (s) => s.created >= 1
	}
];
function achievementsFor(uid) {
	const games = q.all("SELECT DISTINCT game_id FROM plays WHERE user_id = ?", uid).map((r) => r.game_id);
	const stats = {
		plays: q.get("SELECT COUNT(*) AS n FROM plays WHERE user_id = ?", uid).n,
		wins: q.get("SELECT COUNT(*) AS n FROM results WHERE user_id = ? AND rank = 1", uid).n,
		distinct: games.length,
		categories: new Set(games.map((g) => {
			var _CATALOG_BY_ID$g;
			return (_CATALOG_BY_ID$g = CATALOG_BY_ID[g]) === null || _CATALOG_BY_ID$g === void 0 ? void 0 : _CATALOG_BY_ID$g.category;
		}).filter(Boolean)).size,
		bigRooms: q.get("SELECT COUNT(*) AS n FROM plays WHERE user_id = ? AND players >= 6", uid).n,
		created: q.get("SELECT COUNT(*) AS n FROM custom_content WHERE owner_id = ?", uid).n
	};
	return DEFS.map(({ test, ...d }) => ({
		...d,
		unlocked: test(stats)
	}));
}
// src/routes/api/stats/+server.js
function GET({ url, locals }) {
	const gameId = url.searchParams.get("game");
	const may = (id) => !!CATALOG_BY_ID[id] && canAccess(CATALOG_BY_ID[id].rating, locals.user, locals.session);
	if (gameId && !may(gameId)) return json({
		leaderboard: [],
		popular: [],
		me: null
	});
	const leaderboard = gameId ? q.all(`SELECT name, MAX(score) AS best, COUNT(*) AS games, SUM(CASE WHEN rank = 1 THEN 1 ELSE 0 END) AS wins
				 FROM results WHERE game_id = ? GROUP BY COALESCE(user_id, name) ORDER BY wins DESC, best DESC LIMIT 20`, gameId) : q.all(`SELECT u.display_name AS name, u.avatar, COUNT(r.id) AS games, SUM(CASE WHEN r.rank = 1 THEN 1 ELSE 0 END) AS wins
				 FROM results r JOIN users u ON u.id = r.user_id GROUP BY r.user_id ORDER BY wins DESC, games DESC LIMIT 20`);
	const popular = q.all("SELECT game_id, COUNT(*) AS n FROM plays GROUP BY game_id ORDER BY n DESC").filter((r) => may(r.game_id)).slice(0, 12);
	let me = null;
	if (locals.user) {
		const uid = locals.user.id;
		me = {
			plays: q.get("SELECT COUNT(*) AS n FROM plays WHERE user_id = ?", uid).n,
			wins: q.get("SELECT COUNT(*) AS n FROM results WHERE user_id = ? AND rank = 1", uid).n,
			recent: q.all("SELECT game_id, MAX(created_at) AS at FROM plays WHERE user_id = ? GROUP BY game_id ORDER BY at DESC", uid).filter((r) => may(r.game_id)).slice(0, 8),
			achievements: achievementsFor(uid)
		};
	}
	return json({
		leaderboard,
		popular,
		me
	});
}
async function POST({ request, locals, getClientAddress }) {
	var _locals$user$id, _locals$user;
	if (!rateLimit(`stats:${getClientAddress()}`, 60, 6e4)) return json({ ok: false }, { status: 429 });
	const b = await request.json().catch(() => ({}));
	if (!CATALOG_BY_ID[b.gameId]) return json({ ok: false });
	q.run("INSERT INTO plays(game_id, user_id, players, created_at) VALUES(?, ?, 1, ?)", b.gameId, (_locals$user$id = (_locals$user = locals.user) === null || _locals$user === void 0 ? void 0 : _locals$user.id) !== null && _locals$user$id !== void 0 ? _locals$user$id : null, Date.now());
	if (locals.user && Number.isFinite(Number(b.score))) q.run("INSERT INTO results(game_id, user_id, name, score, rank, created_at) VALUES(?, ?, ?, ?, ?, ?)", b.gameId, locals.user.id, locals.user.display_name, Math.round(Number(b.score)), b.win ? 1 : 0, Date.now());
	return json({ ok: true });
}
export { GET, POST };

//# sourceMappingURL=_server.js.map