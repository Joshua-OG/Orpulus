import { r as json } from "../../../../../chunks/exports.js";
import "../../../../../chunks/http.js";
import { a as roomSummary } from "../../../../../chunks/realtime.js";
import { p as rateLimit } from "../../../../../chunks/auth.js";
// src/routes/api/rooms/[code]/+server.js
function GET({ params, getClientAddress }) {
	if (!rateLimit(`room-peek:${getClientAddress()}`, 60, 6e4)) return json({ open: false }, { status: 429 });
	const code = String(params.code || "").toUpperCase();
	const r = /^[A-Z]{4}$/.test(code) ? roomSummary(code) : null;
	if (!r) return json({ open: false }, { headers: { "cache-control": "no-store" } });
	return json({
		open: true,
		gameId: r.game.id,
		status: r.status,
		players: r.players.filter((p) => !p.watching).length
	}, { headers: { "cache-control": "no-store" } });
}
export { GET };

//# sourceMappingURL=_server.js.map