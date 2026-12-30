import { json } from '@sveltejs/kit';
import { openRooms } from '#lib/server/realtime.js';

export function GET({ locals }) {
	return json(openRooms(locals.user), { headers: { 'cache-control': 'no-store' } });
}
