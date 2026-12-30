import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRoom } from './harness.mjs';

function runSubmitVote(id) {
	const r = makeRoom(id, 4);
	let guard = 0;
	while (r.view().phase !== 'done' && guard++ < 300) {
		const v = r.view();
		if (v.phase === 'write') for (const p of r.players) r.as(p.id, 'submit', { text: 'fake answer ' + p.id + guard });
		else if (v.phase === 'vote') {
			for (const p of r.players) {
				const opt = r.view(p.id).options.find((o) => !o.mine);
				r.as(p.id, 'vote', { option: opt.id });
			}
		} else r.tick(15000);
	}
	assert.equal(r.view().phase, 'done');
	assert.ok(r.results);
	return r;
}
test('bluff words', () => runSubmitVote('bluff-words'));
test('fact or fib', () => runSubmitVote('fact-or-fib'));
test('caption this', () => runSubmitVote('caption-this'));
test('punchline', () => runSubmitVote('punchline'));

test('bluff rejects the truth + own vote', () => {
	const r = makeRoom('bluff-words', 3);
	const truth = r.state.prompt.answer;
	assert.match(r.tryAs('p1', 'submit', { text: truth }), /real answer/);
	for (const p of r.players) r.as(p.id, 'submit', { text: 'x' + p.id });
	const mine = r.view('p1').options.find((o) => o.mine);
	assert.ok(r.tryAs('p1', 'vote', { option: mine.id }));
	assert.equal(r.view('p1').options[0].by, undefined, 'authors hidden while voting');
});

test('two truths', () => {
	const r = makeRoom('two-truths-sip', 3);
	for (const p of r.players) r.as(p.id, 'submit', { items: ['a', 'b', 'c'], lie: 1 });
	let guard = 0;
	while (r.view().phase !== 'done' && guard++ < 20) {
		const v = r.view();
		if (v.phase === 'vote') for (const p of r.players) if (p.id !== v.subject) r.as(p.id, 'vote', { choice: 0 });
		r.tick(11000);
	}
	assert.equal(r.view().phase, 'done');
});

test('hot takes + spectrum + debate + howwell', () => {
	const h = makeRoom('hot-takes', 3);
	while (h.view().phase !== 'done') {
		if (h.view().phase === 'vote') { for (const p of h.players) h.as(p.id, 'vote', { agree: p.id !== 'p2', guess: 66 }); }
		else h.tick(11000);
	}
	const s = makeRoom('spectrum', 3);
	let g = 0;
	while (s.view().phase !== 'done' && g++ < 100) {
		const v = s.view();
		if (v.phase === 'clue') s.as(v.psychic, 'clue', { text: 'warm' });
		else if (v.phase === 'guess') { for (const p of s.players) if (p.id !== v.psychic) s.as(p.id, 'guess', { value: 50 }); }
		else s.tick(11000);
	}
	assert.equal(s.view().phase, 'done');
	assert.equal(s.view('p1').target === null, s.view().psychic !== 'p1' && s.view().phase !== 'reveal');
	const d = makeRoom('debate-club', 4);
	g = 0;
	while (d.view().phase !== 'done' && g++ < 100) {
		const v = d.view();
		if (v.phase === 'vote') { for (const p of d.players) if (![v.a, v.b].includes(p.id)) d.as(p.id, 'vote', { side: 'a' }); }
		else d.tick(200000);
	}
	assert.equal(d.view().phase, 'done');
	const w = makeRoom('how-well', 3);
	g = 0;
	while (w.view().phase !== 'done' && g++ < 100) {
		if (w.view().phase === 'answer') { for (const p of w.players) w.as(p.id, 'pick', { choice: 1 }); }
		else w.tick(10000);
	}
	assert.equal(w.view().phase, 'done');
});

test('categories', () => {
	const r = makeRoom('category-clash', 3, { rounds: 1 });
	const L = r.view().letter;
	r.as('p0', 'save', { answers: Array(6).fill(L + 'pple'), final: true });
	r.as('p1', 'save', { answers: Array(6).fill(L + 'pple'), final: true });
	r.as('p2', 'save', { answers: [L + 'zz top', 'nope'], final: true });
	assert.equal(r.view().phase, 'review');
	r.as('p0', 'challenge', { key: 'p2:0' });
	r.as('p1', 'challenge', { key: 'p2:0' });
	r.as('p0', 'score');
	const v = r.view();
	assert.equal(v.result['p0:0'].why, 'duplicate');
	assert.equal(v.result['p2:0'].why, 'vetoed');
	assert.match(v.result['p2:1'].why, /start/);
	r.as('p0', 'next');
	assert.equal(r.view().phase, 'done');
});

test('survey says', () => {
	const r = makeRoom('survey-says', 2, { rounds: 2 });
	const ans = r.state.survey.a[0][0];
	r.as('p0', 'guess', { text: ans.toLowerCase() });
	assert.ok(r.view('p1').board[0].ans);
	assert.ok(r.tryAs('p0', 'guess', { text: ans }));
	r.as('p0', 'guess', { text: 'zzzz' });
	r.tick(50000);
	assert.equal(r.view().phase, 'reveal');
	r.as('p0', 'next');
	r.as('p0', 'next');
	r.as('p0', 'next');
	assert.equal(r.view().phase, 'done');
});

test('self quiz', () => {
	const r = makeRoom('couple-trivia', 2, { perPlayer: 2 });
	const qs = [{ q: 'Fav color?', choices: ['Blue', 'Red'] }, { q: 'Pet?', choices: ['Cat', 'Dog', 'Fish'] }];
	for (const p of r.players) r.as(p.id, 'submit', { questions: qs });
	let g = 0;
	while (r.view().phase !== 'done' && g++ < 30) {
		const v = r.view();
		if (v.phase === 'answer') for (const p of r.players) if (p.id !== v.shown.by) r.as(p.id, 'answer', { choice: 0 });
		r.tick(8000);
	}
	assert.equal(r.view().phase, 'done');
});

test('paranoia', () => {
	const r = makeRoom('paranoia', 3);
	const asker = r.view().asker;
	const other = r.players.find((p) => p.id !== asker).id;
	assert.equal(r.view(other).question, null);
	assert.ok(r.view(asker).question);
	r.as(asker, 'name', { target: other });
	r.as(other, 'flip');
	if (!r.view().revealed) r.as(other, 'buy');
	assert.ok(r.view(other).question);
	r.as(asker, 'next');
	assert.notEqual(r.view().asker, asker);
});
