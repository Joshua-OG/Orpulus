import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'gjl-invite-'));
delete process.env.SIGNUP_CODE;
const { currentInvite, checkInvite, rotateInvite } = await import('../src/lib/server/auth.js');
const H3 = 3 * 3600_000;

test('invite code rotates every 3 hours with a 15-minute grace period', () => {
	const start = Math.floor(Date.now() / H3) * H3; // start of a window
	const a = currentInvite(start + 1000);
	assert.equal(a.rotating, true);
	assert.match(a.code, /^[A-Z2-9]{3}-[A-Z2-9]{3}$/);
	assert.equal(a.expiresAt, start + H3);
	assert.equal(currentInvite(start + H3 - 1).code, a.code, 'same code all window');

	const b = currentInvite(start + H3 + 1);
	assert.notEqual(b.code, a.code, 'new window, new code');
	assert.ok(checkInvite(a.code, start + 60_000));
	assert.ok(checkInvite(a.code.toLowerCase().replace('-', ''), start + 60_000), 'case and dash do not matter');
	assert.ok(checkInvite(a.code, start + H3 + 10 * 60_000), 'old code works for 15 min after rollover');
	assert.ok(!checkInvite(a.code, start + H3 + 20 * 60_000), 'then it expires');
	assert.ok(!checkInvite(a.code, start + 2 * H3 + 60_000), 'two windows later it is dead');
	assert.ok(!checkInvite('', start) && !checkInvite('ABC', start) && !checkInvite('XXX-XXX', start));
});

test('admin can force a new code; SIGNUP_CODE pins a fixed one', () => {
	const now = Date.now();
	const before = currentInvite(now).code;
	const after = rotateInvite().code;
	assert.notEqual(after, before);
	assert.ok(!checkInvite(before, now), 'forced rotation kills the old code at once');
	assert.ok(checkInvite(after));

	process.env.SIGNUP_CODE = 'family-2026';
	assert.deepEqual(currentInvite().rotating, false);
	assert.ok(checkInvite('FAMILY2026'));
	assert.ok(!checkInvite(after));
	delete process.env.SIGNUP_CODE;
});
