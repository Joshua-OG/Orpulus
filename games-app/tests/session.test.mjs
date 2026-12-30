// Sign in once: sessions last a year and keep renewing while they're used.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'gjl-session-'));
const { createUser, createSession, resolveSession, renewSession, destroySession, SESSION_DAYS } = await import('../src/lib/server/auth.js');
const { q } = await import('../src/lib/server/db.js');
const DAY = 86400_000;

test('a new session lasts about a year', () => {
	const u = createUser({ username: 'stay', password: 'longpassword1' });
	const { token, maxAge } = createSession(u.id);
	assert.ok(SESSION_DAYS >= 365);
	assert.equal(maxAge, SESSION_DAYS * 86400);
	const s = resolveSession(token);
	assert.equal(s.user.id, u.id);
	assert.ok(s.session.expires_at > Date.now() + 360 * DAY);
	assert.equal(renewSession(s.session), false, 'a fresh session needs no renewal yet');
});

test('an old session (e.g. an existing 30-day login) is pushed a year out on its next visit', () => {
	const u = createUser({ username: 'regular', password: 'longpassword1' });
	const { token } = createSession(u.id);
	const { session } = resolveSession(token);
	q.run('UPDATE sessions SET expires_at = ? WHERE id = ?', Date.now() + 3 * DAY, session.id);
	const s = resolveSession(token);
	assert.equal(renewSession(s.session), true);
	assert.ok(resolveSession(token).session.expires_at > Date.now() + 360 * DAY);
	assert.equal(renewSession(resolveSession(token).session), false, 'renews at most once a day');
});

test('an expired session still signs you out, and Log out ends it', () => {
	const u = createUser({ username: 'gone', password: 'longpassword1' });
	const a = createSession(u.id);
	const { session } = resolveSession(a.token);
	q.run('UPDATE sessions SET expires_at = ? WHERE id = ?', Date.now() - 1, session.id);
	assert.equal(resolveSession(a.token), null);
	const b = createSession(u.id);
	destroySession(b.token);
	assert.equal(resolveSession(b.token), null);
});
