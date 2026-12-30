// A game in progress survives a server restart. Prints READY when the server should be restarted,
// then checks that host and guest are back in the same game.
// Usage: BASE_URL=http://app:3000 node tests/e2e/restart-check.mjs   (restart the server after READY)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const browser = await chromium.launch();
const problems = [];
const ok = (c, m) => { console.log(c ? '✓' : '✗', m); if (!c) problems.push(m); };
try {
	const host = await (await browser.newContext()).newPage();
	await host.goto(`${BASE}/register`);
	await host.fill('#u', 'josh');
	await host.fill('#d', 'Josh');
	await host.fill('#p', 'supersecret1');
	await host.check("text=I'm 18 or older");
	await host.click('button:has-text("Create account")');
	await host.waitForURL(/\/admin/);
	await host.goto(`${BASE}/play/deep-talk`);
	await host.click('button:has-text("Create room")');
	await host.waitForURL(/\/r\/[A-Z]{4}$/);
	const guest = await (await browser.newContext()).newPage();
	await guest.goto(host.url());
	await guest.fill('#nm', 'Sam');
	await guest.click('button:has-text("Join game")');
	await host.waitForSelector('.prow >> text=Sam');
	await host.click('button:has-text("Start game")');
	await host.waitForSelector('.pile .game-card');
	await host.waitForTimeout(2000);
	await host.click('button:has-text("Next card")');
	await host.waitForSelector('text=Card 2');
	const card = await host.locator('.pile .game-card').textContent();
	console.log('READY');
	// Wait until the server has really gone away and come back.
	let down = false;
	for (let i = 0; i < 120; i++) {
		const up = await fetch(`${BASE}/join`).then((r) => r.ok, () => false);
		if (!up) down = true;
		else if (down) break;
		await new Promise((r) => setTimeout(r, 100));
	}
	ok(down, 'the server was restarted');
	await host.waitForTimeout(6000);
	ok((await host.locator('.pile .game-card').textContent()) === card, 'host still sees the same card');
	await host.click('button:has-text("Next card")');
	await guest.waitForSelector('text=Card 3', { timeout: 8000 });
	ok(true, 'the game carries on for everyone');
	await host.reload();
	await host.waitForSelector('.pile .game-card');
	ok((await host.locator('text=Card 3').count()) > 0, 'and after a page reload');
} catch (e) {
	problems.push('crashed: ' + e.message.split('\n')[0]);
} finally {
	await browser.close();
}
if (problems.length) {
	console.error(problems.join('\n'));
	process.exit(1);
}
console.log('Restart check passed.');
