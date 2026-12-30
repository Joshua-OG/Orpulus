// Validate a drawing stroke from a client.
export function cleanStroke(s) {
	if (!s || !Array.isArray(s.p) || s.p.length < 2) throw new Error('Bad stroke');
	const c = /^#[0-9a-fA-F]{6}$/.test(s.c) ? s.c : '#111111';
	const w = Math.max(1, Math.min(40, Number(s.w) || 8));
	const p = s.p.slice(0, 1200).map((n) => Math.max(0, Math.min(1000, Math.round(Number(n) || 0))));
	if (p.length % 2) p.pop();
	return { c, w, p };
}
export const MAX_STROKES = 400;
