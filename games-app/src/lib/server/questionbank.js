// Question bank: lets new questions/cards be added to the built-in pools while the site runs.
//
// Two ways in:
//  1. AI apps (Claude / ChatGPT via the /mcp connector): the app writes questions and sends them
//     with add_questions. Works without any AI key on the server.
//  2. The server's own AI (when ANTHROPIC_API_KEY is set): every few hours it tops up any pool
//     that is running low on questions this group hasn't seen yet, and admins can "Generate now".
//
// Everything is validated and de-duplicated, saved in the database (table extra_content) and
// merged into the in-memory pools, so new games pick it up straight away (and after restarts).
import { q, getSetting, setSetting } from './db.js';
import { aiEnabled, aiJSON, aiErrorMessage } from './ai.js';
import { unseenCount } from './freshness.js';
import { TRIVIA } from '../games/content/trivia.js';
import { DECKS } from '../games/content/decks.js';
import { FACTS, HOT_TAKES, HOWWELL, DEBATES, PARANOIA, CATEGORIES_LIST, SPECTRUMS, PUNCHLINES, SURVEYS, TYPING } from '../games/content/party.js';

const MAX_PER_CALL = 100;
const MAX_EXTRA_PER_POOL = 3000;
const LOW_WATER = 15; // auto top-up when fewer unseen items than this remain
const AUTO_BATCH = 20;
const AUTO_EVERY_MS = 3 * 3600_000;

