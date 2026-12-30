import { r as json } from "../../../../chunks/exports.js";
import { r as requireUser } from "../../../../chunks/http.js";
import { D as q } from "../../../../chunks/auth.js";
// src/routes/api/users/+server.js
function GET({ locals }) {
	requireUser(locals);
	return json({ users: q.all("SELECT id, username, display_name AS displayName, avatar, color, role FROM users ORDER BY display_name") });
}
export { GET };

//# sourceMappingURL=_server.js.map