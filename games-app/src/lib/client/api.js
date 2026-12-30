import { BASE } from '#lib/base.js';
// Tiny fetch helpers for the JSON API.
export async function api(path, { method = 'GET', body, ...rest } = {}) {
	const res = await fetch(BASE + path, {
		method,
		headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
		body: body !== undefined ? JSON.stringify(body) : undefined,
		...rest
	});
	let data = null;
	try {
		data = await res.json();
	} catch {}
	if (!res.ok) {
		const err = new Error(data?.message || `Request failed (${res.status})`);
		err.status = res.status;
		throw err;
	}
	return data;
}

export const loadData = async (key, fallback = null, scope = 'user') => {
	try {
		const d = await api(`/api/data/${encodeURIComponent(key)}?scope=${scope}`);
		return d.value ?? fallback;
	} catch {
		return fallback;
	}
};
export const saveData = (key, value, scope = 'user') => api(`/api/data/${encodeURIComponent(key)}?scope=${scope}`, { method: 'PUT', body: { value } });

/** Persist locally for guests, server-side for users. */
export function localStore(key, fallback) {
	try {
		return JSON.parse(localStorage.getItem(`gjl:${key}`)) ?? fallback;
	} catch {
		return fallback;
	}
}
export function localSave(key, value) {
	localStorage.setItem(`gjl:${key}`, JSON.stringify(value));
}

/** Stream an AI mode via SSE. onText(chunk). Resolves to full text. Throws {code:'AI_UNAVAILABLE'} when offline. */
export async function aiChat({ mode, messages, context, onText, signal }) {
	const res = await fetch(BASE + '/api/ai/chat', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ mode, messages, context }),
		signal
	});
	if (!res.ok) {
		let msg = 'AI unavailable';
		try {
			msg = (await res.json()).message;
		} catch {}
		const e = new Error(msg === 'AI_UNAVAILABLE' ? 'AI is offline on this server' : msg);
		e.code = msg === 'AI_UNAVAILABLE' ? 'AI_UNAVAILABLE' : 'AI_ERROR';
		throw e;
	}
	const reader = res.body.getReader();
	const dec = new TextDecoder();
	let buf = '';
	let full = '';
	for (;;) {
		const { value, done } = await reader.read();
		if (done) break;
		buf += dec.decode(value, { stream: true });
		let idx;
		while ((idx = buf.indexOf('\n\n')) >= 0) {
			const line = buf.slice(0, idx).replace(/^data: /, '');
			buf = buf.slice(idx + 2);
			if (!line) continue;
			const evt = JSON.parse(line);
			if (evt.t) {
				full += evt.t;
				onText?.(evt.t, full);
			}
			if (evt.error) throw Object.assign(new Error(evt.error), { code: 'AI_ERROR' });
		}
	}
	return full;
}

export async function aiGenerate(kind, payload) {
	try {
		return await api('/api/ai/generate', { method: 'POST', body: { kind, ...payload } });
	} catch (e) {
		if (e.message === 'AI_UNAVAILABLE') e.code = 'AI_UNAVAILABLE';
		throw e;
	}
}

export function reportPlay(gameId, score, win) {
	fetch(BASE + '/api/stats', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ gameId, score, win }) }).catch(() => {});
}
