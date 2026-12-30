// Pass-and-play: three people share one phone for Imposter while a TV watches.
// Usage (after all-games.mjs has created the admin): BASE_URL=http://localhost:3100 node tests/e2e/pass-play.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const SHOTS = process.env.SHOTS || 'test-results/pass';
mkdirSync(SHOTS, { recursive: true });
const problems = [];
const ok = (cond, msg) => {
	console.log(cond ? '✓' : '✗', msg);
	if (!cond) problems.push(msg);
};
const browser = await chromium.launch();
const errs = (page, who) => page.on('pageerror', (e) => problems.push(`[${who}] pageerror: ${e.message}`));

let phone, tv;
try {
	const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
	phone = await ctx.newPage();
	errs(phone, 'phone');
	await phone.goto(`${BASE}/login`);
	await phone.fill('#u', 'josh');
	await phone.fill('#p', 'supersecret1');
	await phone.click('button:has-text("Sign in")');
	await phone.waitForURL((u) => !u.pathname.startsWith('/login'));

	await phone.goto(`${BASE}/play/imposter`);
	await phone.click('button:has-text("Create room")');
	await phone.waitForURL(/\/r\/[A-Z]{4}$/);
	const code = phone.url().split('/').pop();

	// Add two more players on the same phone
	await phone.click('button:has-text("Add player")');
	for (const n of ['Ann', 'Ben']) {
		await phone.fill('input[placeholder="Player name"]', n);
		await phone.click(`button:has-text("Add ${n}")`);
		await phone.waitForSelector(`.plist >> text=${n}`);
	}
	ok((await phone.locator('.plist >> text=/on .*device/').count()) === 2, 'lobby marks both as sharing the phone');
	await phone.screenshot({ path: `${SHOTS}/lobby.png`, fullPage: true });

	// The living-room TV
	const tvCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
	tv = await tvCtx.newPage();
	errs(tv, 'tv');
	await tv.goto(`${BASE}/r/${code}/tv`);
	await tv.waitForSelector('text=Ann');

	await phone.click('button:has-text("Start game")');
	await phone.waitForSelector('.seatbar');
	ok((await phone.locator('.seatbar .seat').count()) === 3, 'seat bar shows the three players on this phone');

	// Each player peeks at their own card, readies up, and passes the phone on.
	const cards = {};
	for (let i = 0; i < 3; i++) {
		const holder = (await phone.locator('.seat.on .nm').textContent()).trim();
		await phone.click('.card3d');
		await phone.waitForTimeout(700);
		cards[holder] = (await phone.locator('.face.back').innerText()).replace(/\s+/g, ' ').trim();
		await phone.click(`button:has-text("I'm ready")`);
		await phone.waitForTimeout(300);
		if (i < 2) {
			await phone.click('.seatbar button:has-text("Pass to")');
			await phone.waitForSelector('.curtain');
			ok(!(await phone.locator('.face.back').isVisible().catch(() => false)) || (await phone.locator('.curtain').isVisible()), `curtain covers ${holder}'s screen`);
			if (i === 0) await phone.screenshot({ path: `${SHOTS}/curtain.png` });
			await phone.click('.curtain button.primary');
			await phone.waitForSelector('.curtain', { state: 'detached' });
		}
	}
	const texts = Object.values(cards);
	ok(Object.keys(cards).length === 3, `three different players held the phone (${Object.keys(cards).join(', ')})`);
	ok(texts.filter((t) => t.includes('IMPOSTER')).length === 1, 'exactly one of them is the imposter');
	const words = texts.filter((t) => !t.includes('IMPOSTER')).map((t) => t.match(/secret word is (.+?) One/)?.[1]);
	ok(words.length === 2 && words[0] && words[0] === words[1], `the crew share the same word (${words.join(' / ')})`);

	// Clue phase: whoever speaks first gets the phone (curtain if it isn't the current holder)
	await phone.waitForSelector('text=/Clues/');
	await phone.waitForTimeout(500);
	if (await phone.locator('.curtain').count()) {
		ok(true, 'turn moved to another seat → pass-the-phone curtain came up by itself');
		await phone.click('.curtain button.primary');
		await phone.waitForSelector('.curtain', { state: 'detached' });
	}
	ok(await phone.locator("text=It's your turn").isVisible(), 'the speaker is holding the phone');

	// TV status strip
	await tv.waitForSelector('.strip');
	ok((await tv.locator('.strip .p').count()) === 3, 'TV status strip lists all three players');
	ok(await tv.locator('.strip .turn').isVisible(), 'TV shows whose turn it is');
	ok(await tv.locator('.strip img[alt="Scan to join"]').isVisible(), 'TV shows a join QR');
	const tvText = await tv.locator('body').innerText();
	ok(!words[0] || !tvText.includes(words[0]), 'TV never shows the secret word');
	await tv.screenshot({ path: `${SHOTS}/tv.png` });

	// Give all clues: Done → curtain → next speaker, until voting
	for (let i = 0; i < 10; i++) {
		if (await phone.locator('text=/Discuss|Vote/').first().isVisible().catch(() => false)) break;
		if (await phone.locator('.curtain').count()) {
			await phone.click('.curtain button.primary');
			await phone.waitForSelector('.curtain', { state: 'detached' });
		}
		const done = phone.locator('button:has-text("✅ Done")');
		if (await done.isVisible().catch(() => false)) await done.click();
		await phone.waitForTimeout(600);
	}
	ok(await phone.locator('text=/Discuss|Vote/').first().isVisible(), 'all three gave clues from one phone');
	await phone.screenshot({ path: `${SHOTS}/after-clues.png` });
} catch (e) {
	problems.push(`crash: ${e.message}`);
	await phone?.screenshot({ path: `${SHOTS}/crash-phone.png` }).catch(() => {});
	await tv?.screenshot({ path: `${SHOTS}/crash-tv.png` }).catch(() => {});
}
await browser.close();
console.log(problems.length ? `\n${problems.length} problem(s):\n- ${problems.join('\n- ')}` : '\nAll pass-and-play checks passed');
process.exit(problems.length ? 1 : 0);
