// Small helpers shared by game engines (server side, but pure JS).

// 'xxx' (fully explicit) only exists in PIN-locked Intimate games; other games stop at 'hot'.
export const HEAT = ['mild', 'medium', 'hot', 'xxx'];

/** Normalize free text for comparisons. */
export function norm(s) {
	return String(s ?? '')
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/^(the|a|an)\s+/, '')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

export function levenshtein(a, b) {
	if (a === b) return 0;
	const m = a.length;
	const n = b.length;
	if (!m) return n;
	if (!n) return m;
	let prev = Array.from({ length: n + 1 }, (_, i) => i);
	for (let i = 1; i <= m; i++) {
		const cur = [i];
		for (let j = 1; j <= n; j++) {
			cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		}
		prev = cur;
	}
	return prev[n];
}

/** Lenient answer match: exact after normalization, or small typo distance. */
export function fuzzyMatch(guess, answers) {
	const g = norm(guess);
	if (!g) return false;
	for (const a of [].concat(answers)) {
		const t = norm(a);
		if (!t) continue;
		if (g === t) return true;
		const tol = t.length <= 4 ? 0 : t.length <= 8 ? 1 : 2;
		if (levenshtein(g, t) <= tol) return true;
		if (t.length > 5 && (g.includes(t) || (g.length > 5 && t.includes(g)))) return true;
	}
	return false;
}

export function clampText(s, n = 280) {
	return String(s ?? '').replace(/[<>]/g, '').trim().slice(0, n);
}

/** Initialize a {playerId: 0} score map. */
export function zeroScores(players) {
	return Object.fromEntries(players.map((p) => [p.id, 0]));
}

export function scoreList(scores) {
	return Object.entries(scores).map(([playerId, score]) => ({ playerId, score }));
}

/** Players present in state that are still in the room. */
export function activeIds(ctx) {
	return ctx.players.map((p) => p.id);
}

export function nameOf(ctx, id) {
	return ctx.players.find((p) => p.id === id)?.name ?? 'Someone';
}

/** Replace {player}, {other}, {random} placeholders in prompts. */
export function fillPrompt(text, ctx, currentId) {
	const others = ctx.players.filter((p) => p.id !== currentId);
	const pick = () => (others.length ? others[ctx.randInt(others.length)].name : 'someone');
	return String(text)
		.replaceAll('{player}', nameOf(ctx, currentId))
		.replaceAll('{other}', pick())
		.replaceAll('{random}', pick());
}

/** Filter items by heat ceiling: items with heat <= chosen heat. */
export function byHeat(items, heat) {
	const max = HEAT.indexOf(heat ?? 'medium');
	return items.filter((it) => HEAT.indexOf(it.heat ?? 'mild') <= (max < 0 ? 1 : max));
}

/** Parse "one card per line" custom text into prompt items. */
export function parseLines(text, extra = {}) {
	return String(text ?? '')
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter(Boolean)
		.slice(0, 300)
		.map((t) => ({ text: clampText(t, 300), ...extra }));
}

/** Seconds -> absolute deadline. */
export const deadline = (ctx, secs) => ctx.now() + secs * 1000;

/** Next index in a rotating turn order, skipping ids no longer present. */
export function nextTurn(order, currentIndex, ctx) {
	const present = new Set(activeIds(ctx));
	for (let k = 1; k <= order.length; k++) {
		const i = (currentIndex + k) % order.length;
		if (present.has(order[i])) return i;
	}
	return currentIndex;
}

/**
 * Order a content pool for a new game so questions don't repeat between games: unseen first,
 * then least recently seen. Marks the first `markN` as seen. (Plain shuffle in unit tests.)
 */
export function fresh(ctx, pool, items, markN = 0) {
	return typeof ctx.fresh === 'function' ? ctx.fresh(pool, items, markN) : ctx.shuffle(items);
}
/** Pick `n` fresh items and remember them as played. */
export function freshPick(ctx, pool, items, n) {
	return fresh(ctx, pool, items, n).slice(0, n);
}
/** Remember a single card as shown (decks that draw one at a time). */
export function markShown(ctx, pool, item) {
	if (item && typeof ctx.seen === 'function') ctx.seen(pool, item);
}

export function assert(cond, msg) {
	if (!cond) throw new Error(msg);
}
