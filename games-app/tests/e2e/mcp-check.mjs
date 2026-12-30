// AI-app connector end to end: sign in as admin, make an app key, then drive the real Claude
// extension bridge (connector/server/index.js) over stdio like Claude Desktop does. Also hits
// /mcp directly over HTTP like Codex does.
// Usage (after all-games.mjs has created the admin): BASE_URL=http://localhost:3100 node tests/e2e/mcp-check.mjs
import { spawn } from 'node:child_process';
const BASE = process.env.BASE_URL || 'http://localhost:3100';
const problems = [];
const ok = (cond, msg) => {
	console.log(cond ? '✓' : '✗', msg);
	if (!cond) problems.push(msg);
};

try {
	const login = await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE }, body: JSON.stringify({ username: 'josh', password: 'supersecret1' }) });
	const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
	ok(login.ok && cookie, 'admin signs in');
	const mk = await fetch(`${BASE}/api/admin/settings`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, cookie }, body: JSON.stringify({ action: 'newAppKey' }) }).then((r) => r.json());
	ok(/^gjl_/.test(mk.key || ''), 'admin makes an app key');

	// Codex-style: plain HTTP
	const unauth = await fetch(`${BASE}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) });
	ok(unauth.status === 401, 'no key → 401');
	const http = await fetch(`${BASE}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${mk.key}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) }).then((r) => r.json());
	ok(http.result?.tools?.length === 10, `HTTP tools/list works (${http.result?.tools?.length} tools)`);
	const rpc = (name, args) => fetch(`${BASE}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${mk.key}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name, arguments: args } }) }).then((r) => r.json());
	const pools = (await rpc('question_pools', {})).result?.structuredContent;
	ok(pools?.pools?.some((p) => p.id === 'trivia:science'), `question_pools lists pools (${pools?.pools?.length})`);
	const stamp = Date.now().toString(36);
	const add = (await rpc('add_questions', { pool: 'party:hot-takes', items: [{ text: `E2E take ${stamp}: cereal is a soup` }, { text: `E2E take ${stamp}: cereal is a soup` }] })).result?.structuredContent;
	ok(add?.added === 1 && add?.skipped === 1, `add_questions adds new and skips repeats (${add?.added}/${add?.skipped})`);
	const gen = (await rpc('generate_questions', { pool: 'trivia:science', count: 5 })).result;
	ok(gen && (gen.isError ? /key|AI/i.test(gen.content?.[0]?.text || '') : gen.structuredContent?.added >= 0), 'generate_questions answers (or explains AI is off)');

	// Claude-style: the extension bridge over stdio
	const child = spawn(process.execPath, ['connector/server/index.js'], { env: { ...process.env, GJL_URL: BASE, GJL_KEY: mk.key } });
	const replies = new Map();
	let buf = '';
	child.stdout.on('data', (d) => {
		buf += d;
		let i;
		while ((i = buf.indexOf('\n')) >= 0) {
			const m = JSON.parse(buf.slice(0, i));
			buf = buf.slice(i + 1);
			replies.set(m.id, m);
		}
	});
	const send = (m) => child.stdin.write(JSON.stringify(m) + '\n');
	const wait = async (id) => {
		for (let t = 0; t < 100 && !replies.has(id); t++) await new Promise((r) => setTimeout(r, 50));
		return replies.get(id);
	};
	send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'claude-ai', version: '1' } } });
	ok((await wait(1))?.result?.serverInfo?.name === 'games-josh-lab', 'bridge: initialize');
	send({ jsonrpc: '2.0', method: 'notifications/initialized' });
	send({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'list_games', arguments: { players: 8, teamPlay: true } } });
	const lg = await wait(2);
	ok(lg?.result?.structuredContent?.games?.length > 0, `bridge: list_games for 8 in teams (${lg?.result?.structuredContent?.total})`);
	send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'create_room', arguments: { gameId: 'charades', teams: 2 } } });
	const cr = (await wait(3))?.result?.structuredContent;
	ok(/^[A-Z]{4}$/.test(cr?.code || ''), `bridge: create_room → ${cr?.code}`);
	send({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'room_status', arguments: { code: cr?.code } } });
	const rs = (await wait(4))?.result?.structuredContent;
	ok(rs?.status === 'lobby' && rs?.teams === 2, 'bridge: room_status sees the new room in teams');
	// The room really exists for browsers too
	const page = await fetch(`${BASE}/r/${cr?.code}`);
	ok(page.ok, 'room page loads');
	child.stdin.end();

	// Bad key through the bridge gives a helpful error, not a hang
	const bad = spawn(process.execPath, ['connector/server/index.js'], { env: { ...process.env, GJL_URL: BASE, GJL_KEY: 'wrong' } });
	let out = '';
	bad.stdout.on('data', (d) => (out += d));
	bad.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 7, method: 'tools/list' }) + '\n');
	await new Promise((r) => setTimeout(r, 1500));
	bad.stdin.end();
	ok(/app key/.test(out), 'bridge: wrong key explains what to do');
} catch (e) {
	problems.push(`crash: ${e.message}`);
}
console.log(problems.length ? `\n${problems.length} problem(s):\n- ${problems.join('\n- ')}` : '\nAll connector checks passed');
process.exit(problems.length ? 1 : 0);
