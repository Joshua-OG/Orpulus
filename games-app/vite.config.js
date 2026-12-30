import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { BASE } from './src/lib/base.js';

/**
 * In dev, attach the Socket.IO realtime server to Vite's HTTP server so that
 * `npm run dev` gives you the full multiplayer experience on one port.
 * In production the same module is attached by ./server.js.
 */
const realtimeDev = {
	name: 'games-josh-lab-realtime',
	async configureServer(server) {
		if (!server.httpServer) return;
		const { attachRealtime } = await import('./src/lib/server/realtime.js');
		attachRealtime(server.httpServer);
	}
};

export default defineConfig({
	server: { host: true, port: 5173, allowedHosts: true },
	preview: { host: true },
	// Smart-TV browsers run old Chromium/WebKit: compile the page code down far enough for them.
	build: { target: ['chrome79', 'safari13', 'firefox78'], cssTarget: ['chrome79', 'safari13'] },
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			paths: { base: BASE },
			adapter: adapter({ out: 'build' }),
			// Open pages (the TV especially) learn about new deploys within a minute and refresh.
			version: { pollInterval: 60_000 }
		}),
		realtimeDev
	]
});
