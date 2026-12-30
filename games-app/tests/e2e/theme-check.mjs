// Themed animations: the room, TV and game pages wear the game's theme, the background simulation
// runs, the start intro plays, the ✨ switch turns it all off (and remembers), and nothing errors.
// Usage (after all-games.mjs has created the admin): BASE_URL=http://localhost:3100 node tests/e2e/theme-check.mjs
import { createRequire } from 'node:module';
import { io } from 'socket.io-client';
import { themeFor } from '../../src/lib/games/themes.js';
import { CATALOG_BY_ID } from '../../src/lib/games/catalog.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const problems = [];
const ok = (cond, msg) => {
	console.log(cond ? '✓' : '✗', msg);
	if (!cond) problems.push(msg);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function client(opts) {
	const s = io(BASE, { path: '/socket.io', transports: ['websocket'], ...opts });
	s.last = null;
	s.on('room:update', (d) => (s.last = d));
	s.call = (ev, payload = {}) => new Promise((res) => s.timeout(5000).emit(ev, payload, (err, r) => res(err ? { ok: false, error: String(err) } : r)));
	return s;
}

let browser;
const socks = [];
try {
	const login = await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE }, body: JSON.stringify({ username: 'josh', password: 'supersecret1' }) });
	const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
	const host = client({ extraHeaders: { cookie } });
	const guest = client({ auth: { guestId: 'themeguest00001', guestName: 'Iris', guestAvatar: '🦊' } });
	socks.push(host, guest);
	const made = await host.call('room:create', { gameId: 'tic-tac-toe' });
	ok(made.ok, `room opened (${made.code})`);
	const code = made.code;
	ok((await guest.call('room:join', { code, name: 'Iris' })).ok, 'guest joins');
	const want = themeFor(CATALOG_BY_ID['tic-tac-toe']).key;

	browser = await chromium.launch();
	const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
	await ctx.addInitScript(() => localStorage.setItem('gjl_guest', JSON.stringify({ guestId: 'themeguest00001', name: 'Iris', avatar: '🦊' })));
	const p = await ctx.newPage();
	p.on('pageerror', (e) => problems.push(`[phone] ${e.message}`));
	await p.goto(`${BASE}/r/${code}`);
	await p.waitForSelector('canvas.scene.show', { timeout: 8000 }).catch(() => {});
	ok((await p.getAttribute('html', 'data-theme')) === want, `room page wears the game's theme (${want})`);
	ok(await p.locator('canvas.scene.show').count() === 1, 'background simulation is running');
	const accent = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
	ok(accent.toLowerCase() === themeFor(CATALOG_BY_ID['tic-tac-toe']).colors[0].toLowerCase(), `accent colour follows the theme (${accent})`);

	// The game starts: the themed intro plays.
	await host.call('room:host', { type: 'start' });
	const intro = await p.waitForSelector('button.intro', { timeout: 4000 }).catch(() => null);
	ok(!!intro, 'start intro plays on the phone');
	if (intro) ok((await intro.getAttribute('data-intro')) === themeFor(CATALOG_BY_ID['tic-tac-toe']).intro, 'intro uses the theme animation');
	await p.waitForSelector('button.intro', { state: 'detached', timeout: 4000 }).catch(() => {});
	ok(!(await p.locator('button.intro').count()), 'intro gets out of the way');

	// ✨ switch: off stops the simulation and is remembered.
	await p.click('button[aria-label="Room menu"]'); // phones: ✨ lives in the ⋯ menu
	await p.click('button[aria-label="Themed effects"]');
	await wait(400);
	ok((await p.getAttribute('html', 'data-fx')) === 'off', 'effects switch turns effects off');
	ok(!(await p.locator('canvas.scene.show').count()), 'background stops when effects are off');
	await p.reload();
	await wait(1500);
	ok(!(await p.locator('canvas.scene.show').count()) && (await p.getAttribute('button[aria-label="Themed effects"]', 'aria-pressed')) === 'false', 'off is remembered after reload');
	await p.click('button[aria-label="Room menu"]'); // phones: ✨ lives in the ⋯ menu
	await p.click('button[aria-label="Themed effects"]');
	await p.waitForSelector('canvas.scene.show', { timeout: 4000 }).catch(() => {});
	ok(await p.locator('canvas.scene.show').count() === 1, 'turning it back on restarts the background');

	// Leaving the room puts the site's own look back.
	await p.goto(`${BASE}/`);
	await wait(500);
	ok(!(await p.getAttribute('html', 'data-theme')), 'home page drops the game theme');

	// A game page and a different game wear their own theme.
	const other = ['imposter', 'trivia', 'never-have-i-ever'].map((id) => CATALOG_BY_ID[id]).find((g) => g && themeFor(g).key !== want);
	if (other) {
		await p.goto(`${BASE}/play/${other.id}`);
		await p.waitForSelector('canvas.scene', { timeout: 6000 }).catch(() => {});
		ok((await p.getAttribute('html', 'data-theme')) === themeFor(other).key, `${other.name} page has its own theme (${themeFor(other).key})`);
	}

	// TV
	const tv = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
	tv.on('pageerror', (e) => problems.push(`[tv] ${e.message}`));
	await tv.goto(`${BASE}/r/${code}/tv`);
	await tv.waitForSelector('canvas.scene.tv.show', { timeout: 8000 }).catch(() => {});
	ok(await tv.locator('canvas.scene.tv.show').count() === 1, 'TV runs the themed background');
	ok((await tv.getAttribute('html', 'data-theme')) === want, 'TV wears the theme');
	await host.call('room:host', { type: 'lobby' });
	await wait(500);
	await host.call('room:host', { type: 'start' });
	ok(!!(await tv.waitForSelector('button.intro.tv', { timeout: 4000 }).catch(() => null)), 'TV plays the start intro');
	await wait(2500);
} catch (e) {
	problems.push(`crash: ${e.stack || e.message}`);
} finally {
	for (const s of socks) s.close();
	await browser?.close();
}
console.log(problems.length ? `\n${problems.length} problem(s):\n- ${problems.join('\n- ')}` : '\nAll theme checks passed');
process.exit(problems.length ? 1 : 0);
