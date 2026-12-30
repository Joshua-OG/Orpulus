// Living-room TV: /tv follows new games by itself, "Show on TV" switches it, TV mode scales for big screens.
// Usage (after all-games.mjs has created the admin): BASE_URL=http://localhost:3100 node tests/e2e/tv-check.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const SHOTS = process.env.SHOTS || 'test-results/tv';
mkdirSync(SHOTS, { recursive: true });
const problems = [];
const ok = (cond, msg) => {
	console.log(cond ? '✓' : '✗', msg);
	if (!cond) problems.push(msg);
};
const browser = await chromium.launch();
try {
	// A 4K TV browser: 1920×1080 CSS pixels at 2× density.
	const tvCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
	const tv = await tvCtx.newPage();
	tv.on('pageerror', (e) => problems.push(`[tv] ${e.message}`));
	// The TV's browser is signed in as the host: it must still show nobody's personal view.
	await tv.goto(`${BASE}/login`);
	await tv.fill('#u', 'josh');
	await tv.fill('#p', 'supersecret1');
	await tv.click('button:has-text("Sign in")');
	await tv.waitForURL((u) => !u.pathname.startsWith('/login'));
	await tv.goto(`${BASE}/tv`);
	await tv.waitForSelector('.tvshell');
	await tv.waitForTimeout(1200);
	ok(await tv.evaluate(() => document.documentElement.classList.contains('tv-mode')), 'TV mode is on');
	const fs = await tv.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
	ok(fs >= 19 && fs <= 22, `text scaled up for the TV (${fs}px root)`);
	ok((await tv.locator('header.top').count()) === 0, 'no site header on the TV');
	const idle = await tv.locator('.idle').count();
	if (idle) {
		ok(await tv.locator('.idle img.qr').isVisible(), 'idle screen shows a QR code');
		await tv.screenshot({ path: `${SHOTS}/idle.png` });
	}

	const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const host = await hostCtx.newPage();
	host.on('pageerror', (e) => problems.push(`[host] ${e.message}`));
	await host.goto(`${BASE}/login`);
	await host.fill('#u', 'josh');
	await host.fill('#p', 'supersecret1');
	await host.click('button:has-text("Sign in")');
	await host.waitForURL((u) => !u.pathname.startsWith('/login'));
	await host.goto(`${BASE}/play/quiz-night`);
	await host.click('button:has-text("Create room")');
	await host.waitForURL(/\/r\/[A-Z]{4}$/);
	const codeA = host.url().split('/').pop();
	await tv.waitForFunction((c) => document.body.innerText.includes(c), codeA, { timeout: 6000 }).catch(() => {});
	ok((await tv.innerText('body')).includes(codeA), `TV switched to the new room by itself (${codeA})`);
	const over = await tv.evaluate(() => document.documentElement.scrollWidth - innerWidth);
	ok(over <= 1, `nothing spills off the side of the TV (${over}px)`);
	await tv.screenshot({ path: `${SHOTS}/lobby.png` });

	// A second room while the first is still live: TV stays put until someone presses Show on TV.
	const host2 = await hostCtx.newPage();
	host2.on('pageerror', (e) => problems.push(`[host2] ${e.message}`));
	await host2.goto(`${BASE}/play/quiz-night`);
	await host2.click('button:has-text("Create room")');
	await host2.waitForURL(/\/r\/[A-Z]{4}$/);
	const codeB = host2.url().split('/').pop();
	await tv.waitForTimeout(1500);
	ok((await tv.innerText('body')).includes(codeA), 'TV keeps showing the live game when another room opens');
	await host2.click('button:has-text("Show on TV")');
	await tv.waitForFunction((c) => document.body.innerText.includes(c), codeB, { timeout: 6000 }).catch(() => {});
	ok((await tv.innerText('body')).includes(codeB), `"Show on TV" moves the TV to ${codeB}`);

	// Start the game: the TV follows into play.
	await host2.click('button:has-text("Start")');
	await tv.waitForSelector('.strip', { timeout: 8000 }).catch(() => {});
	ok(await tv.locator('.strip').isVisible(), 'TV shows the game with its status strip');
	await tv.screenshot({ path: `${SHOTS}/playing.png` });
	const neutral = async (when) => {
		const txt = await tv.innerText('.tvshell');
		ok(!/\(you\)|Your (turn|move)|You win/.test(txt), `TV never says "you" (${when})`);
		const hostBtns = await tv.locator('.tvshell button').evaluateAll((bs) =>
			bs.map((b) => b.textContent.trim()).filter((t) => /Reveal|Next|Play again|lobby|End|Advance|Restart|Skip|Start/i.test(t))
		);
		ok(hostBtns.length === 0, `no host controls on the TV (${when})${hostBtns.length ? ': ' + hostBtns.join(', ') : ''}`);
	};
	await neutral('during the game');
	// Answer as the host on the phone; the TV must still not single anyone out.
	await host2.locator('.answers .ans').first().click().catch(() => {});
	await tv.waitForTimeout(800);
	await neutral('after an answer');

	// Settings from the remote: OK opens them, A+ makes text bigger and it is remembered.
	await tv.keyboard.press('Enter');
	await tv.waitForSelector('.sheet', { timeout: 3000 }).catch(() => {});
	ok(await tv.locator('.sheet').isVisible(), 'OK on the remote opens TV settings');
	await tv.click('.sheet button[aria-label="Bigger"]');
	const fs2 = await tv.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
	ok(fs2 > fs, `A+ makes text bigger (${fs} → ${fs2}px)`);
	await tv.reload();
	await tv.waitForSelector('.tvshell');
	const fs3 = await tv.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
	ok(Math.abs(fs3 - fs2) < 0.5, 'text size is remembered after a reload');
	await tv.waitForFunction((c) => document.body.innerText.includes(c), codeB, { timeout: 6000 }).catch(() => {});
	ok((await tv.innerText('body')).includes(codeB), 'after a reload the TV comes straight back to the game');

	// The single-room TV page still works too.
	const one = await tvCtx.newPage();
	await one.goto(`${BASE}/r/${codeA}/tv`);
	await one.waitForFunction((c) => document.body.innerText.includes(c), codeA, { timeout: 6000 }).catch(() => {});
	ok((await one.innerText('body')).includes(codeA), '/r/CODE/tv still shows its own room');
} catch (e) {
	problems.push(`crash: ${e.message}`);
	console.log('✗ crash', e);
} finally {
	await browser.close();
}
if (problems.length) {
	console.log(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
	process.exit(1);
}
console.log('\nTV checks passed');
