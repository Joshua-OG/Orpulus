// Question bank: adding questions from AI apps / the server's AI, validation, de-duplication, removal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'gjl-qbank-'));
delete process.env.ANTHROPIC_API_KEY;
const qb = await import('../src/lib/server/questionbank.js');
const { TRIVIA } = await import('../src/lib/games/content/trivia.js');
const party = await import('../src/lib/games/content/party.js');
const { DECKS } = await import('../src/lib/games/content/decks.js');

test('every pool can describe itself and its examples round-trip', () => {
	assert.ok(qb.POOLS.length > 20);
	for (const p of qb.POOLS) {
		const g = qb.poolGuide(p.id);
		assert.ok(g.examples.length > 0, p.id);
		assert.equal(g.itemShape.type, 'object', p.id);
		// An example written in the shown format is accepted by the pool's own validator
		// (and recognised as already present).
		const back = p.toItem(g.examples[0]);
		assert.equal(p.key(back), p.key(p.toItem(p.show(back))), p.id);
	}
});

test('trivia: adds new, rejects bad and repeated', () => {
	const before = TRIVIA.science.length;
	const r = qb.addItems('trivia:science', [
		{ q: 'Which gas makes up most of Earth\'s atmosphere? (test)', correct: 'Nitrogen', wrong: ['Oxygen', 'Carbon dioxide', 'Argon'] },
		{ q: 'Which gas makes up most of Earth\'s atmosphere? (test)', correct: 'Nitrogen', wrong: ['Oxygen', 'Carbon dioxide', 'Argon'] },
		{ q: 'Too few answers', correct: 'A', wrong: ['B'] },
		{ q: 'Repeated answers', correct: 'A', wrong: ['A', 'B', 'C'] },
		{ q: TRIVIA.science[0].q, correct: 'x', wrong: ['y', 'z', 'w'] }
	]);
	assert.equal(r.added, 1);
	assert.equal(r.skipped, 4);
	assert.equal(TRIVIA.science.length, before + 1);
	const added = TRIVIA.science.at(-1);
	assert.deepEqual(added.choices, ['Nitrogen', 'Oxygen', 'Carbon dioxide', 'Argon']);
	assert.equal(added.answer, 0);
	assert.throws(() => qb.addItems('nope', [{}]), /Unknown pool/);
	assert.throws(() => qb.addItems('trivia:science', Array(101).fill({})), /At most/);
});

test('party pools keep the shapes the games read', () => {
	qb.addItems('party:how-well', [{ q: 'What is my favourite test?', options: ['Unit', 'E2E', 'Manual', 'None'] }]);
	assert.deepEqual(party.HOWWELL.at(-1), { q: 'What is my favourite test?', choices: ['Unit', 'E2E', 'Manual', 'None'] });
	qb.addItems('party:debates', [{ q: 'Is a test a sandwich?', sideA: 'Yes', sideB: 'No' }]);
	assert.deepEqual(party.DEBATES.at(-1), { topic: 'Is a test a sandwich?', a: 'Yes', b: 'No' });
	const f = qb.addItems('party:facts', [{ sentence: 'A test fact has ____ blanks.', answer: 'one' }, { sentence: 'No blank here', answer: 'x' }]);
	assert.equal(f.added, 1);
	assert.deepEqual(party.FACTS.at(-1), { prompt: 'A test fact has ____ blanks.', answer: 'one' });
	qb.addItems('party:spectrums', [{ left: 'Testy', right: 'Calm' }]);
	assert.deepEqual(party.SPECTRUMS.at(-1), ['Testy', 'Calm']);
	assert.equal(qb.addItems('party:spectrums', [{ left: 'Calm', right: 'Testy' }]).added, 0, 'reversed ends are a repeat');
	qb.addItems('party:hot-takes', ['Tests are fun <b>really</b>']);
	assert.equal(party.HOT_TAKES.at(-1), 'Tests are fun breally/b', 'no HTML gets through');
	const s = qb.addItems('party:surveys', [{ q: 'Name a test thing', answers: [{ text: 'A', points: 5 }, { text: 'B', points: 40 }, { text: 'C', points: 20 }, { text: 'D', points: 10 }, { text: 'E', points: 25, alsoAccept: ['Ee'] }] }]);
	assert.equal(s.added, 1);
	assert.deepEqual(party.SURVEYS.at(-1).a.map((a) => a[0]), ['B', 'E', 'C', 'D', 'A']);
	assert.deepEqual(party.SURVEYS.at(-1).a[1], ['E', 25, 'ee']);
});

test('decks: heat must be one the deck uses', () => {
	const deck = DECKS['never-ever'];
	const heats = [...new Set(deck.map((c) => c.heat))];
	const r = qb.addItems('deck:never-ever', [{ heat: heats[0], text: 'Never have I ever written a test card' }, { heat: 'scorching', text: 'Never have I ever x' }]);
	assert.equal(r.added, 1);
	assert.equal(deck.at(-1).text, 'Never have I ever written a test card');
	assert.equal(qb.addItems('deck:wyr-party', [{ heat: DECKS['wyr-party'][0].heat, a: 'Test A', b: 'Test B' }]).added, 1);
});

test('status, removal and the AI being off', async () => {
	const st = qb.poolStatus();
	assert.equal(st.ai, false);
	const sci = st.pools.find((p) => p.id === 'trivia:science');
	assert.equal(sci.added, 1);
	assert.ok(sci.unseen > 0 && sci.total >= 40);
	const before = TRIVIA.science.length;
	assert.equal(qb.clearPool('trivia:science').removed, 1);
	assert.equal(TRIVIA.science.length, before - 1);
	assert.equal(qb.poolStatus('trivia:science').pools[0].added, 0);
	await assert.rejects(qb.generate('trivia:science', 10), (e) => e.code === 'AI_UNAVAILABLE');
	assert.deepEqual(await qb.topUpOnce(), { skipped: 'no AI key' });
	qb.setAuto(false);
	assert.equal(qb.poolStatus().auto, false);
});
