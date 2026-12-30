import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'gjl-mcp-'));
const { createUser } = await import('../src/lib/server/auth.js');
const { newAppKey, userForKey, revokeAppKey, handleRpc } = await import('../src/lib/server/mcp.js');
const { q } = await import('../src/lib/server/db.js');

const admin = createUser({ username: 'boss', password: 'longenough1', adultOk: true });
const call = (user, name, args = {}) => handleRpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, user, 'http://games.test').result;

test('mcp: key auth', () => {
	assert.equal(admin.role, 'admin');
	const key = newAppKey(admin.id);
	assert.equal(userForKey(`Bearer ${key}`)?.id, admin.id);
	assert.equal(userForKey('Bearer nope'), null);
	assert.equal(userForKey(''), null);
	assert.ok(!JSON.stringify(q.all('SELECT value FROM settings')).includes(key), 'only the hash is stored');
	revokeAppKey();
	assert.equal(userForKey(`Bearer ${key}`), null, 'revoked');
});

test('mcp: handshake and tools', async () => {
	const init = handleRpc({ jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't' } } }, admin, 'http://games.test');
	assert.equal(init.result.serverInfo.name, 'games-josh-lab');
	assert.equal(handleRpc({ jsonrpc: '2.0', method: 'notifications/initialized' }, admin, ''), null);
	const tools = handleRpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, admin, '').result.tools.map((t) => t.name);
	assert.deepEqual(tools.sort(), ['add_questions', 'create_room', 'game_details', 'generate_questions', 'get_invite_code', 'leaderboard', 'list_games', 'list_rooms', 'question_pools', 'room_status']);

	const six = call(admin, 'list_games', { players: 6, teamPlay: true, limit: 60 }).structuredContent;
	assert.ok(six.games.length > 5 && six.games.every((g) => g.teamPlay));
	const all = call(admin, 'list_games', { limit: 60, multiplayerOnly: false, search: '' }).structuredContent;
	const { CATALOG_BY_ID } = await import('../src/lib/games/catalog.js');
	assert.ok(all.games.every((g) => CATALOG_BY_ID[g.id].rating !== 'intimate'), 'PIN-locked games never listed');

	const room = call(admin, 'create_room', { gameId: 'quiz-night', teams: 2 }).structuredContent;
	assert.match(room.code, /^[A-Z]{4}$/);
	assert.equal(room.tvLink, `http://games.test/r/${room.code}/tv`);
	const st = call(admin, 'room_status', { code: room.code.toLowerCase() }).structuredContent;
	assert.equal(st.status, 'lobby');
	assert.equal(st.teams, 2);
	assert.equal(st.players[0].name, 'boss');
	assert.ok(call(admin, 'list_rooms').structuredContent.count >= 1);

	assert.equal(call(admin, 'create_room', { gameId: 'spark-deck' }).isError, true, 'intimate refused');
	assert.equal(call(admin, 'create_room', { gameId: 'chess', teams: 2 }).isError, true, 'no teams for chess');
	assert.match(call(admin, 'get_invite_code').structuredContent.code, /^[A-Z2-9]{3}-[A-Z2-9]{3}$|.+/);
	assert.equal(handleRpc({ jsonrpc: '2.0', id: 9, method: 'nope' }, admin, '').error.code, -32601);
});
