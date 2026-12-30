import { r as json, t as error } from "../../../../../chunks/exports.js";
import { r as requireUser, t as body } from "../../../../../chunks/http.js";
import { D as q, E as now, x as getCustom } from "../../../../../chunks/auth.js";
import { t as validateContent } from "../../../../../chunks/content.js";
// src/routes/api/content/[id]/+server.js
function load(id, user) {
	const c = getCustom(Number(id));
	if (!c || !c.shared && c.owner_id !== (user === null || user === void 0 ? void 0 : user.id)) error(404, "Not found");
	return c;
}
function GET({ params, locals }) {
	return json({ item: load(params.id, locals.user) });
}
async function PUT({ params, request, locals }) {
	const user = requireUser(locals);
	const c = load(params.id, user);
	if (c.owner_id !== user.id && user.role !== "admin") error(403, "Only the creator can edit this");
	const b = await body(request);
	const { title, rating, data } = validateContent({
		...b,
		kind: c.kind
	}, user);
	q.run("UPDATE custom_content SET title = ?, rating = ?, data = ?, shared = ?, updated_at = ? WHERE id = ?", title, rating, JSON.stringify(data), b.shared === false ? 0 : 1, now(), c.id);
	return json({ ok: true });
}
function DELETE({ params, locals }) {
	const user = requireUser(locals);
	const c = load(params.id, user);
	if (c.owner_id !== user.id && user.role !== "admin") error(403, "Only the creator can delete this");
	q.run("DELETE FROM custom_content WHERE id = ?", c.id);
	return json({ ok: true });
}
export { DELETE, GET, PUT };

//# sourceMappingURL=_server.js.map