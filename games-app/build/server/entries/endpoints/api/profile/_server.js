import { r as json, t as error } from "../../../../chunks/exports.js";
import { r as requireUser, t as body } from "../../../../chunks/http.js";
import { D as q, b as verifySecret, f as publicUser, l as getUser, u as hashSecret } from "../../../../chunks/auth.js";
// src/routes/api/profile/+server.js
function GET({ locals }) {
	return json({ user: locals.publicUser });
}
async function PATCH({ request, locals }) {
	const user = requireUser(locals);
	const b = await body(request);
	const fields = [];
	const args = [];
	if (typeof b.displayName === "string" && b.displayName.trim()) {
		fields.push("display_name = ?");
		args.push(b.displayName.trim().slice(0, 32));
	}
	if (typeof b.avatar === "string" && b.avatar.length <= 8) {
		fields.push("avatar = ?");
		args.push(b.avatar);
	}
	if (typeof b.color === "string" && /^#[0-9a-f]{6}$/i.test(b.color)) {
		fields.push("color = ?");
		args.push(b.color);
	}
	if (typeof b.adultOk === "boolean") {
		if (user.role === "child" && b.adultOk) error(403, "Child profiles stay family-only");
		fields.push("adult_ok = ?");
		args.push(b.adultOk ? 1 : 0);
	}
	if (b.newPassword) {
		if (!verifySecret(String(b.currentPassword || ""), user.pass_hash)) error(403, "Current password is wrong");
		if (String(b.newPassword).length < 8) error(400, "Password must be at least 8 characters");
		fields.push("pass_hash = ?");
		args.push(hashSecret(b.newPassword));
	}
	if (fields.length) q.run(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`, ...args, user.id);
	return json({ user: publicUser(getUser(user.id), locals.session) });
}
export { GET, PATCH };

//# sourceMappingURL=_server.js.map