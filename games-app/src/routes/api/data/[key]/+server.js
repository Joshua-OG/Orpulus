// Per-user and shared key/value storage for local games (saves, quests, coupons…).
//   ?scope=user   (default) private to the signed-in user
//   ?scope=shared household-shared. Keys "pair:<idA>-<idB>:…" are restricted to those two users.
import { json, error, body, requireUser } from '#lib/server/http.js';
import { getUserData, setUserData, getShared, setShared } from '#lib/server/db.js';

const KEY_RE = /^[a-zA-Z0-9:_.-]{1,96}$/;

function checkShared(key, user) {
	const m = key.match(/^pair:(\d+)-(\d+):/);
	if (m && ![Number(m[1]), Number(m[2])].includes(user.id)) error(403, 'Not your shared space');
	const inbox = key.match(/^inbox:(\d+):/);
	// inbox keys are writable by anyone in the household (gifts), readable only by the owner
	return { inboxOwner: inbox ? Number(inbox[1]) : null };
}

export function GET({ params, url, locals }) {
	const user = requireUser(locals);
	if (!KEY_RE.test(params.key)) error(400, 'Bad key');
	if (url.searchParams.get('scope') === 'shared') {
		const { inboxOwner } = checkShared(params.key, user);
		if (inboxOwner !== null && inboxOwner !== user.id) error(403, 'Not your inbox');
		return json({ value: getShared(params.key) });
	}
	return json({ value: getUserData(user.id, params.key) });
}

export async function PUT({ params, url, request, locals }) {
	const user = requireUser(locals);
	if (!KEY_RE.test(params.key)) error(400, 'Bad key');
	const b = await body(request);
	const raw = JSON.stringify(b.value ?? null);
	if (raw.length > 400_000) error(413, 'Too much data');
	if (url.searchParams.get('scope') === 'shared') {
		checkShared(params.key, user);
		setShared(params.key, b.value ?? null);
	} else setUserData(user.id, params.key, b.value ?? null);
	return json({ ok: true });
}
