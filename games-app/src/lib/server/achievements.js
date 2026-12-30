// Achievements computed from play history.
import { q } from './db.js';
import { CATALOG_BY_ID } from '../games/catalog.js';

const DEFS = [
	{ id: 'first-game', emoji: '🎮', name: 'Player One', desc: 'Play your first game', test: (s) => s.plays >= 1 },
	{ id: 'ten-games', emoji: '🔟', name: 'Regular', desc: 'Play 10 games', test: (s) => s.plays >= 10 },
	{ id: 'fifty-games', emoji: '🏅', name: 'Game Night Legend', desc: 'Play 50 games', test: (s) => s.plays >= 50 },
	{ id: 'first-win', emoji: '🥇', name: 'Winner Winner', desc: 'Win a multiplayer game', test: (s) => s.wins >= 1 },
	{ id: 'ten-wins', emoji: '👑', name: 'Champion', desc: 'Win 10 games', test: (s) => s.wins >= 10 },
	{ id: 'explorer', emoji: '🧭', name: 'Explorer', desc: 'Try 10 different games', test: (s) => s.distinct >= 10 },
	{ id: 'collector', emoji: '📚', name: 'Completionist', desc: 'Try 40 different games', test: (s) => s.distinct >= 40 },
	{ id: 'all-rounder', emoji: '🌈', name: 'All-Rounder', desc: 'Play a game in 5 categories', test: (s) => s.categories >= 5 },
	{ id: 'host', emoji: '🎤', name: 'Party Host', desc: 'Host a game with 6+ players', test: (s) => s.bigRooms >= 1 },
	{ id: 'creator', emoji: '🛠️', name: 'Creator', desc: 'Make a deck, quiz or story', test: (s) => s.created >= 1 }
];

export function achievementsFor(uid) {
	const games = q.all('SELECT DISTINCT game_id FROM plays WHERE user_id = ?', uid).map((r) => r.game_id);
	const stats = {
		plays: q.get('SELECT COUNT(*) AS n FROM plays WHERE user_id = ?', uid).n,
		wins: q.get('SELECT COUNT(*) AS n FROM results WHERE user_id = ? AND rank = 1', uid).n,
		distinct: games.length,
		categories: new Set(games.map((g) => CATALOG_BY_ID[g]?.category).filter(Boolean)).size,
		bigRooms: q.get('SELECT COUNT(*) AS n FROM plays WHERE user_id = ? AND players >= 6', uid).n,
		created: q.get('SELECT COUNT(*) AS n FROM custom_content WHERE owner_id = ?', uid).n
	};
	return DEFS.map(({ test, ...d }) => ({ ...d, unlocked: test(stats) }));
}
