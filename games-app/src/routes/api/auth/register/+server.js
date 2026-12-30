import { json, error, body, setSessionCookie } from '#lib/server/http.js';
import { createUser, findUserByName, validateUsername, userCount, checkInvite, rateLimit, publicUser } from '#lib/server/auth.js';

export async function POST({ request, cookies, url, getClientAddress }) {
	if (!rateLimit(`reg:${getClientAddress()}`, 10, 3600_000)) error(429, 'Too many attempts, try later');
	const b = await body(request);
	const first = userCount() === 0;
	if (first) {
		const secret = process.env.ADMIN_SETUP_CODE;
		if (!secret || secret.length < 16 || b.code !== secret) error(403, 'Enter the administrator setup code.');
	} else {
		if (!checkInvite(b.code)) error(403, 'That invite code is wrong or has expired. Ask the admin for the current one.');
	}
	if (!validateUsername(b.username)) error(400, 'Username: 3–24 letters, numbers, _ . -');
	if (typeof b.password !== 'string' || b.password.length < 8) error(400, 'Password must be at least 8 characters');
	if (findUserByName(b.username)) error(409, 'That username is taken');
	const role = b.role === 'child' ? 'child' : 'member';
	const user = createUser({
		username: b.username,
		password: b.password,
		displayName: String(b.displayName || b.username).slice(0, 32),
		avatar: typeof b.avatar === 'string' ? b.avatar.slice(0, 8) : '🙂',
		color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#8b5cf6',
		role,
		adultOk: role !== 'child' && !!b.adultOk
	});
	setSessionCookie(cookies, user.id, url);
	return json({ user: publicUser(user), first });
}
