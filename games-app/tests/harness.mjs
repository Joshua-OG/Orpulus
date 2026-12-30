// Fake engine context for unit tests: deterministic-ish, timers run manually.
import { ENGINES } from '../src/lib/games/engines/index.js';
import { CATALOG_BY_ID } from '../src/lib/games/catalog.js';

export function makeRoom(gameId, n = 3, options = {}) {
	const entry = CATALOG_BY_ID[gameId];
	if (!entry) throw new Error('no game ' + gameId);
	const engine = ENGINES[entry.engine];
	if (!engine) throw new Error('no engine ' + entry.engine);
	const players = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, avatar: '🙂', color: '#fff', isGuest: false }));
	const opts = {};
	for (const o of entry.options || []) opts[o.key] = o.default;
	Object.assign(opts, options);
	let seed = 42;
	const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	const room = { entry, engine, players, options: opts, timers: [], results: null, state: null, clock: 1_000_000, aiCalls: [] };
	const ctx = () => ({
		code: 'TEST', gameId, config: entry.config || {}, options: room.options, hostId: 'p0', players: room.players,
		now: () => room.clock, rand, randInt: (k) => Math.floor(rand() * k),
		shuffle(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
		pick: (a) => a[Math.floor(rand() * a.length)],
		schedule(ms, action) { room.timers.push({ at: room.clock + ms, action }); return room.timers.length; },
		clearTimers() { room.timers = []; },
		async(promise, type, extra = {}) {
			room.aiCalls.push(Promise.resolve(promise).then((result) => room.act({ type, result, ...extra, playerId: 'system' }), (e) => room.act({ type, error: String(e?.message || e), ...extra, playerId: 'system' })));
		},
		ai: { enabled: false, text: async () => { throw new Error('AI off'); }, json: async () => { throw new Error('AI off'); } },
		custom: () => null, customList: () => [],
		finish(scores) { room.results = scores; },
		broadcast() {}
	});
	room.ctx = ctx;
	room.state = engine.setup(ctx());
	room.act = (a) => engine.action(room.state, a, ctx());
	room.as = (pid, type, extra = {}) => room.act({ type, playerId: pid, ...extra });
	room.view = (pid = null) => engine.view(room.state, pid, ctx());
	room.views = () => [null, ...players.map((p) => p.id)].map((id) => JSON.parse(JSON.stringify(room.view(id))));
	/** Advance clock and fire due timers. */
	room.tick = (ms = 1000) => {
		const end = room.clock + ms;
		for (;;) {
			room.timers.sort((a, b) => a.at - b.at);
			const t = room.timers[0];
			if (!t || t.at > end) break;
			room.timers.shift();
			room.clock = t.at;
			try { engine.action(room.state, { ...t.action, playerId: 'system' }, ctx()); } catch (e) { throw new Error('system action ' + t.action.type + ': ' + e.message); }
		}
		room.clock = end;
	};
	room.tryAs = (...args) => { try { room.as(...args); return null; } catch (e) { return e.message; } };
	return room;
}
