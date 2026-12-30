import { json, error, body, requireUser } from '#lib/server/http.js';
import { q, getCustom, now } from '#lib/server/db.js';
import { validateContent } from '#lib/server/content.js';

function load(id, user) {
	const c = getCustom(Number(id));
	if (!c || (!c.shared && c.owner_id !== user?.id)) error(404, 'Not found');
	return c;
}

export function GET({ params, locals }) {
	return json({ item: load(params.id, locals.user) });
}

export async function PUT({ params, request, locals }) {
	const user = requireUser(locals);
	const c = load(params.id, user);
	if (c.owner_id !== user.id && user.role !== 'admin') error(403, 'Only the creator can edit this');
	const b = await body(request);
	const { title, rating, data } = validateContent({ ...b, kind: c.kind }, user);
	q.run('UPDATE custom_content SET title = ?, rating = ?, data = ?, shared = ?, updated_at = ? WHERE id = ?', title, rating, JSON.stringify(data), b.shared === false ? 0 : 1, now(), c.id);
	return json({ ok: true });
}

export function DELETE({ params, locals }) {
	const user = requireUser(locals);
	const c = load(params.id, user);
	if (c.owner_id !== user.id && user.role !== 'admin') error(403, 'Only the creator can delete this');
	q.run('DELETE FROM custom_content WHERE id = ?', c.id);
	return json({ ok: true });
}
