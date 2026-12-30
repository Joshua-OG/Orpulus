// Game Night scoreboard: a running total across every game finished in one room.
// Points per game: 🥇 3, 🥈 2, 🥉 1, and nothing for last place (so in a 2-player game the
// loser gets 0, and in a 3-player game 3rd gets 0). Ties share the higher place.

export const NIGHT_POINTS = [3, 2, 1];

export const newNight = () => ({ games: [], tally: {} });

/**
 * Add one finished game. `results` are the room's final standings ([{playerId, name, avatar, rank}]).
 * Solo games (fewer than 2 players) don't count.
 */
export function addGame(night, gameId, results) {
	if (!Array.isArray(results) || results.length < 2) return night;
	const lastRank = Math.max(...results.map((r) => r.rank));
	const pts = {};
	for (const r of results) {
		const t = (night.tally[r.playerId] ??= { name: r.name, avatar: r.avatar, points: 0, wins: 0, played: 0 });
		t.name = r.name;
		t.avatar = r.avatar;
		t.played++;
		// Last place (unless everyone tied for first) scores nothing.
		pts[r.playerId] = r.rank === lastRank && lastRank > 1 ? 0 : NIGHT_POINTS[r.rank - 1] ?? 0;
		t.points += pts[r.playerId];
		if (r.rank === 1) t.wins++;
	}
	night.games.push({ gameId, at: Date.now(), winners: results.filter((r) => r.rank === 1).map((r) => r.playerId), pts });
	return night;
}

/**
 * Take back the most recent game. Some games (tic-tac-toe, four in a row…) report a result after
 * every round and again when the host ends them: only the latest result of a game should count.
 */
export function undoLast(night) {
	const g = night?.games.pop();
	if (!g) return;
	for (const [id, p] of Object.entries(g.pts)) {
		const t = night.tally[id];
		if (!t) continue;
		t.points -= p;
		t.played--;
		if (g.winners.includes(id)) t.wins--;
		if (t.played <= 0) delete night.tally[id];
	}
}

/** What clients see: standings (best first, players who left marked here:false) and recent games. */
export function nightView(night, players = []) {
	if (!night?.games.length) return null;
	const here = new Set(players.map((p) => p.id));
	const standings = Object.entries(night.tally)
		.map(([id, t]) => ({ id, ...t, here: here.has(id) }))
		.sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name));
	let rank = 0;
	standings.forEach((s, i) => {
		const prev = standings[i - 1];
		if (!prev || prev.points !== s.points || prev.wins !== s.wins) rank = i + 1;
		s.rank = rank;
	});
	return { games: night.games.length, history: night.games.slice(-12).map((g) => ({ gameId: g.gameId, winners: g.winners })), standings };
}
