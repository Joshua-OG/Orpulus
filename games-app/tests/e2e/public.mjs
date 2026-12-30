import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { io } from 'socket.io-client';
import { roomQrUrl } from '../../src/lib/client/roomQrUrl.js';

const ORIGIN = 'https://orpulus.com';
globalThis.location = new URL(ORIGIN);
assert.equal(roomQrUrl('ABCD'), ORIGIN + '/games/r/ABCD');
const PORT = process.env.TEST_PORT || '31982';
const base = 'http://127.0.0.1:' + PORT + '/games';
const code = crypto.randomUUID();
const server = spawn(process.execPath, ['server.js'], {
	env: { ...process.env, HOST: '127.0.0.1', PORT, ORIGIN, ADDRESS_HEADER: "x-real-ip", ADMIN_SETUP_CODE: code,
		AI_DISABLED: '1', DATA_DIR: mkdtempSync(join(tmpdir(), 'orpulus-')) },
	stdio: ['ignore', 'pipe', 'inherit']
});
const clients = [];
async function connect(cookie = '') {
	const s = io('http://127.0.0.1:' + PORT, { path: '/games/socket.io', transports: ['websocket'], extraHeaders: { Cookie: cookie, Origin: ORIGIN },
		auth: { guestId: crypto.randomUUID() }, reconnection: false, forceNew: true });
	clients.push(s);
	s.on('room:update', data => s.state = data);
	await Promise.race([once(s, 'hello'), once(s, 'connect_error').then(([error]) => { throw error; })]);
	return s;
}
const list = async () => (await fetch(base + '/api/rooms')).json();
const send = async (client, event, args, expected = true) => {
	const result = await client.timeout(3000).emitWithAck('room:' + event, args);
	assert.equal(result.ok, expected, event + ': ' + result.error);
	return result;
};
try {
	await new Promise((resolve, reject) => {
		server.once('exit', () => reject(new Error('Server exited')));
		server.stdout.on('data', b => { if (String(b).includes('listening on')) resolve(); });
	});
	for (const path of ['/', '/join', '/tv', '/register']) {
		const res = await fetch(base + path);
		assert.equal(res.status, 200, path);
		assert.ok(!(await res.text()).includes(code));
	}
	const register = secret => fetch(base + '/api/auth/register', {
		method: 'POST', headers: { "X-Real-IP": "127.0.0.1", Origin: ORIGIN, 'content-type': 'application/json' },
		body: JSON.stringify({ username: 'testhost', password: crypto.randomUUID(), code: secret, adultOk: true })
	});
	assert.equal((await register('')).status, 403);
	const response = await register(code);
	assert.equal(response.status, 200, await response.text());
	const cookie = response.headers.get('set-cookie');
	assert.match(cookie, /secure/i);
	assert.match(cookie, /path=\/games(;|$)/i);
	const host = await connect(cookie.split(';')[0]);
	const guest = await connect();
	const gameId = 'tic-tac-toe';
	const room = await send(host, 'create', { gameId });
	assert.deepEqual(await list(), []);
	const publish = { type: 'listing', value: true };
	await send(host, 'host', publish);
	assert.deepEqual(await list(), [{ code: room.code, gameId, count: 1 }]);
	await send(host, 'host', { type: 'listing', value: false });
	assert.deepEqual(await list(), []);
	await send(host, 'host', publish);
	await send(guest, 'join', { code: room.code, name: 'Visitor' });
	await send(guest, 'host', publish, false);
	assert.deepEqual(await list(), []);
	const tv = await connect();
	await send(tv, 'watch', { code: room.code });
	await send(host, 'host', { type: 'start' });
	const first = host.state.view.mySeat === 0 ? host : guest;
	const second = first === host ? guest : host;
	for (const [index, client] of [first, second, first, second, first].entries())
		await send(client, 'action', { type: 'move', index: [0,3,1,4,2][index] });
	await new Promise(resolve => setTimeout(resolve, 100));
	for (const client of clients) assert.ok(client.state.results);
	await send(host, 'host', { type: 'setGame', gameId: 'never-ever' });
	await send(host, 'host', publish, false);
	await send(host, 'create', { gameId });
	await send(host, 'host', publish);
	assert.equal((await list()).length, 1);
	host.disconnect();
	await new Promise(resolve => setTimeout(resolve, 150));
	assert.deepEqual(await list(), []);
	console.log('Passed setup, lobby discovery, guest play, results, TV and listing restrictions.');
} finally {
	for (const client of clients) client.disconnect();
	server.kill();
}
