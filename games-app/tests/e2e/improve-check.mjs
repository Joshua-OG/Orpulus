// Library, game families, "Surprise me", host hand-over and recap endings, on phone and desktop.
// Usage (fresh DATA_DIR, HOST_GRACE_MS=4000): BASE_URL=http://localhost:3000 node tests/e2e/improve-check.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const SHOTS = process.env.SHOTS || 'test-results/improve';
mkdirSync(SHOTS, { recursive: true });
const problems = [];
const ok = (c, m) => { console.log(c ? '✓' : '✗', m); if (!c) problems.push(m); };
const browser = await chromium.launch();
const phoneOpts = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const watch = (p, who) => { p.on('pageerror', (e) => problems.push(`[${who}] ${e.message}`)); return p; };
const shot = (p, n) => p.screenshot({ path: `${SHOTS}/${n}.png` });

async function library(host) {
	const p = watch(await (await browser.newContext(phoneOpts)).newPage(), 'phone');
	await p.goto(BASE);
	await p.waitForTimeout(900);
	const h = await p.evaluate(() => document.documentElement.scrollHeight);
	ok(h < 12000, `phone library is a sensible length (${h}px, was 28142px)`);
	await shot(p, 'home-phone');
	await p.locator('.cat-head').first().scrollIntoViewIfNeeded();
	await p.waitForTimeout(500);
	await shot(p, 'library-phone');
	const n = await p.locator('#library a.card:visible').count();
	await p.locator('button:has-text("Show all")').first().click();
	ok((await p.locator('#library a.card:visible').count()) > n, 'Show all opens a category');
	ok((await p.locator('#library a.card h3', { hasText: /^Would You Rather/ }).count()) === 2, 'Would You Rather: one card in Party, one in Couples');
	// Surprise me
	await p.evaluate(() => scrollTo(0, 0));
	await p.click('button:has-text("Surprise me")');
	await p.waitForTimeout(500);
	ok(await p.locator('.reel.rolling').count() === 1, 'Surprise me rolls');
	await shot(p, 'surprise-rolling');
	await p.waitForSelector('.reel.landed', { timeout: 8000 });
	const name = await p.locator('.reel .t b').textContent();
	await p.waitForTimeout(300);
	await shot(p, 'surprise-landed');
	await p.click('.reel a:has-text("Play it")');
	await p.waitForSelector('h1');
	ok((await p.locator('h1').textContent()) === name, `lands on a game you can open (${name})`);
	// Filters survive Back
	await p.goto(BASE);
	await p.fill('.search', 'imposter');
	await p.waitForTimeout(300);
	ok((await p.locator('#library a.card').count()) === 2, 'search lists every version by name');
	await p.locator('#library a.card').first().click();
	await p.waitForSelector('.versions');
	await p.waitForTimeout(600);
	await shot(p, 'versions-phone');
	await p.locator('.versions a:has-text("After Dark")').click();
	await p.waitForFunction(() => document.querySelector('h1')?.textContent.includes('After Dark'));
	await p.goBack();
	await p.waitForSelector('.search');
	ok((await p.inputValue('.search')) === 'imposter', 'Back keeps your search');
	// Crowd is remembered
	await p.goto(BASE);
	await p.waitForTimeout(500);
	await p.click('button[aria-label="One more"]');
	await p.reload();
	await p.waitForTimeout(500);
	ok(/5/.test(await p.locator('.stepper span').textContent()), 'group size is remembered');
	for (const u of ['', 'leaderboard', 'play/wyr-party', 'join']) {
		await p.goto(`${BASE}/${u}`);
		await p.waitForTimeout(500);
		const [sw, iw] = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
		ok(sw <= 391 && iw <= 391, `/${u}: no sideways scrolling on a phone (${sw}/${iw})`);
	}
	await host.goto(BASE);
	await host.waitForTimeout(1200);
	await shot(host, 'home-desktop');
	// Favorite button isn't inside the link and doesn't navigate
	await host.locator('#library .fav').first().click();
	ok(host.url().replace(/\/$/, '') === BASE && (await host.locator('.fav[aria-pressed="true"]').count()) === 1, 'favorite star works without opening the game');
}

async function privacy(host) {
	await host.evaluate(() => fetch('/api/stats', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ gameId: 'strip-trivia' }) }));
	const guest = await (await browser.newContext()).newPage();
	await guest.goto(`${BASE}/join`);
	const s = await guest.evaluate(async () => JSON.stringify([await (await fetch('/api/stats')).json(), await (await fetch('/api/stats?game=strip-trivia')).json()]));
	ok(!s.includes('strip-trivia'), 'signed-out visitors never see PIN-locked games in the stats');
	const me = await host.evaluate(async () => JSON.stringify(await (await fetch('/api/stats')).json()));
	ok(!me.includes('strip-trivia'), 'nor does a signed-in player until the PIN is entered');
}

