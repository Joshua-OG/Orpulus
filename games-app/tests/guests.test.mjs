// Guests get their name back on the same phone (by network address), without storing the address itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'gjl-guests-'));
const { rememberGuest, recallGuest, guestCookieValue, readGuestCookie, GUEST_DAYS } = await import('../src/lib/server/guests.js');
const { q } = await import('../src/lib/server/db.js');

test('a guest name is remembered per address and updated on the next game', () => {
	assert.equal(recallGuest('192.168.1.50'), null);
	assert.ok(rememberGuest('192.168.1.50', { name: '  Ada   L ', avatar: '🐙' }));
	assert.deepEqual(recallGuest('192.168.1.50'), { name: 'Ada L', avatar: '🐙' });
	assert.equal(recallGuest('192.168.1.51'), null, 'another phone gets nothing');
	rememberGuest('192.168.1.50', { name: 'Ada', avatar: '🦄' });
	assert.deepEqual(recallGuest('192.168.1.50'), { name: 'Ada', avatar: '🦄' });
});

test('only a hash of the address is stored, and junk is refused', () => {
	const rows = q.all('SELECT * FROM guest_names');
	assert.ok(rows.every((r) => !r.ip_hash.includes('192.168') && /^[0-9a-f]{64}$/.test(r.ip_hash)));
	assert.equal(rememberGuest('10.0.0.9', { name: '   ' }), false);
	assert.equal(rememberGuest('', { name: 'X' }), false);
	rememberGuest('10.0.0.9', { name: 'x'.repeat(50), avatar: 'not-an-emoji-at-all' });
	const g = recallGuest('10.0.0.9');
	assert.equal(g.name.length, 20);
	assert.equal(g.avatar, '🦊');
});

test('old entries expire', () => {
	rememberGuest('10.0.0.7', { name: 'Old', avatar: '🐢' });
	q.run('UPDATE guest_names SET updated_at = ?', Date.now() - 450 * 86400_000);
	assert.equal(recallGuest('10.0.0.7'), null);
});

test('the per-browser cookie carries name, avatar and player id, and lasts as long as browsers allow', () => {
	assert.ok(GUEST_DAYS >= 400);
	const v = guestCookieValue({ name: ' Zoë ', avatar: '🐼', guestId: 'abc123def456' });
	assert.match(v, /^[A-Za-z0-9_-]+$/, 'cookie-safe');
	const g = readGuestCookie(v);
	assert.equal(g.name, 'Zoë');
	assert.equal(g.avatar, '🐼');
	assert.equal(g.guestId, 'abc123def456');
	assert.ok(Math.abs(g.renewedAt - Date.now()) < 5000);
	assert.equal(readGuestCookie(guestCookieValue({ name: 'X', guestId: '../../etc' })).guestId, undefined, 'bad ids dropped');
	assert.equal(guestCookieValue({ name: '  ' }), null);
	assert.equal(readGuestCookie('not base64 json!'), null);
	assert.equal(readGuestCookie(Buffer.from('{"n":""}').toString('base64url')), null);
});