// Leaderboards, personal stats, achievements.
import { json } from '#lib/server/http.js';
import { q } from '#lib/server/db.js';
import { CATALOG_BY_ID } from '#lib/games/catalog.js';
import { achievementsFor } from '#lib/server/achievements.js';
import { canAccess, rateLimit } from '#lib/server/auth.js';

export function GET({ url, locals }) {
	const gameId = url.searchParams.get('game');
	// Only mention games this viewer may open right now (18+ and PIN-locked ones stay private).
	const may = (id) => !!CATALOG_BY_ID[id] && canAccess(CATALOG_BY_ID[id].rating, locals.user, locals.session);
	if (gameId && !may(gameId)) return json({ leaderboard: [], popular: [], me: null });
	const leaderboard = gameId
		? q.all(
				`SELECT name, MAX(score) AS best, COUNT(*) AS games, SUM(CASE WHEN rank = 1 THEN 1 ELSE 0 END) AS wins
				 FROM results WHERE game_id = ? GROUP BY COALESCE(user_id, name) ORDER BY wins DESC, best DESC LIMIT 20`,
				gameId
			)
		: q.all(
				`SELECT u.display_name AS name, u.avatar, COUNT(r.id) AS games, SUM(CASE WHEN r.rank = 1 THEN 1 ELSE 0 END) AS wins
				 FROM results r JOIN users u ON u.id = r.user_id GROUP BY r.user_id ORDER BY wins DESC, games DESC LIMIT 20`
			);
	const popular = q
		.all('SELECT game_id, COUNT(*) AS n FROM plays GROUP BY game_id ORDER BY n DESC')
		.filter((r) => may(r.game_id))
		.slice(0, 12);
	let me = null;
	if (locals.user) {
		const uid = locals.user.id;
		me = {
			plays: q.get('SELECT COUNT(*) AS n FROM plays WHERE user_id = ?', uid).n,
			wins: q.get('SELECT COUNT(*) AS n FROM results WHERE user_id = ? AND rank = 1', uid).n,
			recent: q.all('SELECT game_id, MAX(created_at) AS at FROM plays WHERE user_id = ? GROUP BY game_id ORDER BY at DESC', uid).filter((r) => may(r.game_id)).slice(0, 8),
			achievements: achievementsFor(uid)
		};
	}
	return json({ leaderboard, popular, me });
}

// Local games report plays/scores here.
export async function POST({ request, locals, getClientAddress }) {
	if (!rateLimit(`stats:${getClientAddress()}`, 60, 60_000)) return json({ ok: false }, { status: 429 });
	const b = await request.json().catch(() => ({}));
	const entry = CATALOG_BY_ID[b.gameId];
	if (!entry) return json({ ok: false });
	q.run('INSERT INTO plays(game_id, user_id, players, created_at) VALUES(?, ?, 1, ?)', b.gameId, locals.user?.id ?? null, Date.now());
	if (locals.user && Number.isFinite(Number(b.score)))
		q.run('INSERT INTO results(game_id, user_id, name, score, rank, created_at) VALUES(?, ?, ?, ?, ?, ?)', b.gameId, locals.user.id, locals.user.display_name, Math.round(Number(b.score)), b.win ? 1 : 0, Date.now());
	return json({ ok: true });
}
