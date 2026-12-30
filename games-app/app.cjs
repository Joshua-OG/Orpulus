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
// The upload zip keeps the app and its packages in app/, because panels reserve ./node_modules.
const server = fs.existsSync(path.join(__dirname, 'app/server.js')) ? './app/server.js' : './server.js';
import(server).catch((e) => {
	console.error(e);
	process.exit(1);
});
