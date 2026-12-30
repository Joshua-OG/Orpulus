// Save helper for local games: server-side for signed-in users (syncs across devices), localStorage for guests.
import { loadData, saveData, localStore, localSave } from '#lib/client/api.js';

export async function load(user, key, fallback) {
	const local = localStore(key, fallback);
	if (!user) return local;
	const remote = await loadData(key, undefined);
	return remote === undefined || remote === null ? local : remote;
}
let timers = {};
export function save(user, key, value) {
	localSave(key, value);
	if (!user) return;
	clearTimeout(timers[key]);
	timers[key] = setTimeout(() => saveData(key, value).catch(() => {}), 400);
}
export const today = () => new Date().toISOString().slice(0, 10);
export const dayNumber = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
export function seeded(seed) {
	let s = seed % 2147483647 || 1;
	return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export const pickFrom = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
export function shuffle(a, r = Math.random) {
	const b = [...a];
	for (let i = b.length - 1; i > 0; i--) {
		const j = Math.floor(r() * (i + 1));
		[b[i], b[j]] = [b[j], b[i]];
	}
	return b;
}
