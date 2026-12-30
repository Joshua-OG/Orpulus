// Question pools: big enough, well-formed, no duplicates, and new games serve unseen questions first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'gjl-content-'));
const { TRIVIA, SPELLING } = await import('../src/lib/games/content/trivia.js');
const { DECKS } = await import('../src/lib/games/content/decks.js');
const party = await import('../src/lib/games/content/party.js');
const { freshOrder, markSeen } = await import('../src/lib/server/freshness.js');

const norm = (s) => String(s).toLowerCase().replace(/[\s\p{P}]+/gu, ' ').trim();
const shuffle = (a) => {
	const b = [...a];
	for (let i = b.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[b[i], b[j]] = [b[j], b[i]];
	}
	return b;
};

test('trivia packs are large and well-formed', () => {
	let total = 0;
	for (const [cat, qs] of Object.entries(TRIVIA)) {
		total += qs.length;
		assert.ok(qs.length >= 40, `${cat} has ${qs.length} questions`);
		const seen = new Set();
		for (const q of qs) {
			assert.equal(q.choices.length, 4, `${cat}: "${q.q}" needs 4 choices`);
			assert.equal(new Set(q.choices.map(norm)).size, 4, `${cat}: "${q.q}" has repeated choices`);
			assert.equal(q.answer, 0);
			assert.ok(!seen.has(norm(q.q)), `${cat}: duplicate "${q.q}"`);
			seen.add(norm(q.q));
		}
	}
	assert.ok(total >= 600, `trivia total ${total}`);
});

test('spelling words appear in their hint sentence', () => {
	for (const [level, words] of Object.entries(SPELLING)) {
		assert.ok(words.length >= 40, `${level} has ${words.length} words`);
		for (const w of words) {
			const [word, sentence] = w.split('|');
			assert.ok(new RegExp(word, 'i').test(sentence), `${word}: "${sentence}"`);
		}
	}
});

test('question decks are larger and have no duplicates', () => {
	const grown = ['never-ever', 'most-likely', 'hot-seat', 'wyr-party', 'this-or-that', 'get-to-know', 'deep-talk', 'sip-spill', 'never-after-dark', 'receipts', 'poison', 'hot-seat-dark'];
	for (const key of grown) assert.ok(DECKS[key].length >= 45, `${key} has ${DECKS[key].length} cards`);
	for (const [key, cards] of Object.entries(DECKS)) {
		const ids = cards.map((c) => (c.a != null ? [c.a, c.b].map(norm).sort().join('|') : `${c.type ?? ''}|${norm(c.text)}`));
		assert.equal(new Set(ids).size, ids.length, `${key} has duplicate cards`);
		for (const c of cards) assert.ok(c.a != null ? c.a && c.b : c.text, `${key}: empty card`);
	}
});

test('party pools are larger', () => {
	const min = { HOT_TAKES: 55, HOWWELL: 50, DEBATES: 35, PARANOIA: 60, FACTS: 50, CATEGORIES_LIST: 50, SPECTRUMS: 45, SURVEYS: 30, PUNCHLINES: 40 };
	for (const [k, n] of Object.entries(min)) assert.ok(party[k].length >= n, `${k} has ${party[k].length}`);
	for (const s of party.SURVEYS) assert.ok(s.q && s.a.length >= 5, s.q);
	for (const p of party.PARANOIA) assert.ok(['mild', 'medium', 'hot'].includes(p.heat) && p.text, JSON.stringify(p));
	for (const h of party.HOWWELL) assert.ok(h.q && h.choices.length === 4, JSON.stringify(h));
	for (const d of party.DEBATES) assert.ok(d.topic && d.a && d.b, JSON.stringify(d));
	for (const f of party.FACTS) assert.ok(f.prompt.includes('____') && f.answer, JSON.stringify(f));
	for (const s of party.SPECTRUMS) assert.ok(Array.isArray(s) && s.length === 2, JSON.stringify(s));
});

test('a new game serves questions nobody has seen yet, then the oldest', () => {
	const pool = Array.from({ length: 30 }, (_, i) => ({ q: `Question ${i}` }));
	const g1 = freshOrder('test-pool', pool, 10, shuffle).slice(0, 10);
	const g2 = freshOrder('test-pool', pool, 10, shuffle).slice(0, 10);
	const g3 = freshOrder('test-pool', pool, 10, shuffle).slice(0, 10);
	const all = [...g1, ...g2, ...g3].map((q) => q.q);
	assert.equal(new Set(all).size, 30, 'three 10-question games use all 30 questions with no repeats');
	// Fourth game: everything has been seen; the first game's questions are the oldest, so they come back first.
	const g4 = freshOrder('test-pool', pool, 0, shuffle).slice(0, 10).map((q) => q.q);
	const firstGame = new Set(g1.map((q) => q.q));
	assert.ok(g4.filter((q) => firstGame.has(q)).length >= 6, 'oldest questions return first');
	// A card drawn one at a time is remembered too.
	markSeen('test-pool-2', [{ text: 'A' }]);
	const order = freshOrder('test-pool-2', [{ text: 'A' }, { text: 'B' }, { text: 'C' }], 0, shuffle).map((c) => c.text);
	assert.equal(order[2], 'A', 'just-shown card goes to the back');
});
