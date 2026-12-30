// Layout + animation checks across phone, landscape phone, tablet and TV sizes.
// Usage (after all-games.mjs has created the admin): BASE_URL=http://localhost:3100 node tests/e2e/ui-check.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const SHOTS = process.env.SHOTS || 'test-results/ui';
mkdirSync(SHOTS, { recursive: true });

const SIZES = {
	phone: { width: 390, height: 844, isMobile: true, hasTouch: true },
	landscape: { width: 844, height: 390, isMobile: true, hasTouch: true },
	tablet: { width: 820, height: 1180, isMobile: true, hasTouch: true },
	tv: { width: 1920, height: 1080 }
};
const problems = [];
const ok = (cond, msg) => {
	console.log(cond ? '✓' : '✗', msg);
	if (!cond) problems.push(msg);
};
const browser = await chromium.launch();
const errs = (page, who) => {
	page.on('pageerror', (e) => problems.push(`[${who}] pageerror: ${e.message}`));
	page.on('dialog', (d) => d.accept());
};
async function noSideScroll(page, label) {
	const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
	ok(sw <= iw + 1, `${label}: no sideways scrolling (${sw} ≤ ${iw})`);
}

try {
	// Host (signed in) on a desktop browser
	const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
	const host = await hostCtx.newPage();
	errs(host, 'host');
	await host.goto(`${BASE}/login`);
	if (await host.locator('#u').count()) {
		await host.fill('#u', 'josh');
		await host.fill('#p', 'supersecret1');
		await host.click('button:has-text("Sign in")');
		await host.waitForURL((u) => !u.pathname.startsWith('/login'));
	}

	// 1. Library at every size
	for (const [name, size] of Object.entries(SIZES)) {
		const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, isMobile: size.isMobile, hasTouch: size.hasTouch });
		const p = await ctx.newPage();
		errs(p, `library-${name}`);
		await p.goto(BASE);
		await p.waitForTimeout(900);
		await noSideScroll(p, `library ${name}`);
		const tabs = await p.locator('nav.tabbar').isVisible();
		ok(name === 'phone' || name === 'tablet' ? tabs : !tabs, `library ${name}: phone tab bar ${tabs ? 'shown' : 'hidden'}`);
		await p.screenshot({ path: `${SHOTS}/library-${name}.png` });
		await ctx.close();
	}

	// 1b. Library tools: "/" focuses search, words narrow the list, Clear filters resets.
	{
		const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
		const p = await ctx.newPage();
		errs(p, 'library-tools');
		await p.goto(BASE);
		await p.waitForTimeout(600);
		const before = await p.locator('a.card').count();
		await p.keyboard.press('/');
		ok(await p.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Search games'), '"/" jumps to search');
		await p.keyboard.type('tic tac');
		await p.waitForTimeout(300);
		const after = await p.locator('a.card').count();
		ok(after >= 1 && after < before, `search narrows the library (${before} → ${after})`);
		await p.click('button:has-text("Clear filters")');
		await p.waitForTimeout(300);
		await p.evaluate(() => window.scrollTo(0, document.querySelector('#library').getBoundingClientRect().top + scrollY + 1500));
		await p.waitForTimeout(400);
		const tb = await p.locator('.toolbar').boundingBox();
		ok(tb && tb.y >= 0 && tb.y < 120, `search bar sticks at the top while scrolling (y=${Math.round(tb?.y)})`);
		await p.waitForTimeout(300);
		ok((await p.locator('a.card').count()) === before, 'Clear filters brings every game back');
		// Room-code tiles: letters only, uppercased.
		await p.goto(`${BASE}/join`);
		await p.locator('#code').fill('');
		await p.locator('#code').pressSequentially('a1b');
		ok((await p.locator('.tile.filled').allInnerTexts()).join('') === 'AB', 'code tiles keep letters only, in capitals');
		// Game page: sticky Play button appears once the start panel scrolls away.
		await p.goto(`${BASE}/play/snake`).catch(() => {});
		await p.waitForTimeout(500);
		if (await p.locator('button:has-text("Play now")').count()) {
			await p.evaluate(() => window.scrollTo(0, 0));
			await p.waitForTimeout(400);
			const sticky = await p.locator('.stickycta').isVisible().catch(() => false);
			const pb = await p.locator('.panel.stack button:has-text("Play now")').boundingBox();
			const panelOn = !!pb && pb.y + pb.height <= 844 && pb.y >= 0;
			ok(sticky || panelOn, 'game page: a Play button is always reachable on a phone');
		}
		await ctx.close();
	}

	// 2. Tic-Tac-Toe room: lobby on a phone (sticky Start), then the board on every size
	await host.goto(`${BASE}/play/tic-tac-toe`);
	await host.click('button:has-text("Create room")');
	await host.waitForURL(/\/r\/[A-Z]{4}$/);
	const code = host.url().split('/').pop();

	const guestCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
	const guest = await guestCtx.newPage();
	errs(guest, 'guest');
	await guest.goto(`${BASE}/r/${code}`);
	await guest.fill('#nm', 'Phone');
	await guest.click('button:has-text("Join game")');
	await host.waitForSelector('text=Phone');
	await guest.waitForTimeout(600);
	await noSideScroll(guest, 'lobby phone');
	const waitBox = await guest.locator('.startbox').boundingBox();
	ok(waitBox && waitBox.y + waitBox.height <= 844 + 1, `lobby phone: start/waiting bar is on screen (bottom at ${waitBox && Math.round(waitBox.y + waitBox.height)})`);
	await guest.screenshot({ path: `${SHOTS}/lobby-phone.png` });

	// Host's lobby on a phone-sized window: Start must be reachable without scrolling
	await host.setViewportSize({ width: 390, height: 844 });
	await host.waitForTimeout(400);
	const startBox = await host.locator('button:has-text("Start game")').boundingBox();
	ok(startBox && startBox.y + startBox.height <= 844 + 1, `lobby phone (host): Start button visible without scrolling`);
	await host.screenshot({ path: `${SHOTS}/lobby-host-phone.png` });
	await host.setViewportSize({ width: 1280, height: 860 });
	ok(await host.locator('button:has-text("Start game").glow-pulse').count() === 1, 'lobby: Start glows once enough players are in');

	await host.click('button:has-text("Start game")');
	await guest.waitForSelector('.grid3');
	await guest.waitForTimeout(500);
	for (const [name, size] of Object.entries(SIZES)) {
		await guest.setViewportSize({ width: size.width, height: size.height });
		await guest.waitForTimeout(350);
		await noSideScroll(guest, `tic-tac-toe ${name}`);
		const b = await guest.locator('.grid3').boundingBox();
		ok(b && b.height <= size.height * 0.75 + 1, `tic-tac-toe ${name}: board fits the screen height (${Math.round(b?.height)} of ${size.height})`);
		await guest.screenshot({ path: `${SHOTS}/ttt-${name}.png` });
	}
	await guest.setViewportSize({ width: 390, height: 844 });

	// Play a move and check the "sending" marker clears
	const mover = (await host.locator('.grid3 .cell:not([disabled])').count()) ? host : guest;
	await mover.locator('.grid3 .cell:not([disabled])').first().click();
	await mover.waitForTimeout(400);
	ok((await mover.locator('[data-pending]').count()) === 0, 'tap feedback: no control left stuck in "sending" state');
	ok((await mover.locator('.grid3 .cell span').count()) === 1, 'tic-tac-toe: the move shows up');

	// TV view of the board
	const tvCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
	const tv = await tvCtx.newPage();
	errs(tv, 'tv');
	await tv.goto(`${BASE}/r/${code}/tv`);
	await tv.waitForSelector('.grid3');
	await tv.waitForTimeout(700);
	await tv.screenshot({ path: `${SHOTS}/ttt-tv-view.png` });

	// End the game → results with confetti
	await host.click('button:has-text("End & show results")');
	await guest.waitForSelector('.podium');
	await guest.waitForTimeout(900);
	ok((await guest.locator('canvas.fx-confetti').count()) >= 1, 'results: confetti fires');
	await guest.waitForTimeout(1200);
	const meCount = await guest.locator('.pod.me, .rrow.me').count();
	const you = await guest.locator('.you').textContent().catch(() => '');
	ok(meCount === 1 && /You (won|came)/.test(you || ''), `results: your own place is highlighted (${meCount} marked, banner "${you}")`);
	await guest.screenshot({ path: `${SHOTS}/results-phone.png` });
	await tv.waitForTimeout(800);
	await tv.screenshot({ path: `${SHOTS}/results-tv.png` });
	await guest.waitForTimeout(3500);
	ok((await guest.locator('canvas.fx-confetti').count()) === 0, 'results: confetti cleans itself up');

	// 3. Chess board on a landscape phone (largest board)
	await host.goto(`${BASE}/play/chess`);
	await host.click('button:has-text("Create room")');
	await host.waitForURL(/\/r\/[A-Z]{4}$/);
	const code2 = host.url().split('/').pop();
	// Over plain HTTP (not localhost) a returning guest must keep their name and id.
	const prof = JSON.parse((await guest.evaluate(() => localStorage.getItem('gjl_guest'))) || '{}');
	ok(!!prof.guestId && prof.name === 'Phone', `guest profile survives on plain HTTP (id ${prof.guestId ? 'set' : 'MISSING'}, name ${prof.name})`);
	await guest.goto(`${BASE}/r/${code2}`);
	await guest.waitForTimeout(1200);
	const again = await guest.locator('#nm').count();
	ok(!again, 'returning guest joins the next room without retyping their name');
	if (again) {
		await guest.fill('#nm', 'Phone');
		await guest.click('button:has-text("Join game")');
	}
	await host.waitForSelector('.prow >> text=Phone');
	await host.click('button:has-text("Start game")');
	await guest.setViewportSize({ width: 844, height: 390 });
	await guest.waitForSelector('.board');
	await guest.waitForTimeout(500);
	const cb = await guest.locator('.board').boundingBox();
	ok(cb && cb.height <= 390 * 0.75 + 12, `chess landscape: board fits the screen height (${Math.round(cb?.height)} of 390)`);
	await noSideScroll(guest, 'chess landscape');
	await guest.screenshot({ path: `${SHOTS}/chess-landscape.png` });

	// 4. Reduced motion: the aurora and confetti switch off
	const rmCtx = await browser.newContext({ reducedMotion: 'reduce' });
	const rm = await rmCtx.newPage();
	await rm.goto(BASE);
	const anim = await rm.evaluate(() => getComputedStyle(document.body, '::before').animationName);
	ok(anim === 'none', `reduced motion: background animation off (${anim})`);
} catch (e) {
	problems.push('crashed: ' + e.message.split('\n')[0]);
	console.log('✗ crashed:', e.message.split('\n')[0]);
	let n = 0;
	for (const pg of browser.contexts().flatMap((c) => c.pages())) {
		await pg.screenshot({ path: `${SHOTS}/CRASH-${n++}.png` }).catch(() => {});
		console.log(`  page ${n - 1}: ${pg.url()}`);
	}
} finally {
	await browser.close();
}
if (problems.length) {
	console.error(`\n${problems.length} problem(s):\n` + problems.join('\n'));
	process.exit(1);
}
console.log('\nUI checks passed.');
