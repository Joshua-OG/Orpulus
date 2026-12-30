// The room this device was last in, so the home page can offer "Back to your game".
// Forgotten when you press Leave, when you're removed, or after 6 hours.
const KEY = 'gjl_last_room';
const MAX_AGE = 6 * 3600_000;

export function rememberRoom({ code, gameId }) {
	try {
		localStorage.setItem(KEY, JSON.stringify({ code, gameId, at: Date.now() }));
	} catch {}
}

export function forgetRoom() {
	try {
		localStorage.removeItem(KEY);
	} catch {}
}

/** {code, gameId, at} or null. */
export function lastRoom() {
	try {
		const r = JSON.parse(localStorage.getItem(KEY) || 'null');
		if (r && /^[A-Z]{4}$/.test(r.code) && Date.now() - r.at < MAX_AGE) return r;
	} catch {}
	return null;
}
