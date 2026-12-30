// Startup file for hosting panels (cPanel "Setup Node.js App" and similar).
// They load it with require(), which cannot load server.js directly.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Defaults for orpulus.com. Variables set in the panel win, except ADMIN_SETUP_CODE (see below).
process.env.ORIGIN ||= 'https://orpulus.com';
process.env.AI_DISABLED ||= '1';
// Accounts and saved games live in a private folder in the home directory, outside the website.
process.env.DATA_DIR ||= path.join(os.homedir(), 'orpulus-games-data');
fs.mkdirSync(process.env.DATA_DIR, { recursive: true, mode: 0o700 });

// The code for the first (admin) account is made here, so it does not depend on the panel.
// Read it in setup-code.txt in the data folder. It stops working once an account exists.
const codeFile = path.join(process.env.DATA_DIR, 'setup-code.txt');
try {
	fs.writeFileSync(codeFile, require('node:crypto').randomBytes(16).toString('hex') + '\n', { flag: 'wx', mode: 0o600 });
} catch (e) {
	if (e.code !== 'EEXIST') throw e;
}
process.env.ADMIN_SETUP_CODE = fs.readFileSync(codeFile, 'utf8').trim();

process.env.ADDRESS_HEADER = 'x-real-ip';
process.env.PANEL_PROXY = '1';

// ---------- updates from GitHub ----------
// The host pulls the repo's main branch into the website folder. This copies games-app/ from there into
// releases/ and runs it. The uploaded app/ folder supplies the packages and is the fallback version.
const crypto = require('node:crypto');
const bundled = path.join(__dirname, 'app');
const releases = path.join(__dirname, 'releases');
const PARTS = ['build', 'src', 'static', 'server.js', 'package.json', 'package-lock.json'];
const read = (f) => fs.readFileSync(f);
const note = (text) => {
	console.log(text);
	try {
		fs.writeFileSync(path.join(process.env.DATA_DIR, 'update-status.txt'), `${new Date().toISOString()} ${text}\n`);
	} catch {}
};

function findSource() {
	const home = os.homedir();
	const sites = [process.env.SITE_DIR, 'public_html', 'public_html/orpulus.com', 'orpulus.com'];
	return sites.filter(Boolean).map((d) => path.resolve(home, d, 'games-app')).find((d) => fs.existsSync(path.join(d, 'server.js')));
}
function listFiles(dir) {
	const out = [];
	const walk = (rel) => {
		const full = path.join(dir, rel);
		const st = fs.statSync(full);
		if (st.isDirectory()) for (const n of fs.readdirSync(full).sort()) walk(path.join(rel, n));
		else out.push({ rel, size: st.size, time: st.mtimeMs });
	};
	PARTS.forEach(walk);
	return out;
}
const stamp = (files) => files.map((f) => `${f.rel}:${f.size}:${f.time}`).join('|');
function contentId(dir, files) {
	const h = crypto.createHash('sha256');
	for (const f of files) h.update(`${f.rel}\0${f.size}\0`).update(read(path.join(dir, f.rel)));
	return h.digest('hex').slice(0, 16);
}

/** Copies the site's version into releases/ and returns its id, or null when it cannot be used. */
function prepare(source, files) {
	if (!read(path.join(source, 'package-lock.json')).equals(read(path.join(bundled, 'package-lock.json')))) {
		note('Update skipped: it needs different packages. Upload a new zip from make-panel-zip.sh.');
		return null;
	}
	const id = contentId(source, files);
	const dir = path.join(releases, id);
	if (fs.existsSync(path.join(dir, 'failed'))) return null;
	if (!fs.existsSync(dir)) {
		const tmp = `${dir}.tmp-${process.pid}`;
		for (const p of PARTS) fs.cpSync(path.join(source, p), path.join(tmp, p), { recursive: true });
		if (contentId(tmp, listFiles(tmp)) !== id) {
			fs.rmSync(tmp, { recursive: true, force: true });
			return null; // the site was still being updated
		}
		fs.symlinkSync(path.join(bundled, 'node_modules'), path.join(tmp, 'node_modules'));
		fs.renameSync(tmp, dir);
	}
	return id;
}

let running = null;
let seen = '';
let settled = '';
function check() {
	try {
		const source = findSource();
		if (!source) return;
		const files = listFiles(source);
		const now = stamp(files);
		// Act only once the files have stopped changing between two checks.
		if (now !== seen) return void (seen = now);
		if (now === settled) return;
		settled = now;
		const id = prepare(source, files);
		if (!id || id === running) return;
		note(`Update ${id} found, restarting.`);
		// server.js saves games in progress on SIGTERM. The web server starts the app again on the next visit.
		process.kill(process.pid, 'SIGTERM');
	} catch (e) {
		settled = '';
		console.error('update check failed', e.message);
	}
}

async function start() {
	if (!fs.existsSync(path.join(bundled, 'server.js'))) return import('./server.js');
	try {
		const source = findSource();
		if (source) {
			const files = listFiles(source);
			if (Date.now() - Math.max(...files.map((f) => f.time)) > 20_000) running = prepare(source, files);
		}
	} catch (e) {
		console.error('update check failed', e.message);
	}
	const every = setInterval(check, Number(process.env.UPDATE_CHECK_MS) || 60_000);
	every.unref();
	if (running) {
		try {
			await import(path.join(releases, running, 'server.js'));
			note(`Running ${running} from GitHub.`);
			for (const d of fs.readdirSync(releases)) if (d !== running && !d.includes('.tmp-')) fs.rmSync(path.join(releases, d), { recursive: true, force: true });
			return;
		} catch (e) {
			console.error(e);
			fs.writeFileSync(path.join(releases, running, 'failed'), String(e?.stack || e));
			note(`Update ${running} could not start. Running the uploaded version.`);
			process.exit(1); // start clean; the failed mark selects the uploaded version next time
		}
	}
	await import('./app/server.js');
	if (!findSource()) note('Running the uploaded version. No games-app folder found in the website folder.');
}
start().catch((e) => {
	console.error(e);
	process.exit(1);
});
