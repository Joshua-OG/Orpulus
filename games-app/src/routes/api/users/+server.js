// Household directory (for picking a partner, gifting coupons, etc.)
import { json, requireUser } from '#lib/server/http.js';
import { q } from '#lib/server/db.js';

export function GET({ locals }) {
	requireUser(locals);
	return json({
		users: q.all('SELECT id, username, display_name AS displayName, avatar, color, role FROM users ORDER BY display_name')
	});
}
