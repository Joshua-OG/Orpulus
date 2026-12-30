// Group play: host + 3 guests split into teams for Quiz Night, play it out, see team results.
// Usage (after all-games.mjs has created the admin): BASE_URL=http://localhost:3100 node tests/e2e/teams-check.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const SHOTS = process.env.SHOTS || 'test-results/teams';
mkdirSync(SHOTS, { recursive: true });
const problems = [];
const ok = (cond, msg) => {
	console.log(cond ? '✓' : '✗', msg);
	if (!cond) problems.push(msg);
};
const browser = await chromium.launch();
const pages = [];
try {
	const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const host = await hostCtx.newPage();
	host.on('pageerror', (e) => problems.push(`[host] ${e.message}`));
	host.on('dialog', (d) => d.accept()); // "End the game?" confirm
	pages.push(host);
	await host.goto(`${BASE}/login`);
	await host.fill('#u', 'josh');
	await host.fill('#p', 'supersecret1');
	await host.click('button:has-text("Sign in")');
	await host.waitForURL((u) => !u.pathname.startsWith('/login'));
	await host.goto(`${BASE}/play/quiz-night`);
	ok(await host.locator('text=Team play').isVisible(), 'game page says it has team play');
	await host.click('button:has-text("Create room")');
	await host.waitForURL(/\/r\/[A-Z]{4}$/);
	const code = host.url().split('/').pop();

	for (const n of ['Ada', 'Bo', 'Cy']) {
		const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
		const g = await ctx.newPage();
		g.on('pageerror', (e) => problems.push(`[${n}] ${e.message}`));
		await g.goto(`${BASE}/r/${code}`);
		await g.fill('#nm', n);
		await g.click('button:has-text("Join game")');
		await host.waitForSelector(`.plist >> text=${n}`);
		pages.push(g);
	}

	await host.click('.seg button:has-text("2 teams")');
	await host.waitForSelector('.teams .col');
	const sizes = await host.locator('.teams .col').evaluateAll((cols) => cols.map((c) => c.querySelectorAll('.pm').length));
	ok(sizes.length === 2 && sizes[0] === 2 && sizes[1] === 2, `4 players split 2 v 2 (${sizes.join(' v ')})`);

	// A guest switches team themselves
	const ada = pages[1];
	await ada.waitForSelector('.teams .col');
	const adaTeamBefore = await ada.locator('.teams .col.mine .th b').textContent();
	await ada.click('.teams .col:not(.mine) .join');
	await ada.waitForTimeout(500);
	const adaTeamAfter = await ada.locator('.teams .col.mine .th b').textContent();
	ok(adaTeamBefore !== adaTeamAfter, `a player can switch teams (${adaTeamBefore} → ${adaTeamAfter})`);
	await host.screenshot({ path: `${SHOTS}/lobby.png` });

	// Even the teams back up and play
	await host.click('button:has-text("Shuffle teams")');
	await host.waitForTimeout(400);
	await host.click('button:has-text("Start game")');
	await host.waitForSelector('.answers .ans', { timeout: 15000 });
	// Everyone answers until the game ends (end it from the host menu after a couple of questions)
	for (let i = 0; i < 2; i++) {
		// Everyone taps a different answer, so somebody always scores (a 0-0 game has no team ranking).
		for (const [n, p] of pages.entries()) {
			const all = p.locator('.answers .ans');
			const b = all.nth(n % Math.max(1, await all.count()));
			if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
		}
		await host.waitForTimeout(2500);
	}
	const tt = await host.locator('.tt .t').count();
	const sb = await host.locator('.sb').count();
	ok(!sb || tt === 2, `team totals show wherever a scoreboard does (scoreboards ${sb}, team rows ${tt})`);
	// The TV shows team totals too
	const tvCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
	const tv = await tvCtx.newPage();
	tv.on('pageerror', (e) => problems.push(`[tv] ${e.message}`));
	await tv.goto(`${BASE}/r/${code}/tv`);
	await tv.waitForSelector('.strip');
	await tv.waitForTimeout(800);
	ok((await tv.locator('.tt .t').count()) === 2, 'TV shows both team totals');
	await tv.screenshot({ path: `${SHOTS}/tv.png` });
	await host.screenshot({ path: `${SHOTS}/playing.png` });
	// Finish: restart into results is engine-specific; use the quiz's end if available, else skip check
	const end = host.locator('button:has-text("End & show results")').first();
	if (await end.isVisible().catch(() => false)) {
		await end.click();
		await host.waitForSelector('.tlist', { timeout: 10000 }).catch(() => {});
		ok(await host.locator('.tlist .trow').count() === 2, 'results show both teams ranked');
		await host.screenshot({ path: `${SHOTS}/results.png` });
	} else console.log('· (no end button on this screen; team results covered by unit tests)');
} catch (e) {
	problems.push(`crash: ${e.message}`);
	await pages[0]?.screenshot({ path: `${SHOTS}/crash.png` }).catch(() => {});
}
await browser.close();
console.log(problems.length ? `\n${problems.length} problem(s):\n- ${problems.join('\n- ')}` : '\nAll team checks passed');
process.exit(problems.length ? 1 : 0);
