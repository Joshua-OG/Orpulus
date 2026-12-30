// Shared action helper for room UIs: sends an action and keeps the last error.
import { room } from '#lib/client/room.svelte.js';

export const ui = $state({ err: '', at: 0 });

export async function act(type, payload = {}) {
	ui.err = '';
	const r = await room.act(type, payload);
	if (!r?.ok) {
		ui.err = r?.error || 'Something went wrong';
		ui.at = Date.now();
	}
	return r;
}

export function nameOf(id) {
	if (String(id).startsWith('bot')) return String(id).split(':')[1] || 'Bot';
	return room.player(id)?.name ?? 'Someone';
}
