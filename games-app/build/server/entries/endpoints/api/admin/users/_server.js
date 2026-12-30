import { r as json, t as error } from "../../../../../chunks/exports.js";
import { n as requireAdmin, t as body } from "../../../../../chunks/http.js";
import { D as q, u as hashSecret } from "../../../../../chunks/auth.js";
// src/routes/api/admin/users/+server.js
function GET({ locals }) {
	requireAdmin(locals);
	return json({ users: q.all(`SELECT u.id, u.username, u.display_name AS displayName, u.avatar, u.role, u.adult_ok AS adultOk, u.created_at AS createdAt,
			(SELECT COUNT(*) FROM plays p WHERE p.user_id = u.id) AS plays FROM users u ORDER BY u.created_at`) });
}
async function POST({ request, locals }) {
	const admin = requireAdmin(locals);
	const b = await body(request);
	const target = q.get("SELECT * FROM users WHERE id = ?", Number(b.id));
	if (!target) error(404, "No such user");
	switch (b.action) {
		case "role":
			if (![
				"admin",
				"member",
				"child"
			].includes(b.role)) error(400, "Bad role");
			if (target.id === admin.id && b.role !== "admin") error(400, "You cannot demote yourself");
			q.run("UPDATE users SET role = ?, adult_ok = CASE WHEN ? = 'child' THEN 0 ELSE adult_ok END WHERE id = ?", b.role, b.role, target.id);
			if (b.role === "child") q.run("UPDATE sessions SET pin_until = 0 WHERE user_id = ?", target.id);
			break;
		case "password":
			if (String(b.password || "").length < 8) error(400, "Password must be at least 8 characters");
			q.run("UPDATE users SET pass_hash = ? WHERE id = ?", hashSecret(b.password), target.id);
			q.run("DELETE FROM sessions WHERE user_id = ?", target.id);
			break;
		case "resetPin":
			q.run("UPDATE users SET pin_hash = NULL WHERE id = ?", target.id);
			break;
		case "delete":
			if (target.id === admin.id) error(400, "You cannot delete yourself");
			q.run("DELETE FROM users WHERE id = ?", target.id);
			break;
		default: error(400, "Unknown action");
	}
	return json({ ok: true });
}
export { GET, POST };

//# sourceMappingURL=_server.js.map