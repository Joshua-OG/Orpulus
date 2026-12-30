// Custom decks, quizzes, stories and rule sets made in the creator tools.
import { json, error, body, requireUser } from '#lib/server/http.js';
import { q, listCustom, now } from '#lib/server/db.js';
import { validateContent } from '#lib/server/content.js';

export function GET({ url, locals }) {
	const kind = url.searchParams.get('kind') || 'deck';
	return json({ items: listCustom(kind, locals.user?.id).map(({ data, ...meta }) => ({ ...meta, size: data?.cards?.length ?? data?.questions?.length ?? Object.keys(data?.nodes ?? data?.rules ?? {}).length })) });
}

export async function POST({ request, locals }) {
	const user = requireUser(locals);
	const b = await body(request);
	const { kind, title, rating, data } = validateContent(b, user);
	const t = now();
	const res = q.run(
		'INSERT INTO custom_content(owner_id, kind, title, rating, data, shared, created_at, updated_at) VALUES(?, ?, ?, ?, ?, ?, ?, ?)',
		user.id, kind, title, rating, JSON.stringify(data), b.shared === false ? 0 : 1, t, t
	);
	return json({ id: Number(res.lastInsertRowid) });
}
