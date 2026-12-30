import { BASE } from '#lib/base.js';
// Shared loader for creator pages: ?id=123 loads existing content.
export async function loadItem(url) {
	const id = url.searchParams.get('id');
	if (!id) return null;
	const r = await fetch(`${BASE}/api/content/${id}`);
	if (!r.ok) return null;
	return (await r.json()).item;
}
