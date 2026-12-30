import { aiEnabled } from '#lib/server/ai.js';
import { userCount } from '#lib/server/auth.js';

export function load({ locals }) {
	const g = locals.guest;
	// A guest's remembered name for this browser (from its long-lived cookie), so they never retype it.
	const guest = !locals.publicUser && g ? { name: g.name, avatar: g.avatar, guestId: g.guestId ?? null } : null;
	return { user: locals.publicUser, guest, aiEnabled: aiEnabled(), setupNeeded: userCount() === 0 };
}
