import { r as json, t as error } from "../../../../chunks/exports.js";
import { r as requireUser, t as body } from "../../../../chunks/http.js";
import { D as q, _ as unlockPin, b as verifySecret, d as lockPin, f as publicUser, l as getUser, p as rateLimit, u as hashSecret } from "../../../../chunks/auth.js";
// src/routes/api/pin/+server.js
async function POST({ request, locals }) {
	const user = requireUser(locals);
	const b = await body(request);
	if (user.role === "child" || !user.adult_ok) error(403, "Enable 18+ content in your profile first");
	if (b.action === "set") {
		if (!/^\d{4,8}$/.test(String(b.pin))) error(400, "PIN must be 4–8 digits");
		if (user.pin_hash && !verifySecret(String(b.currentPin || ""), user.pin_hash)) error(403, "Current PIN is wrong");
		q.run("UPDATE users SET pin_hash = ? WHERE id = ?", hashSecret(String(b.pin)), user.id);
		unlockPin(locals.session.id);
	} else if (b.action === "unlock") {
		if (!rateLimit(`pin:${user.id}`, 8, 9e5)) error(429, "Too many tries — wait 15 minutes");
		if (!user.pin_hash) error(400, "Set a PIN first");
		if (!verifySecret(String(b.pin || ""), user.pin_hash)) error(403, "Wrong PIN");
		unlockPin(locals.session.id);
	} else if (b.action === "lock") lockPin(locals.session.id);
	else if (b.action === "remove") {
		if (!verifySecret(String(b.currentPin || ""), user.pin_hash)) error(403, "Current PIN is wrong");
		q.run("UPDATE users SET pin_hash = NULL WHERE id = ?", user.id);
	} else error(400, "Unknown action");
	const session = q.get("SELECT * FROM sessions WHERE id = ?", locals.session.id);
	return json({ user: publicUser(getUser(user.id), session) });
}
export { POST };

//# sourceMappingURL=_server.js.map