async function room(host) {
	await host.goto(`${BASE}/play/deep-talk`);
	await host.click('button:has-text("Create room")');
	await host.waitForURL(/\/r\/[A-Z]{4}$/);
	const url = host.url();
	const g = watch(await (await browser.newContext(phoneOpts)).newPage(), 'guest');
	await g.goto(url);
	await g.fill('#nm', 'Sam');
	await g.click('button:has-text("Join game")');
	await host.waitForSelector('.prow >> text=Sam');
	// Short drop: host keeps the crown
	const start = 'button:has-text("Start game")';
	await host.goto('about:blank');
	await g.waitForTimeout(1500);
	ok((await g.locator(start).count()) === 0, 'host drops out briefly: guest is not made host');
	await host.goto(url);
	await host.waitForSelector(start);
	ok(true, 'host comes back as host');
	// Long absence: guest covers, then hands back
	await host.goto('about:blank');
	await g.waitForSelector(start, { timeout: 9000 });
	ok(true, 'host gone for long: the guest can carry on');
	await host.goto(url);
	await host.waitForSelector(start);
	await g.waitForTimeout(400);
	ok((await g.locator(start).count()) === 0, 'the original host gets the crown back on return');
	// Picker: search + queue
	await host.click('button:has-text("Change game")');
	await host.fill('input[aria-label="Search games to play"]', 'quiz');
	ok((await host.locator('.pickbtn').count()) >= 1, 'picker search finds games in any category');
	await host.locator('.pick:has-text("Quiz Night") .q').click();
	await g.waitForSelector('.next >> text=Quiz Night');
	ok(true, 'queued game shows as "Up next" for everyone');
	await host.waitForTimeout(400);
	await shot(host, 'picker');
	await host.click('button:has-text("Close")');
	// Play: cards are dealt, the end is a recap
	await host.click(start);
	await host.waitForSelector('.pile .game-card');
	await host.waitForTimeout(2200);
	await shot(host, 'deck-card');
	const first = await host.locator('.pile .game-card').textContent();
	await host.click('button:has-text("Next card")');
	await host.waitForTimeout(120);
	await shot(host, 'deck-dealing');
	await host.waitForTimeout(700);
	ok((await host.locator('.pile .game-card').textContent()) !== first, 'next card is dealt');
	await host.locator('.deck button:has-text("☰")').click();
	await host.click('button:has-text("End & show results")');
	await g.waitForSelector("text=That's a wrap!");
	ok((await g.locator('.podium').count()) === 0 && (await g.locator('text=You won').count()) === 0, 'Deep Talk ends with a recap: no podium, no "You won"');
	await host.waitForTimeout(1500);
	await shot(host, 'recap');
	const wins = await host.evaluate(async () => (await (await fetch('/api/stats')).json()).me.wins);
	ok(wins === 0, 'a talking game adds no wins to the leaderboard');
	await host.click('button:has-text("Next: ")');
	await g.waitForSelector('h2:has-text("Quiz Night")');
	ok((await g.locator('.next').count()) === 0, 'Next starts the queued game and empties the queue');
	// A dilemma: percentage bars
	await host.goto(`${BASE}/play/wyr-party`);
	await host.click('button:has-text("Create room")');
	await host.waitForURL((u) => /\/r\/[A-Z]{4}$/.test(u.pathname) && u.href !== url);
	await g.goto(host.url());
	await host.waitForSelector('.prow >> text=Sam');
	await host.click(start);
	await host.waitForSelector('.opt');
	await host.waitForTimeout(1900);
	await host.locator('.opt').first().click();
	await g.waitForTimeout(1900);
	await g.locator('.opt').first().click();
	await host.waitForSelector('.pct');
	await host.waitForTimeout(1000);
	const w = await host.locator('.opt').first().evaluate((e) => [parseFloat(getComputedStyle(e, '::after').width), e.clientWidth]);
	ok(w[0] > w[1] * 0.95, `the vote bar shows the split (${Math.round(w[0])} of ${w[1]}px for 100%)`);
	await shot(host, 'wyr');
	await host.locator('.deck button:has-text("☰")').click();
	await host.click('button:has-text("End & show results")');
	await host.waitForSelector('.ideas .btn');
	ok((await host.locator('.ideas .btn').count()) === 3, 'host gets three ideas for what to play next');
	ok((await g.locator('.ideas').count()) === 0, 'guests do not see host buttons');
}

try {
	const host = watch(await (await browser.newContext({ viewport: { width: 1280, height: 860 } })).newPage(), 'host');
	await host.goto(`${BASE}/register`);
	await host.fill('#u', 'josh');
	await host.fill('#d', 'Josh');
	await host.fill('#p', 'supersecret1');
	await host.check("text=I'm 18 or older");
	await host.click('button:has-text("Create account")');
	await host.waitForURL(/\/admin/);
	const only = process.argv[2];
	if (!only || only === 'library') { await library(host); await privacy(host); }
	if (!only || only === 'room') await room(host);
} catch (e) {
	problems.push('crashed: ' + e.message.split('\n')[0]);
	let i = 0;
	for (const pg of browser.contexts().flatMap((c) => c.pages())) await shot(pg, `CRASH-${i++}`).catch(() => {});
} finally {
	await browser.close();
}
if (problems.length) {
	console.error(`\n${problems.length} problem(s):\n` + problems.join('\n'));
	process.exit(1);
}
console.log('\nImprovement checks passed.');