// Ignore case, accents, spaces and punctuation, but keep emoji (flag/emoji questions differ only by those).
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[\s\p{P}]+/gu, ' ').trim();
/** Clean one line of text; throws if empty or too long. */
function line(v, what, max = 220) {
	const s = String(v ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
	if (!s) throw new Error(`${what} is empty`);
	if (s.length > max) throw new Error(`${what} is longer than ${max} characters`);
	return s;
}
const HEAT_NAMES = ['mild', 'medium', 'hot'];
function heatOf(v, allowed) {
	const h = typeof v === 'number' ? HEAT_NAMES[v - 1] : String(v ?? 'mild').toLowerCase();
	if (!HEAT_NAMES.includes(h)) throw new Error('heat must be mild, medium or hot');
	if (!allowed.includes(h)) throw new Error(`heat "${h}" isn't used in this pool (use ${allowed.join(', ')})`);
	return h;
}
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const S = { type: 'string' };
const heatSchema = (allowed) => ({ type: 'string', enum: allowed });

// ---------------------------------------------------------------------------
// Pools that can grow. `list()` is the live array the game engines read from.
// `fresh` is the freshness pool the engine uses (to count what hasn't been seen yet).
// ---------------------------------------------------------------------------
const TRIVIA_LABELS = { general: 'General knowledge', science: 'Science', history: 'History', geography: 'Geography', flags: 'Flags (emoji flags)', popculture: 'Pop culture', sports: 'Sports', food: 'Food & drink', music: 'Music', emoji: 'Emoji movie/TV puzzles', animals: 'Animals (for kids, emoji answers)' };
const DECK_POOLS = {
	'never-ever': ['Never Have I Ever', 'Statements starting "Never have I ever…"'],
	'most-likely': ['Most Likely To', 'Questions starting "Who is most likely to…?"'],
	'hot-seat': ['Hot Seat', 'Personal questions for one player to answer'],
	'wyr-party': ['Would You Rather (party)', 'Two funny or tricky options'],
	'this-or-that': ['This or That', 'Two short options (1–3 words each)'],
	'get-to-know': ['Get to Know You', 'Friendly getting-to-know-you questions'],
	'deep-talk': ['Deep Talk', 'Thoughtful, meaningful questions'],
	superlatives: ['Superlatives', 'Awards starting with "🏆 " e.g. "🏆 Best laugh"'],
	'sip-spill': ['Sip or Spill (21+)', 'Truths and dares for adults; the player drinks if they skip'],
	'never-after-dark': ['Never Have I Ever: After Dark (21+)', 'Adult "Never have I ever…" statements'],
	receipts: ['Receipts (21+)', 'Questions starting "Who in this room…?"'],
	poison: ['Pick Your Poison (21+)', 'Two cheeky adult options'],
	'hot-seat-dark': ['Hot Seat: After Dark (21+)', 'Adult personal questions for one player'],
	'crowd-control': ['Crowd Control (21+)', 'Group drinking rules like "Everyone wearing black drinks."']
};
const ADULT_DECKS = new Set(['sip-spill', 'never-after-dark', 'receipts', 'poison', 'hot-seat-dark', 'crowd-control']);

function deckPool(key, [label, guide]) {
	const list = () => DECKS[key];
	const sample = list()[0] || {};
	const allowed = () => HEAT_NAMES.filter((h) => list().some((c) => c.heat === h));
	if (sample.a != null) {
		return {
			id: `deck:${key}`, group: 'Party decks', label, guide, list, fresh: 'deck', adult: ADULT_DECKS.has(key),
			schema: () => obj({ heat: heatSchema(allowed()), a: S, b: S }),
			toItem: (r) => ({ heat: heatOf(r.heat, allowed()), a: line(r.a, 'a', 120), b: line(r.b, 'b', 120) }),
			key: (c) => [norm(c.a), norm(c.b)].sort().join('|'),
			show: (c) => ({ heat: c.heat, a: c.a, b: c.b })
		};
	}
	if (sample.type) {
		return {
			id: `deck:${key}`, group: 'Party decks', label, guide, list, fresh: 'deck', adult: ADULT_DECKS.has(key),
			schema: () => obj({ heat: heatSchema(allowed()), type: { type: 'string', enum: ['truth', 'dare'] }, text: S }),
			toItem: (r) => {
				if (!['truth', 'dare'].includes(r.type)) throw new Error('type must be truth or dare');
				return { heat: heatOf(r.heat, allowed()), type: r.type, text: line(r.text, 'text') };
			},
			key: (c) => `${c.type}|${norm(c.text)}`,
			show: (c) => ({ heat: c.heat, type: c.type, text: c.text })
		};
	}
	return {
		id: `deck:${key}`, group: 'Party decks', label, guide, list, fresh: 'deck', adult: ADULT_DECKS.has(key),
		schema: () => obj({ heat: heatSchema(allowed()), text: S }),
		toItem: (r) => ({ heat: heatOf(r.heat, allowed()), text: line(r.text, 'text') }),
		key: (c) => norm(c.text),
		show: (c) => ({ heat: c.heat, text: c.text })
	};
}

const textPool = (id, label, guide, arr, fresh, max = 220) => ({
	id, group: 'Party games', label, guide, list: () => arr, fresh,
	schema: () => obj({ text: S }),
	toItem: (r) => line(typeof r === 'string' ? r : r.text, 'text', max),
	key: (s) => norm(s),
	show: (s) => ({ text: s })
});

export const POOLS = [
	...Object.keys(TRIVIA).map((cat) => ({
		id: `trivia:${cat}`, group: 'Trivia', label: TRIVIA_LABELS[cat] || cat,
		guide: cat === 'animals' ? 'Easy animal questions for young kids; each answer starts with a fitting emoji' : cat === 'flags' ? 'Start the question with an emoji flag, e.g. "🇫🇷 Which country does this flag belong to?"' : cat === 'emoji' ? 'An emoji clue followed by "Which movie is this?" (or TV show / character)' : `Multiple-choice ${TRIVIA_LABELS[cat] || cat} questions`,
		list: () => TRIVIA[cat], fresh: 'trivia',
		schema: () => obj({ q: S, correct: S, wrong: { type: 'array', items: S } }),
		toItem: (r) => {
			const qq = line(r.q, 'q', 200);
			const choices = [line(r.correct, 'correct', 80), ...(r.wrong || []).slice(0, 3).map((w, i) => line(w, `wrong ${i + 1}`, 80))];
			if (choices.length !== 4) throw new Error('needs exactly 3 wrong answers');
			if (new Set(choices.map(norm)).size !== 4) throw new Error('answers must all be different');
			return { q: qq, choices, answer: 0 };
		},
		key: (it) => norm(it.q),
		show: (it) => ({ q: it.q, correct: it.choices[it.answer], wrong: it.choices.filter((_, i) => i !== it.answer) })
	})),
	...Object.entries(DECK_POOLS).filter(([k]) => DECKS[k]?.length).map(([k, v]) => deckPool(k, v)),
	textPool('party:hot-takes', 'Hot Takes', 'Spicy-but-friendly opinions people can agree or disagree with', HOT_TAKES, 'hottakes', 140),
	textPool('party:categories', 'Categories', 'Short category names, e.g. "A pizza topping"', CATEGORIES_LIST, 'categories', 60),
	textPool('party:punchlines', 'Punchlines', 'Fill-in-the-blank prompts containing ____ for funny answers', PUNCHLINES, 'write', 160),
	textPool('party:typing', 'Typing race passages', 'One or two fun sentences, 12–25 words, plain punctuation', TYPING, 'typing', 220),
	{
		id: 'party:paranoia', group: 'Party games', label: 'Paranoia', guide: 'Questions starting "Who here…?" answered by whispering a name', list: () => PARANOIA, fresh: 'paranoia', adult: true,
		schema: () => obj({ heat: heatSchema(HEAT_NAMES), text: S }),
		toItem: (r) => ({ heat: heatOf(r.heat, HEAT_NAMES), text: line(r.text, 'text', 160) }),
		key: (p) => norm(p.text), show: (p) => p
	},
	{
		id: 'party:how-well', group: 'Party games', label: 'How Well Do You Know Me', guide: 'A question about the player plus 4 short possible answers', list: () => HOWWELL, fresh: 'howwell',
		schema: () => obj({ q: S, options: { type: 'array', items: S } }),
		toItem: (r) => {
			const opts = (r.options || []).slice(0, 4).map((o, i) => line(o, `option ${i + 1}`, 60));
			if (opts.length !== 4 || new Set(opts.map(norm)).size !== 4) throw new Error('needs 4 different options');
			return { q: line(r.q, 'q', 140), choices: opts };
		},
		key: (h) => norm(h.q), show: (h) => ({ q: h.q, options: h.choices })
	},
	{
		id: 'party:debates', group: 'Party games', label: 'Debates', guide: 'A fun debate question and the two sides', list: () => DEBATES, fresh: 'debate',
		schema: () => obj({ q: S, sideA: S, sideB: S }),
		toItem: (r) => ({ topic: line(r.q, 'q', 140), a: line(r.sideA, 'sideA', 60), b: line(r.sideB, 'sideB', 60) }),
		key: (d) => norm(d.topic), show: (d) => ({ q: d.topic, sideA: d.a, sideB: d.b })
	},
	{
		id: 'party:facts', group: 'Party games', label: 'Bluff facts', guide: 'A true surprising fact with one word/number blanked as ____ (players invent fake answers)', list: () => FACTS, fresh: 'bluff',
		schema: () => obj({ sentence: S, answer: S }),
		toItem: (r) => {
			const s = line(r.sentence, 'sentence', 200);
			if (!s.includes('____')) throw new Error('sentence must contain ____');
			return { prompt: s, answer: line(r.answer, 'answer', 40) };
		},
		key: (f) => norm(f.prompt), show: (f) => ({ sentence: f.prompt, answer: f.answer })
	},
	{
		id: 'party:spectrums', group: 'Party games', label: 'Spectrum ends', guide: 'Two opposite ends of a scale, e.g. Cold / Hot', list: () => SPECTRUMS, fresh: 'spectrum',
		schema: () => obj({ left: S, right: S }),
		toItem: (r) => [line(r.left, 'left', 40), line(r.right, 'right', 40)],
		key: (p) => [norm(p[0]), norm(p[1])].sort().join('|'), show: (p) => ({ left: p[0], right: p[1] })
	},
	{
		id: 'party:surveys', group: 'Party games', label: 'Survey says', guide: '"Name a…" survey question with 5–8 answers; points are how many of 100 people would say it (most popular first)', list: () => SURVEYS, fresh: 'survey',
		schema: () => obj({ q: S, answers: { type: 'array', items: obj({ text: S, points: { type: 'integer' }, alsoAccept: { type: 'array', items: S } }) } }),
		toItem: (r) => {
			const answers = (r.answers || []).slice(0, 8).map((a, i) => [line(a.text, `answer ${i + 1}`, 40), Math.max(1, Math.min(100, Math.round(Number(a.points) || 0))), ...(a.alsoAccept || []).slice(0, 4).map((x) => line(x, 'alias', 40).toLowerCase())]);
			if (answers.length < 5) throw new Error('needs at least 5 answers');
			if (new Set(answers.map((a) => norm(a[0]))).size !== answers.length) throw new Error('answers must be different');
			answers.sort((a, b) => b[1] - a[1]);
			return { q: line(r.q, 'q', 120), a: answers };
		},
		key: (s) => norm(s.q), show: (s) => ({ q: s.q, answers: s.a.map(([text, points, ...alsoAccept]) => ({ text, points, alsoAccept })) })
	}
];
export const POOL_BY_ID = Object.fromEntries(POOLS.map((p) => [p.id, p]));

// In production the game server (server.js -> src/lib/server/realtime.js) and the website routes
// (build/) load separate copies of the content modules. The game server registers its pools at
// startup; everyone else adds to those, so new questions reach the games without a restart.
const live = () => globalThis.__gjlQbank?.byId ?? POOL_BY_ID;

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------
let ready = false;
function init() {
	if (ready) return;
	ready = true;
	q.run(`CREATE TABLE IF NOT EXISTS extra_content (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		pool TEXT NOT NULL,
		key TEXT NOT NULL,
		item TEXT NOT NULL,
		source TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		UNIQUE(pool, key)
	)`);
}

/** Merge everything saved so far into this copy's pools (the game server's, at startup). */
function loadSaved() {
	init();
	for (const row of q.all('SELECT pool, key, item FROM extra_content ORDER BY id')) {
		const p = POOL_BY_ID[row.pool];
		if (!p) continue;
		try {
			const item = JSON.parse(row.item);
			const list = p.list();
			if (!list.some((x) => p.key(x) === row.key)) list.push(item);
		} catch {}
	}
}

/**
 * Validate and add items to a pool. Returns what was added and why anything was skipped.
 * @param {string} poolId @param {any[]} raw @param {string} source  'ai' | 'app' | 'admin'
 */
export function addItems(poolId, raw, source = 'app') {
	init();
	const p = live()[poolId];
	if (!p) throw new Error(`Unknown pool "${poolId}". Use question_pools to see the ids.`);
	if (!Array.isArray(raw) || !raw.length) throw new Error('Send a list of items');
	if (raw.length > MAX_PER_CALL) throw new Error(`At most ${MAX_PER_CALL} items at a time`);
	const extra = q.get('SELECT COUNT(*) AS n FROM extra_content WHERE pool = ?', poolId).n;
	const list = p.list();
	const have = new Set(list.map(p.key));
	const added = [];
	const skipped = [];
	for (const r of raw) {
		let item;
		try {
			item = p.toItem(r ?? {});
		} catch (e) {
			skipped.push({ item: r, reason: e.message });
			continue;
		}
		const k = p.key(item);
		if (!k) {
			skipped.push({ item: r, reason: 'empty' });
			continue;
		}
		if (have.has(k)) {
			skipped.push({ item: r, reason: 'already in the pool' });
			continue;
		}
		if (extra + added.length >= MAX_EXTRA_PER_POOL) {
			skipped.push({ item: r, reason: 'this pool is full' });
			continue;
		}
		q.run('INSERT OR IGNORE INTO extra_content(pool, key, item, source, created_at) VALUES(?, ?, ?, ?, ?)', poolId, k, JSON.stringify(item), source, Date.now());
		list.push(item);
		have.add(k);
		added.push(p.show(item));
	}
	return { pool: poolId, added: added.length, skipped: skipped.length, skippedReasons: skipped.slice(0, 20), poolSize: list.length };
}

/** Remove what was added to a pool (all, or only one source). Built-in content is never touched. */
export function clearPool(poolId, source = null) {
	init();
	const p = live()[poolId];
	if (!p) throw new Error('Unknown pool');
	const rows = source ? q.all('SELECT key FROM extra_content WHERE pool = ? AND source = ?', poolId, source) : q.all('SELECT key FROM extra_content WHERE pool = ?', poolId);
	const keys = new Set(rows.map((r) => r.key));
	const list = p.list();
	for (let i = list.length - 1; i >= 0; i--) if (keys.has(p.key(list[i]))) list.splice(i, 1);
	if (source) q.run('DELETE FROM extra_content WHERE pool = ? AND source = ?', poolId, source);
	else q.run('DELETE FROM extra_content WHERE pool = ?', poolId);
	return { pool: poolId, removed: keys.size, poolSize: list.length };
}

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------
export function poolStatus(poolId = null) {
	init();
	const counts = Object.fromEntries(q.all('SELECT pool, COUNT(*) AS n FROM extra_content GROUP BY pool').map((r) => [r.pool, r.n]));
	const pools = (poolId ? [live()[poolId]].filter(Boolean) : Object.values(live())).map((p) => {
		const list = p.list();
		return { id: p.id, group: p.group, label: p.label, adult: !!p.adult, total: list.length, added: counts[p.id] || 0, unseen: unseenCount(p.fresh, list) };
	});
	return { ai: aiEnabled(), auto: autoOn(), lowWater: LOW_WATER, lastRun: getSetting('qbank_last', null), pools };
}

/** Format guide + examples for one pool (for AI apps writing questions themselves). */
export function poolGuide(poolId) {
	init();
	const p = live()[poolId];
	if (!p) throw new Error(`Unknown pool "${poolId}". Use question_pools to see the ids.`);
	const list = p.list();
	const examples = [];
	for (let i = 0; i < 6 && list.length; i++) examples.push(p.show(list[Math.floor(Math.random() * list.length)]));
	return {
		id: p.id, label: p.label, what: p.guide, itemShape: p.schema(), examples, rules: rulesFor(p),
		avoid: 'Do not repeat or lightly reword items already in the pool; duplicates are skipped automatically.'
	};
}

function rulesFor(p) {
	const r = ['Short, clear, fun to read out loud at a party.', 'No real private people, nothing hateful, nothing involving minors.'];
	if (p.id.startsWith('trivia:')) r.push('Only well-established facts that will not change soon; exactly one correct answer; three plausible but clearly wrong options; no trick questions; no "all of the above".');
	if (p.adult) r.push('For adults only: flirty, cheeky and bold is fine, but never sexually explicit or graphic, and always about consenting adults.');
	else if (!p.id.startsWith('party:paranoia')) r.push('Family-friendly unless the pool already uses "medium"/"hot" heat: match the mix of heat levels in the examples.');
	return r;
}

// ---------------------------------------------------------------------------
// Server-side AI generation
// ---------------------------------------------------------------------------
const autoOn = () => getSetting('qbank_auto', true) !== false;
export function setAuto(on) {
	setSetting('qbank_auto', !!on);
}

const busy = new Set();
/** Ask the server's AI for `count` new items for a pool, then add them. */
export async function generate(poolId, count = AUTO_BATCH, source = 'ai') {
	init();
	const p = live()[poolId];
	if (!p) throw new Error('Unknown pool');
	if (!aiEnabled()) {
		const e = new Error('The server has no AI key, so it cannot write questions itself. Ask Claude (with the orpulus.com/games connector) to "add new questions" instead, or add ANTHROPIC_API_KEY to the server.');
		e.code = 'AI_UNAVAILABLE';
		throw e;
	}
	if (busy.has(poolId)) throw new Error('Already generating for this pool');
	busy.add(poolId);
	try {
		const n = Math.max(5, Math.min(40, Number(count) || AUTO_BATCH));
		const list = p.list();
		// Show a slice of what exists so the AI writes something new.
		const avoid = [...list].sort(() => Math.random() - 0.5).slice(0, 120).map((it) => {
			const s = p.show(it);
			return s.q ?? s.text ?? s.sentence ?? (s.a ? `${s.a} / ${s.b}` : s.left ? `${s.left} / ${s.right}` : JSON.stringify(s));
		});
		const guide = poolGuide(poolId);
		const res = await aiJSON({
			system: 'You write fresh content for a private party-games website that friends play together at home. Follow the requested item shape exactly. Every item must be genuinely new: not a copy or light rewording of anything in the "already have" list.',
			prompt: [
				`Pool: ${p.label}. ${p.guide}.`,
				`Write ${n} new items.`,
				`Rules:\n- ${guide.rules.join('\n- ')}`,
				`Examples of the style:\n${guide.examples.map((e) => JSON.stringify(e)).join('\n')}`,
				`Already have (do not repeat):\n${avoid.map((a) => `- ${a}`).join('\n')}`
			].join('\n\n'),
			schema: obj({ items: { type: 'array', items: p.schema() } }),
			maxTokens: 8000,
			userId: null
		});
		return addItems(poolId, (res.items || []).slice(0, n), source);
	} finally {
		busy.delete(poolId);
	}
}

/** One auto top-up pass: the two pools with the fewest unseen items, if they're running low. */
export async function topUpOnce() {
	if (!aiEnabled() || !autoOn()) return { skipped: !aiEnabled() ? 'no AI key' : 'auto top-up is off' };
	const low = poolStatus().pools.filter((p) => p.unseen < LOW_WATER).sort((a, b) => a.unseen - b.unseen).slice(0, 2);
	const results = [];
	for (const p of low) {
		try {
			results.push(await generate(p.id, AUTO_BATCH, 'ai'));
		} catch (e) {
			results.push({ pool: p.id, error: aiErrorMessage(e) });
		}
	}
	setSetting('qbank_last', { at: Date.now(), results: results.map((r) => ({ pool: r.pool, added: r.added ?? 0, error: r.error ?? null })) });
	return { results };
}

/** Start the background top-up (called once when the realtime server starts). */
export function startQuestionBank() {
	globalThis.__gjlQbank = { byId: POOL_BY_ID };
	try {
		loadSaved();
	} catch (e) {
		console.error('[questions] could not load extra content', e?.message);
	}
	if (globalThis.__gjlQbankTimer) return;
	const tick = () => topUpOnce().catch((e) => console.error('[questions] top-up failed', e?.message));
	globalThis.__gjlQbankTimer = setInterval(tick, AUTO_EVERY_MS);
	globalThis.__gjlQbankTimer.unref?.();
	setTimeout(tick, 5 * 60_000).unref?.();
}
