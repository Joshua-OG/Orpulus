// Is this room still open? Used by the home page's "Back to your game" link.
// Only says whether it exists, which game and how many are in it: no names or game state.
import { json } from '#lib/server/http.js';
import { roomSummary } from '#lib/server/realtime.js';
import { rateLimit } from '#lib/server/auth.js';

export function GET({ params, getClientAddress }) {
	if (!rateLimit(`room-peek:${getClientAddress()}`, 60, 60_000)) return json({ open: false }, { status: 429 });
	const code = String(params.code || '').toUpperCase();
	const r = /^[A-Z]{4}$/.test(code) ? roomSummary(code) : null;
	if (!r) return json({ open: false }, { headers: { 'cache-control': 'no-store' } });
	return json({ open: true, gameId: r.game.id, status: r.status, players: r.players.filter((p) => !p.watching).length }, { headers: { 'cache-control': 'no-store' } });
}
