import { BASE } from '#lib/base.js';
export function roomQrUrl(code) {
	return new URL(BASE + '/r/' + encodeURIComponent(code), location.origin).href;
}
