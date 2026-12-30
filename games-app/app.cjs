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
// Every few minutes this looks at the main branch of the public repo. When games-app/ has changed, it is
// saved in releases/ and the app restarts into it. The uploaded app/ folder supplies the packages and is
// the version of last resort. Anyone who can change main can therefore change this app.
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { once } = require('node:events');

const REPO = process.env.UPDATE_REPO || 'https://github.com/Joshua-OG/Orpulus';
const EVERY = Number(process.env.UPDATE_CHECK_MS) || 5 * 60_000;
const bundled = path.join(__dirname, 'app');
const releases = path.join(__dirname, 'releases');
const stateFile = path.join(releases, 'state.json');
const PARTS = ['build', 'src', 'static', 'server.js', 'package.json', 'package-lock.json'];

const note = (text) => {
	console.log(text);
	try {
		fs.writeFileSync(path.join(process.env.DATA_DIR, 'update-status.txt'), `${new Date().toISOString()} ${text}\n`);
	} catch {}
};
/** commit: the last one looked at. current / previous: folder names in releases/. */
function readState() {
	try {
		return JSON.parse(fs.readFileSync(stateFile, 'utf8'));
	} catch {
		return {};
	}
}
function writeState(state) {
	fs.mkdirSync(releases, { recursive: true });
	fs.writeFileSync(`${stateFile}.${process.pid}`, JSON.stringify(state));
	fs.renameSync(`${stateFile}.${process.pid}`, stateFile);
}
function contentId(dir) {
	const h = crypto.createHash('sha256');
	const walk = (rel) => {
		const full = path.join(dir, rel);
		if (fs.statSync(full).isDirectory()) for (const n of fs.readdirSync(full).sort()) walk(path.join(rel, n));
		else h.update(`${rel}\0`).update(fs.readFileSync(full)).update('\0');
	};
	PARTS.forEach(walk);
	return h.digest('hex').slice(0, 16);
}
async function get(url) {
	const res = await fetch(url, { signal: AbortSignal.timeout(180_000) });
	if (!res.ok) throw new Error(`${url} answered ${res.status}`);
	return res;
}
async function latestCommit() {
	const refs = await (await get(`${REPO}/info/refs?service=git-upload-pack`)).text();
	const m = refs.match(/([0-9a-f]{40}) refs\/heads\/main\n/);
	if (!m) throw new Error('main branch not found');
	return m[1];
}
/** Unpacks games-app/ from a commit into dir. */
async function download(commit, dir) {
	fs.mkdirSync(dir, { recursive: true });
	const res = await get(`${REPO}/archive/${commit}.tar.gz`);
	const tar = spawn('tar', ['-xzf', '-', '-C', dir, '--strip-components=2', '--no-same-owner', '--wildcards', '*/games-app/*'], { stdio: ['pipe', 'ignore', 'pipe'] });
	let err = '';
	tar.stderr.on('data', (d) => (err += d));
	const done = once(tar, 'close'); // rejects if tar cannot be started
	const [closed] = await Promise.all([done, pipeline(Readable.fromWeb(res.body), tar.stdin)]);
	if (closed[0] !== 0) throw new Error(`unpacking failed: ${err.slice(0, 200)}`);
}

let running = null;
let busy = false;
async function check() {
	if (busy) return;
	busy = true;
	const tmp = path.join(releases, `tmp-${process.pid}`);
	try {
		const commit = await latestCommit();
		const state = readState();
		if (state.commit === commit) return;
		await download(commit, tmp);
		const lock = (dir) => fs.readFileSync(path.join(dir, 'package-lock.json'), 'utf8');
		if (lock(tmp) !== lock(bundled)) {
			note('Update skipped: it needs different packages. Upload a new zip from make-panel-zip.sh.');
			return writeState({ ...state, commit });
		}
		const id = contentId(tmp);
		if (id === state.current || id === state.failed) return writeState({ ...state, commit });
		fs.symlinkSync(path.join(bundled, 'node_modules'), path.join(tmp, 'node_modules'));
		if (!fs.existsSync(path.join(releases, id))) fs.renameSync(tmp, path.join(releases, id));
		writeState({ commit, current: id, previous: running });
		note(`Update ${commit.slice(0, 7)} downloaded, restarting.`);
		// server.js saves games in progress on SIGTERM. The web server starts the app again on the next visit.
		process.kill(process.pid, 'SIGTERM');
	} catch (e) {
		note(`Update check failed, still running: ${e.message}${e.cause ? ` (${e.cause.message})` : ''}`);
	} finally {
		fs.rmSync(tmp, { recursive: true, force: true });
		busy = false;
	}
}

async function start() {
	if (!fs.existsSync(path.join(bundled, 'server.js'))) return import('./server.js');
	const state = readState();
	if (state.current && fs.existsSync(path.join(releases, state.current, 'server.js'))) {
		try {
			await import(path.join(releases, state.current, 'server.js'));
			running = state.current;
			note(`Running ${String(state.commit).slice(0, 7)} from GitHub.`);
		} catch (e) {
			console.error(e);
			writeState({ commit: state.commit, current: state.previous ?? null, previous: null, failed: state.current });
			note(`Update ${String(state.commit).slice(0, 7)} could not start. Going back to the version before it.`);
			process.exit(1); // start clean; the web server tries again on the next visit
		}
		const keep = [state.current, state.previous, 'state.json'];
		for (const n of fs.readdirSync(releases)) if (/^[0-9a-f]{16}$/.test(n) && !keep.includes(n)) fs.rmSync(path.join(releases, n), { recursive: true, force: true });
	} else {
		await import('./app/server.js');
	}
	setTimeout(check, Math.min(EVERY, 5000)).unref();
	setInterval(check, EVERY).unref();
}
start().catch((e) => {
	console.error(e);
	process.exit(1);
});
