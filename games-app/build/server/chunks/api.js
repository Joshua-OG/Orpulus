import { t as BASE } from "./base.js";
// src/lib/client/api.js
async function api(path, { method = "GET", body, ...rest } = {}) {
	const res = await fetch(BASE + path, {
		method,
		headers: body !== void 0 ? { "content-type": "application/json" } : void 0,
		body: body !== void 0 ? JSON.stringify(body) : void 0,
		...rest
	});
	let data = null;
	try {
		data = await res.json();
	} catch {}
	if (!res.ok) {
		const err = new Error((data === null || data === void 0 ? void 0 : data.message) || `Request failed (${res.status})`);
		err.status = res.status;
		throw err;
	}
	return data;
}
/** Persist locally for guests, server-side for users. */
function localStore(key, fallback) {
	try {
		var _JSON$parse;
		return (_JSON$parse = JSON.parse(localStorage.getItem(`gjl:${key}`))) !== null && _JSON$parse !== void 0 ? _JSON$parse : fallback;
	} catch {
		return fallback;
	}
}
function localSave(key, value) {
	localStorage.setItem(`gjl:${key}`, JSON.stringify(value));
}
export { localSave as n, localStore as r, api as t };

//# sourceMappingURL=api.js.map