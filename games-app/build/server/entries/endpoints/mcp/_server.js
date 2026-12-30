import { t as BASE } from "../../../chunks/base.js";
import { a as userForKey, n as handleRpc } from "../../../chunks/mcp.js";
import { p as rateLimit } from "../../../chunks/auth.js";
// src/routes/mcp/+server.js
var headers = {
	"content-type": "application/json",
	"cache-control": "no-store"
};
var reply = (body, status = 200) => new Response(body == null ? null : JSON.stringify(body), {
	status,
	headers: body == null ? {} : headers
});
async function POST({ request, url, getClientAddress }) {
	if (!rateLimit(`mcp:${getClientAddress()}`, 240, 6e4)) return reply({
		jsonrpc: "2.0",
		id: null,
		error: {
			code: -32e3,
			message: "Slow down"
		}
	}, 429);
	const apiKey = request.headers.get("x-api-key");
	const auth = request.headers.get("authorization") || (apiKey ? `Bearer ${apiKey.replace(/^Bearer\s+/i, "")}` : null);
	const user = userForKey(auth);
	if (!user) return new Response(JSON.stringify({
		jsonrpc: "2.0",
		id: null,
		error: {
			code: -32001,
			message: auth ? "Wrong app key. Copy it again, or make a new one in Admin → AI apps." : "No app key was sent. Add the Authorization header from Admin → AI apps."
		}
	}), {
		status: 401,
		headers: {
			...headers,
			"www-authenticate": "Bearer realm=\"orpulus.com/games\""
		}
	});
	let msg;
	try {
		msg = await request.json();
	} catch {
		return reply({
			jsonrpc: "2.0",
			id: null,
			error: {
				code: -32700,
				message: "Parse error"
			}
		}, 400);
	}
	const origin = url.origin + BASE;
	if (Array.isArray(msg)) {
		const out = (await Promise.all(msg.map((m) => handleRpc(m, user, origin)))).filter(Boolean);
		return out.length ? reply(out) : reply(null, 202);
	}
	const res = await handleRpc(msg, user, origin);
	return res ? reply(res) : reply(null, 202);
}
function GET() {
	return new Response(null, {
		status: 405,
		headers: { allow: "POST" }
	});
}
function DELETE() {
	return new Response(null, {
		status: 405,
		headers: { allow: "POST" }
	});
}
export { DELETE, GET, POST };

//# sourceMappingURL=_server.js.map