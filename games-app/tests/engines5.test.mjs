import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRoom } from './harness.mjs';

test('match: only mutual yes revealed', () => {
	const r = makeRoom('desire-match', 2);
	const items = r.view().items;
	r.as('p0', 'rate', { id: items[0].id, value: 'yes' });
	r.as('p1', 'rate', { id: items[0].id, value: 'yes' });
	r.as('p0', 'rate', { id: items[1].id, value: 'yes' });
	r.as('p1', 'rate', { id: items[1].id, value: 'no' });
	r.as('p0', 'rate', { id: items[2].id, value: 'maybe' });
	r.as('p1', 'rate', { id: items[2].id, value: 'yes' });
	assert.equal(r.view('p1').matches, null);
	assert.equal(JSON.stringify(r.view('p1')).includes('"ratings"'), false);
	r.as('p0', 'done');
	r.as('p1', 'done');
	const m = r.view().matches;
	assert.deepEqual(m.yes.map((x) => x.id), [items[0].id]);
	assert.deepEqual(m.maybe.map((x) => x.id), [items[2].id]);
	makeRoom('date-match', 2).views();
});

test('fantasy offline fallback', () => {
	const r = makeRoom('fantasy-builder', 2);
	const o = r.view().options;
	for (const p of r.players) r.as(p.id, 'pick', { setting: o.setting[0], mood: o.mood[1], detail: o.detail[2] });
	assert.equal(r.view().phase, 'story');
	assert.ok(r.view().story.length > 100);
	assert.ok(r.view().offline);
});

test('story chain', () => {
	const r = makeRoom('story-chain', 2, { rounds: 1 });
	r.as(r.view().writer, 'line', { text: 'Then a duck appeared.' });
	r.as(r.view().writer, 'line', { text: 'The end was near.' });
	assert.equal(r.view().phase, 'end');
	r.as('p1', 'heart', { index: 1 });
	r.as('p0', 'end');
});

test('escape: solve all rooms', async () => {
	const { ROOMS } = await import('../src/lib/games/engines/escape.js');
	const r = makeRoom('coop-escape', 2);
	const a = r.view('p0').clue.body;
	const b = r.view('p1').clue.body;
	assert.notEqual(a, b);
	r.as('p0', 'hint');
	assert.equal(r.view().hints.length, 1);
	r.as('p0', 'answer', { text: '99' });
	assert.equal(r.view().room, 0);
	for (const room of ROOMS) r.as('p1', 'answer', { text: room.answer[0].toUpperCase() });
	assert.equal(r.view().phase, 'won');
	assert.ok(r.results[0].score > 500);
});

test('reaction modes', () => {
	const d = makeRoom('reaction-duel', 2, { rounds: 2 });
	d.as('p0', 'arm');
	d.as('p1', 'tap'); // early
	while (d.view().phase === 'wait') d.tick(100);
	assert.equal(d.view().phase, 'go');
	d.as('p0', 'tap', { ms: 250 });
	assert.equal(d.view().phase, 'result');
	assert.equal(d.view().scores.p0, 1);
	assert.equal(d.view().scores.p1, -1);
	d.tick(5000);
	assert.equal(d.view().phase, 'wait');
	d.tick(7000);
	d.tick(4000); // nobody taps; close
	assert.equal(d.view().phase, 'over');
	const g = makeRoom('last-one-standing', 3);
	g.as('p0', 'arm');
	let guard = 0;
	while (g.view().phase !== 'over' && guard++ < 30) {
		while (g.view().phase === 'wait' || g.view().phase === 'result') g.tick(100);
		const v = g.view();
		if (v.phase === 'go') for (const p of g.players) if (!v.out.includes(p.id)) g.as(p.id, 'tap', { ms: 200 + Number(p.id[1]) * 10 });
		g.tick(5000);
	}
	assert.equal(g.view().phase, 'over');
	assert.equal(g.view().out.length, 2);
	makeRoom('thumb-master', 3).as('p0', 'arm');
});

test('auction', () => {
	const r = makeRoom('auction-house', 3, { rounds: 4 });
	r.as('p1', 'bid', { amount: 100 });
	assert.ok(r.tryAs('p2', 'bid', { amount: 105 }));
	r.as('p2', 'bid', { amount: 200 });
	assert.ok(r.tryAs('p2', 'bid', { amount: 300 }));
	r.tick(25000);
	assert.equal(r.view().phase, 'sold');
	assert.equal(r.view().cash.p2, 2800);
	for (let i = 0; i < 20; i++) r.tick(25000);
	assert.equal(r.view().phase, 'done');
});

test('bingo picture + human', () => {
	const r = makeRoom('picture-bingo', 2, { speed: 3 });
	r.tick(3500);
	assert.equal(r.view().called.length, 1);
	const card = r.view('p0').card;
	const uncalled = card.findIndex((x, i) => i !== 12 && !r.view().called.includes(x));
	assert.ok(r.tryAs('p0', 'mark', { index: uncalled }));
	assert.ok(r.tryAs('p0', 'bingo'));
	for (let i = 0; i < 70; i++) r.tick(3000);
	for (let i = 0; i < 25; i++) if (i !== 12) r.as('p0', 'mark', { index: i });
	r.as('p0', 'bingo');
	assert.deepEqual(r.view().winners, ['p0']);
	const h = makeRoom('human-bingo', 3);
	for (const i of [0, 1, 2, 3, 4]) h.as('p1', 'mark', { index: i, name: 'Person' + i });
	assert.ok(h.tryAs('p1', 'mark', { index: 5, name: 'person0' }));
	h.as('p1', 'bingo');
	assert.deepEqual(h.view().winners, ['p1']);
});

test('memory', () => {
	const r = makeRoom('memory-match', 1, { pairs: 4 });
	const faces = r.state.cards.map((c) => c.e);
	const done = new Set();
	for (let i = 0; i < faces.length; i++) {
		if (done.has(i)) continue;
		const j = faces.findIndex((f, k) => k !== i && f === faces[i]);
		r.as('p0', 'flip', { index: i });
		r.as('p0', 'flip', { index: j });
		done.add(i).add(j);
	}
	assert.ok(r.view().over);
	const m = makeRoom('memory-match', 2, { pairs: 4 });
	const cur = m.view().turn;
	const f = m.state.cards.map((c) => c.e);
	const j = f.findIndex((x, k) => k > 0 && x !== f[0]);
	m.as(cur, 'flip', { index: 0 });
	m.as(cur, 'flip', { index: j });
	m.tick(1500);
	assert.notEqual(m.view().turn, cur);
});

test('typing', () => {
	const r = makeRoom('typing-racer', 2, { rounds: 1 });
	r.tick(5000);
	assert.equal(r.view().phase, 'race');
	const t = r.view().text;
	r.tick(20000);
	r.as('p0', 'progress', { chars: t.length, typed: t, accuracy: 97 });
	r.as('p1', 'progress', { chars: 10, typed: t.slice(0, 10) });
	r.tick(130000);
	assert.equal(r.view().phase, 'results');
	assert.equal(r.view().ranking[0].id, 'p0');
	r.as('p0', 'next');
	assert.equal(r.view().phase, 'done');
});
