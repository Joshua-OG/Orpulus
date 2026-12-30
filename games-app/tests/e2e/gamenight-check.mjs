// Game Night scoreboard + "Back to your game": two players finish games over real sockets, then
// browsers check the lobby/TV scoreboard and the home page's rejoin link.
// Usage (after all-games.mjs has created the admin): BASE_URL=http://localhost:3100 node tests/e2e/gamenight-check.mjs
import { createRequire } from 'node:module';
import { io } from 'socket.io-client';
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
async function until(fn, ms = 5000) {
	for (let t = 0; t < ms; t += 50) {
		if (fn()) return true;
		await wait(50);
	}
	return false;
}

let browser;
const socks = [];
try {
	const login = await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE }, body: JSON.stringify({ username: 'josh', password: 'supersecret1' }) });
	const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
	ok(login.ok, 'host signs in');

	const host = client({ extraHeaders: { cookie } });
	const guest = client({ auth: { guestId: 'gamenightguest01', guestName: 'Nova', guestAvatar: '🦉' } });
	socks.push(host, guest);
	const made = await host.call('room:create', { gameId: 'tic-tac-toe' });
	ok(made.ok && /^[A-Z]{4}$/.test(made.code), `room opened (${made.code})`);
	const code = made.code;
	ok((await guest.call('room:join', { code, name: 'Nova' })).ok, 'guest joins');

	// Play one game of tic-tac-toe: whoever is seat 0 takes the top row.
	async function playOne(label) {
		ok((await host.call('room:host', { type: 'start' })).ok, `${label}: game starts`);
		await until(() => host.last?.status === 'playing' && host.last.view?.seats);
		const seats = host.last.view.seats;
		const by = (id) => (id === host.last.me ? host : guest);
		const moves = [[0, 0], [1, 3], [0, 1], [1, 4], [0, 2]];
		for (const [seat, index] of moves) {
			const r = await by(seats[seat]).call('room:action', { type: 'move', index });
			if (!r.ok) ok(false, `${label}: move ${index} refused (${r.error})`);
		}
		await until(() => host.last?.results);
		return seats[0];
	}
	const w1 = await playOne('game 1');
	ok(await until(() => host.last?.night?.games === 1), 'scoreboard counts the first game');
	const s1 = host.last.night.standings;
	ok(s1[0].id === w1 && s1[0].points === 3 && s1[1].points === 0, `winner 3 pts, loser 0 (${s1.map((s) => `${s.name}:${s.points}`).join(', ')})`);

	await host.call('room:host', { type: 'lobby' });
	const w2 = await playOne('game 2');
	ok(await until(() => guest.last?.night?.games === 2), 'second game added, guest sees it too');
	const total = Object.fromEntries(guest.last.night.standings.map((s) => [s.id, s.points]));
	const expect = (id) => (id === w1 ? 3 : 0) + (id === w2 ? 3 : 0);
	ok(Object.entries(total).every(([id, p]) => p === expect(id)), `running totals add up (${JSON.stringify(total)})`);

	// The AI-app summary includes it
	const peek = await (await fetch(`${BASE}/api/rooms/${code}`)).json();
	ok(peek.open && peek.gameId === 'tic-tac-toe' && peek.players === 2 && !('night' in peek), 'room check says open, without names or scores');
	ok((await (await fetch(`${BASE}/api/rooms/ZZZZ`)).json()).open === false, 'unknown room is not open');

	// Browsers: the lobby + TV show the scoreboard, and the home page offers the way back.
	await host.call('room:host', { type: 'lobby' });
	browser = await chromium.launch();
	const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
	// Tic-tac-toe seats two, so the phone takes over Nova's seat (same guest id) instead of joining as a third.
	await ctx.addInitScript(() => localStorage.setItem('gjl_guest', JSON.stringify({ guestId: 'gamenightguest01', name: 'Nova', avatar: '🦉' })));
	const p = await ctx.newPage();
	p.on('pageerror', (e) => problems.push(`[phone] ${e.message}`));
	await p.goto(`${BASE}/r/${code}`);
	await p.waitForSelector('text=Game Night', { timeout: 8000 }).catch(() => {});
	ok(await p.locator('.night').first().isVisible(), 'lobby shows the Game Night scoreboard');
	ok(await p.locator('button[aria-pressed]').first().isVisible(), 'room bar has a sound switch');
	await p.goto(`${BASE}/`);
	const back = p.locator('a.backroom');
	await back.waitFor({ timeout: 6000 }).catch(() => {});
	ok(await back.isVisible(), 'home page offers "Back to your game"');
	ok((await back.textContent({ timeout: 2000 }).catch(() => ''))?.includes(code), 'rejoin link names the room');
	await back.click();
	await p.waitForURL(new RegExp(`/r/${code}$`));
	await p.waitForSelector('.night', { timeout: 8000 }).catch(() => {});
	ok(await p.locator('.night').first().isVisible(), 'rejoined straight back into the lobby');
	// Phone room bar: Leave lives in the ⋯ menu and asks once before leaving.
	ok(await p.locator('button[aria-label="Room menu"]').isVisible(), 'phone room bar folds tools into a ⋯ menu');
	ok(!(await p.locator('button:has-text("Show on TV")').isVisible()), 'phone room bar: menu items hidden until ⋯ is tapped');
	await p.click('button[aria-label="Room menu"]');
	await p.click('.tools button:has-text("Leave")');
	ok(p.url().endsWith(`/r/${code}`), 'Leave asks for confirmation first');
	await p.click('button:has-text("Yes, leave")');
	await p.waitForURL((u) => u.pathname === '/');
	await wait(800);
	ok(!(await p.locator('a.backroom').isVisible()), 'after Leave, no rejoin link');

	const tv = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
	tv.on('pageerror', (e) => problems.push(`[tv] ${e.message}`));
	await tv.goto(`${BASE}/r/${code}/tv`);
	await tv.waitForSelector('.tvnight .night', { timeout: 8000 }).catch(() => {});
	ok(await tv.locator('.tvnight .night').isVisible(), 'TV lobby shows the scoreboard');
	ok(!(await tv.locator('.tvnight').textContent()).includes('(you)'), 'TV scoreboard is neutral');

	await host.call('room:host', { type: 'resetNight' });
	ok(await until(() => host.last && host.last.night === null), 'host can reset the night');
} catch (e) {
	problems.push(`crash: ${e.stack || e.message}`);
} finally {
	for (const s of socks) s.close();
	await browser?.close();
}
console.log(problems.length ? `\n${problems.length} problem(s):\n- ${problems.join('\n- ')}` : '\nAll game night checks passed');
process.exit(problems.length ? 1 : 0);
