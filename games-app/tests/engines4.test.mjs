import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRoom } from './harness.mjs';

test('quick draw', () => {
	const r = makeRoom('quick-draw', 3, { rounds: 1 });
	const d = r.view().drawer;
	r.as(d, 'pick', { word: r.view(d).choices[1] });
	r.as(d, 'stroke', { stroke: { c: '#ff0000', w: 8, p: [1, 2, 3, 4, 5000, -3] } });
	assert.equal(r.view().strokes[0].p[4], 1000);
	const g = r.players.filter((p) => p.id !== d);
	assert.equal(r.view(g[0].id).word, null);
	r.as(g[0].id, 'guess', { text: 'nope' });
	r.as(g[0].id, 'guess', { text: r.state.word });
	assert.ok(r.view(g[0].id).word);
	r.as(g[1].id, 'guess', { text: r.state.word });
	assert.equal(r.view().phase, 'reveal');
	for (let i = 0; i < 10; i++) r.tick(100000);
	assert.equal(r.view().phase, 'done');
});

test('telephone chains', () => {
	const r = makeRoom('doodle-telephone', 4);
	for (const p of r.players) r.as(p.id, 'text', { text: 'prompt by ' + p.id });
	assert.equal(r.view().phase, 'draw');
	const prev = r.view('p0').prev.text;
	assert.notEqual(prev, 'prompt by p0');
	for (const p of r.players) { r.as(p.id, 'stroke', { stroke: { c: '#000000', w: 5, p: [1, 1, 50, 50] } }); r.as(p.id, 'submitDrawing'); }
	assert.equal(r.view().phase, 'describe');
	assert.equal(r.view('p1').prev.strokes.length, 1);
	for (const p of r.players) r.as(p.id, 'text', { text: 'looks like ' + p.id });
	r.tick(100000); // step 4 draw times out
	assert.equal(r.view().phase, 'reveal');
	const items = r.state.chains.map((c) => c.map((x) => x.by));
	for (const chain of items) assert.equal(new Set(chain).size, 4, 'everyone touches each chain once');
	r.as('p1', 'heart', { chain: 0, step: 0 });
	let g = 0;
	while (r.view().phase === 'reveal' && g++ < 30) r.as('p0', 'revealNext');
	assert.equal(r.view().phase, 'done');
	assert.ok(r.results.find((x) => x.score === 1));
});
