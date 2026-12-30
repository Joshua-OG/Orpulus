// Production entrypoint: SvelteKit (adapter-node) + Socket.IO on one HTTP server.
import http from 'node:http';
import { handler } from './build/handler.js';
import { attachRealtime, saveRooms } from './src/lib/server/realtime.js';
import { startMaintenance, closeDb } from './src/lib/server/maintenance.js';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';

const server = http.createServer((req, res) => {
	handler(req, res, () => {
		res.statusCode = 404;
		res.end('Not found');
	});
});

attachRealtime(server);
if (process.env.PANEL_PROXY === '1') {
	// The panel's web server adds the visitor's address as the last X-Forwarded-For entry.
	// Always replace X-Real-IP, so a visitor cannot choose their own.
	const setAddress = (req) => {
		const last = String(req.headers['x-forwarded-for'] ?? '').split(',').pop().trim();
		req.headers['x-real-ip'] = last || req.socket.remoteAddress || '';
	};
	server.prependListener('request', setAddress);
	server.prependListener('upgrade', setAddress);
}
startMaintenance();

server.listen(port, host, () => {
	console.log(`🎲 Orpulus Games listening on http://${host}:${port}/games/`);
});

let stopping = false;
for (const sig of ['SIGINT', 'SIGTERM']) {
	process.on(sig, () => {
		if (stopping) return;
		stopping = true;
		console.log(`Received ${sig}, shutting down`);
		// Games in progress are saved and picked up again by the next start.
		const n = saveRooms();
		if (n) console.log(`${n} room(s) saved`);
		server.close();
		setTimeout(() => {
			closeDb();
			process.exit(0);
		}, 400);
	});
}
