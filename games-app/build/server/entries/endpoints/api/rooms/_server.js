import { r as json } from "../../../../chunks/exports.js";
import { r as openRooms } from "../../../../chunks/realtime.js";
// src/routes/api/rooms/+server.js
function GET({ locals }) {
	return json(openRooms(locals.user), { headers: { "cache-control": "no-store" } });
}
export { GET };

//# sourceMappingURL=_server.js.map