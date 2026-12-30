// Keeps questions/prompts fresh across games: remembers what each pool has shown recently, so a
// new game (or a restart) serves cards nobody has seen yet first, then the ones seen longest ago.
// The memory is saved in the database, so it survives server restarts and deploys.
import crypto from 'node:crypto';
import { getSetting, setSetting } from './db.js';

const KEY = 'content_seen';
const MAX_PER_POOL = 4000;

/**
 * pool -> Map(itemId -> stamp). Higher stamp = seen more recently. Kept on globalThis because the
 * game server and the website's routes load separate copies of this module in production.
 */
const G = (globalThis.__gjlFresh ??= { pools: null, clock: 0, saveT: null });

function load() {
	if (G.pools) return;
	G.pools = new Map();
	try {
		const raw = getSetting(KEY, null);
		if (raw && typeof raw === 'object') {
			G.clock = Number(raw.clock) || 0;
			for (const [pool, entries] of Object.entries(raw.pools || {})) G.pools.set(pool, new Map(entries));
		}
	} catch {}
}

function save() {
	clearTimeout(G.saveT);
	G.saveT = setTimeout(() => {
		try {
			const out = {};
			for (const [pool, m] of G.pools) out[pool] = [...m.entries()];
			setSetting(KEY, { clock: G.clock, pools: out });
		} catch (err) {
			console.error('[freshness] save failed', err?.message);
		}
	}, 2000);
	G.saveT.unref?.();
}

/** A stable short id for any question / card shape. */
export function itemId(it) {
	const text =
		typeof it === 'string'
			? it
			: it?.q ?? it?.text ?? it?.word ?? (it?.a != null ? `${it.a}||${it.b}` : null) ?? it?.name ?? JSON.stringify(it);
	return crypto.createHash('sha1').update(String(text).toLowerCase().trim()).digest('base64url').slice(0, 10);
}

/**
 * Order `items` for a new game: never-seen first (random order), then oldest-seen first.
 * Marks the first `markN` as seen now (use for "these N will be played").
 */
export function freshOrder(pool, items, markN = 0, shuffle) {
	load();
	const seen = G.pools.get(pool) ?? new Map();
	const mixed = shuffle([...items]);
	// Seen items keep a little randomness among neighbours so the order isn't a fixed replay.
	const jitter = Math.max(1, Math.round(items.length / 6));
	const score = new Map(mixed.map((it, i) => [it, seen.has(itemId(it)) ? seen.get(itemId(it)) + Math.random() * jitter : -1e9 + i]));
	const ordered = mixed.sort((x, y) => score.get(x) - score.get(y));
	if (markN > 0) markSeen(pool, ordered.slice(0, markN));
	return ordered;
}

/** How many of `items` this pool hasn't shown yet. */
export function unseenCount(pool, items) {
	load();
	const seen = G.pools.get(pool);
	if (!seen) return items.length;
	let n = 0;
	for (const it of items) if (!seen.has(itemId(it))) n++;
	return n;
}

/** Remember that these items were just shown. */
export function markSeen(pool, items) {
	load();
	let seen = G.pools.get(pool);
	if (!seen) G.pools.set(pool, (seen = new Map()));
	for (const it of [].concat(items)) {
		const id = itemId(it);
		seen.delete(id); // re-insert so Map order = recency
		seen.set(id, ++G.clock);
	}
	while (seen.size > MAX_PER_POOL) seen.delete(seen.keys().next().value);
	save();
}
