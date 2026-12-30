// End-to-end smoke test: host + guest play a round of Never Ever.
// Usage: BASE_URL=http://localhost:3100 node tests/e2e/smoke.mjs
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const SHOTS = process.env.SHOTS || 'test-results';
const log = (...a) => console.log('•', ...a);

const browser = await chromium.launch();
const errors = [];
try {
	const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
	const host = await hostCtx.newPage();
	host.on('pageerror', (e) => errors.push(`host: ${e.message}`));

	// First account becomes admin
	await host.goto(`${BASE}/register`);
	await host.fill('#u', 'josh');
	await host.fill('#d', 'Josh');
	await host.fill('#p', 'supersecret1');
	await host.check('text=I\'m 18 or older');
	await host.click('button:has-text("Create account")');
	await host.waitForURL(/\/admin/);
	log('admin registered');

	await host.goto(`${BASE}/play/never-ever`);
	await host.click('button:has-text("Create room")');
	await host.waitForURL(/\/r\/[A-Z]{4}$/);
	const code = host.url().split('/').pop();
	log('room created', code);

	const guestCtx = await browser.newContext({ ...devices['iPhone 13'] });
	const guest = await guestCtx.newPage();
	guest.on('pageerror', (e) => errors.push(`guest: ${e.message}`));
	await guest.goto(`${BASE}/r/${code}`);
	await guest.fill('#nm', 'Sam');
	await guest.check('text=I\'m 18+');
	await guest.click('button:has-text("Join game")');
	await host.waitForSelector('text=Sam');
	log('guest joined');

	await host.click('button:has-text("Start game")');
	await guest.waitForSelector('button:has-text("I have")');
	await host.click('button:has-text("I have")');
	await guest.click('button:has-text("Never")');
	await host.waitForSelector('text=Guilty!');
	log('round revealed');
	await host.screenshot({ path: `${SHOTS}/never-ever-host.png` });
	await guest.screenshot({ path: `${SHOTS}/never-ever-guest.png` });

	await host.click('button:has-text("Next card")');
	await guest.waitForSelector('button:has-text("I have")');
	log('next card works');
} finally {
	await browser.close();
}
if (errors.length) {
	console.error('Page errors:\n' + errors.join('\n'));
	process.exit(1);
}
console.log('✅ smoke test passed');
