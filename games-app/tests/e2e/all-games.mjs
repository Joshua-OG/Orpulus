// Opens every game in a real browser and reports page errors.
// Local games: click "Play now". Room games: create a room, seat enough guests, start, wait.
// Usage (fresh data dir recommended): BASE_URL=http://localhost:3100 node tests/e2e/all-games.mjs [filter]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { CATALOG } from '../../src/lib/games/catalog.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const SHOTS = process.env.SHOTS || 'test-results/games';
const filter = process.argv[2]?.split(',');
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const failures = [];
let current = '';
const watch = (page, who) => {
	page.on('pageerror', (e) => failures.push(`${current} [${who}] pageerror: ${e.message}`));
	page.on('console', (m) => {
		if (m.type() !== 'error') return;
		const t = m.text();
		if (/favicon|Failed to load resource|getUserMedia|NotAllowedError|AudioContext/i.test(t)) return;
		failures.push(`${current} [${who}] console: ${t}`);
	});
};
try {
	const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
	const host = await hostCtx.newPage();
	watch(host, 'host');
	await host.goto(`${BASE}/register`);
	if (await host.locator('#u').count()) {
		await host.fill('#u', 'josh');
		await host.fill('#d', 'Josh');
		await host.fill('#p', 'supersecret1');
		await host.check("text=I'm 18 or older");
		await host.click('button:has-text("Create account")');
		await host.waitForURL(/\/admin|\/$/);
	}
	// Unlock intimate games for this session (sets PIN 1234 on a fresh server, unlocks otherwise)
	await host.evaluate(async () => {
		const post = (b) => fetch('/api/pin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
		if (!(await post({ action: 'set', pin: '1234' })).ok) await post({ action: 'unlock', pin: '1234' });
	});
	const guests = [];
	for (let i = 0; i < 6; i++) {
		const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
		const p = await ctx.newPage();
		watch(p, 'guest' + i);
		guests.push(p);
	}
	// SHARD=1/3 runs every third game, so shards can run side by side (each against its own server).
	const [shard, shards] = (process.env.SHARD || '1/1').split('/').map(Number);
	const games = CATALOG.filter((g) => g.kind !== 'tool' && (!filter || filter.some((f) => g.id.includes(f)))).filter((_, i) => i % shards === shard - 1);
	for (const g of games) {
		current = g.id;
		const before = failures.length;
		try {
			await host.goto(`${BASE}/play/${g.id}`);
			if (g.kind === 'local') {
				await host.click('button:has-text("Play now")', { timeout: 5000 });
				await host.waitForTimeout(1200);
				// poke the first obvious button to exercise a bit of logic
				const b = host.locator('.container button.primary').first();
				if (await b.count()) await b.click({ timeout: 1500 }).catch(() => {});
				await host.waitForTimeout(600);
			} else {
				await host.click('button:has-text("Create room")', { timeout: 5000 });
				await host.waitForURL(/\/r\/[A-Z]{4}$/, { timeout: 8000 });
				const code = host.url().split('/').pop();
				const need = Math.min(guests.length, Math.max(0, g.players[0] - 1));
				for (let i = 0; i < need; i++) {
					const p = guests[i];
					await p.goto(`${BASE}/r/${code}`);
					const nm = p.locator('#nm');
					await nm.waitFor({ timeout: 4000 }).catch(() => {});
					if (await nm.count()) {
						await nm.fill('Guest' + i);
						const age = p.locator("text=I'm 18+");
						if (await age.count()) await age.check();
						await p.click('button:has-text("Join game")');
					}
					const ok18 = p.locator("button:has-text(\"I'm 18+, let me in\")");
					if (await ok18.count()) await ok18.click();
					await host.waitForSelector(`text=Guest${i}`, { timeout: 5000 });
				}
				await host.click('button:has-text("Start game")', { timeout: 5000 });
				await host.waitForTimeout(1500);
				for (let i = 0; i < need; i++) await guests[i].waitForTimeout(100);
				await host.screenshot({ path: `${SHOTS}/${g.id}.png` });
				for (let i = 0; i < need; i++) await guests[i].goto('about:blank');
			}
			console.log(failures.length > before ? '✗' : '✓', g.id);
		} catch (e) {
			failures.push(`${g.id}: ${e.message.split('\n')[0]}`);
			console.log('✗', g.id, e.message.split('\n')[0]);
			await host.screenshot({ path: `${SHOTS}/${g.id}-FAIL.png` }).catch(() => {});
		}
	}
} finally {
	await browser.close();
}
if (failures.length) {
	console.error(`\n${failures.length} problem(s):\n` + failures.join('\n'));
	process.exit(1);
}
console.log('\nAll games opened without errors.');
