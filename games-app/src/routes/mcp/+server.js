import { BASE } from '#lib/base.js';
// MCP endpoint for the Claude / ChatGPT (Codex) apps. See src/lib/server/mcp.js.
import { handleRpc, userForKey } from '#lib/server/mcp.js';
import { rateLimit } from '#lib/server/auth.js';

const headers = { 'content-type': 'application/json', 'cache-control': 'no-store' };
const reply = (body, status = 200) => new Response(body == null ? null : JSON.stringify(body), { status, headers: body == null ? {} : headers });

export async function POST({ request, url, getClientAddress }) {
	if (!rateLimit(`mcp:${getClientAddress()}`, 240, 60_000)) return reply({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Slow down' } }, 429);
	// Some web servers drop the Authorization header, so X-Api-Key works too.
	const apiKey = request.headers.get('x-api-key');
	const auth = request.headers.get('authorization') || (apiKey ? `Bearer ${apiKey.replace(/^Bearer\s+/i, '')}` : null);
	const user = userForKey(auth);
	if (!user) {
		const message = auth ? 'Wrong app key. Copy it again, or make a new one in Admin → AI apps.' : 'No app key was sent. Add the Authorization header from Admin → AI apps.';
		return new Response(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32001, message } }), {
			status: 401,
			headers: { ...headers, 'www-authenticate': 'Bearer realm="orpulus.com/games"' }
		});
	}
	let msg;
	try {
		msg = await request.json();
	} catch {
		return reply({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400);
	}
	const origin = url.origin + BASE;
	if (Array.isArray(msg)) {
		const out = (await Promise.all(msg.map((m) => handleRpc(m, user, origin)))).filter(Boolean);
		return out.length ? reply(out) : reply(null, 202);
	}
	const res = await handleRpc(msg, user, origin);
	return res ? reply(res) : reply(null, 202);
}

// No server-initiated stream: tell clients to just POST.
export function GET() {
	return new Response(null, { status: 405, headers: { allow: 'POST' } });
}
export function DELETE() {
	return new Response(null, { status: 405, headers: { allow: 'POST' } });
}
