// 1. What you're typing survives other players submitting (Caption This used to wipe it).
// 2. A guest whose browser forgot them gets their name back from the server.
// Usage (after all-games.mjs has created the admin): BASE_URL=http://localhost:3100 node tests/e2e/typing-check.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const problems = [];
const ok = (cond, msg) => {
	console.log(cond ? '✓' : '✗', msg);
	if (!cond) problems.push(msg);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

try {
	const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
	const host = await hostCtx.newPage();
	host.on('pageerror', (e) => problems.push(`[host] ${e.message}`));
	await host.goto(`${BASE}/login`);
	await host.fill('#u', 'josh');
	await host.fill('#p', 'supersecret1');
	await host.click('button:has-text("Sign in")');
	await host.waitForURL((u) => !u.pathname.startsWith('/login'));
	await host.goto(`${BASE}/play/caption-this`);
	await host.click('button:has-text("Create room")');
	await host.waitForURL(/\/r\/[A-Z]{4}$/);
	const code = host.url().split('/').pop();

	const guests = [];
	for (const name of ['Amy', 'Ben']) {
		const ctx = await browser.newContext(phone);
		const g = await ctx.newPage();
		g.on('pageerror', (e) => problems.push(`[${name}] ${e.message}`));
		await g.goto(`${BASE}/r/${code}`);
		await g.waitForSelector('#nm');
		await wait(400);
		await g.fill('#nm', name);
		await g.click('button:has-text("Join game")');
		await host.waitForSelector(`.prow >> text=${name}`);
		guests.push(g);
	}
	const [amy, ben] = guests;
	await host.click('button:has-text("Start game")');
	const box = '.sub input';
	await amy.waitForSelector(box);
	await ben.waitForSelector(box);
	await amy.fill(box, 'half-typed caption');
	await ben.fill(box, 'Ben is done');
	await ben.press(box, 'Enter');
	await ben.waitForSelector('text=You wrote', { timeout: 5000 }).catch(() => {});
	await wait(1000);
	ok((await amy.inputValue(box)) === 'half-typed caption', `typing survives another player submitting (got "${await amy.inputValue(box)}")`);
	await host.fill(box, 'host caption');
	await host.press(box, 'Enter');
	await wait(1000);
	ok((await amy.inputValue(box)) === 'half-typed caption', 'and survives the host submitting too');

	// Safari-style wipe of page storage: the long-lived cookie brings the guest straight back, same player.
	const before = JSON.parse(await amy.evaluate(() => localStorage.getItem('gjl_guest')));
	const cookie = (await amy.context().cookies()).find((c) => c.name === 'gjl_guest');
	ok(!!cookie && cookie.httpOnly && cookie.expires * 1000 > Date.now() + 390 * 86400_000, `guest cookie set for ~400 days (${cookie ? Math.round((cookie.expires * 1000 - Date.now()) / 86400_000) : 0} days)`);
	await amy.evaluate(() => localStorage.clear());
	await amy.goto(`${BASE}/r/${code}`);
	await wait(2000);
	ok(!(await amy.locator('#nm').count()), 'storage wiped: guest rejoins without the name form');
	const after = JSON.parse((await amy.evaluate(() => localStorage.getItem('gjl_guest'))) || '{}');
	ok(after.name === 'Amy' && after.guestId === before.guestId, `same name and player id restored (${after.name})`);

	// Same phone, browser storage wiped (a brand-new context): the name comes back from the server.
	const freshCtx = await browser.newContext(phone);
	const fresh = await freshCtx.newPage();
	await fresh.goto(`${BASE}/r/${code}`);
	await fresh.waitForSelector('#nm');
	await fresh.waitForFunction(() => document.querySelector('#nm')?.value, null, { timeout: 4000 }).catch(() => {});
	const got = await fresh.inputValue('#nm');
	// (In the full suite every test guest shares one address and earlier sweeps hit the save rate limit,
	// so any remembered name counts here; tests/guests.test.mjs checks the newest name wins.)
	ok(!!got.trim(), `returning guest's name is filled in for them ("${got}")`);
	ok(await fresh.locator('text=Welcome back').isVisible(), 'returning guest sees "Welcome back"');
	ok((await fresh.locator('button:has-text("Join game as")').count()) === 1, 'one tap to join as themselves');
} catch (e) {
	problems.push('crashed: ' + e.message.split('\n')[0]);
	console.log('✗ crashed:', e.message.split('\n')[0]);
} finally {
	await browser.close();
}
if (problems.length) {
	console.error(`\n${problems.length} problem(s):\n` + problems.join('\n'));
	process.exit(1);
}
console.log('\nTyping + guest-name checks passed.');
