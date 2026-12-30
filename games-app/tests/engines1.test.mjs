import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRoom } from './harness.mjs';

test('royal deck plays through', () => {
	const r = makeRoom('royal-deck', 4);
	let guard = 0;
	while (!r.view().over && guard++ < 60) {
		const v = r.view();
		r.as(v.next, 'draw');
		const v2 = r.view();
		if (v2.current.r === 'J') r.as(v2.drawnBy, 'makeRule', { text: 'No pointing' });
		if (v2.current.r === '8') r.as(v2.drawnBy, 'mate', { target: r.players.find((p) => p.id !== v2.drawnBy).id });
	}
	assert.ok(r.view().over);
	assert.equal(r.tryAs('p1', 'draw'), 'The deck is finished');
	r.views();
	r.as('p0', 'end');
	assert.equal(r.results.length, 4);
});

test('higher/lower and bus', () => {
	const r = makeRoom('higher-lower', 3);
	for (let i = 0; i < 40; i++) r.as(r.view().player, 'guess', { guess: i % 2 ? 'higher' : 'lower' });
	assert.equal(r.tryAs(r.players.find((p) => p.id !== r.view().player && p.id !== 'p0').id, 'guess', { guess: 'higher' }) !== null, true);
	r.views();
	const b = makeRoom('bus-ride', 2);
	let guard = 0;
	while (!b.view().over && guard++ < 2000) {
		const v = b.view();
		if (v.last && (!v.last.right || v.last.done)) b.as(v.player, 'continue');
		else b.as(v.player, 'guess', { guess: v.question.choices[guard % v.question.choices.length][0] });
	}
	assert.ok(b.view().over, 'bus finished');
	b.views();
	b.as('p0', 'end');
});

test('pyramid claim + bluff', () => {
	const r = makeRoom('pyramid', 3);
	assert.equal(r.view('p1').hand.filter(Boolean).length, 4);
	r.tick(21000);
	assert.equal(r.view().phase, 'flip');
	assert.equal(r.view('p1').hand.filter(Boolean).length, 0);
	r.as('p0', 'flip');
	r.as('p1', 'claim', { slot: 0, target: 'p2' });
	assert.ok(r.tryAs('p0', 'flip'));
	r.as('p2', 'respond', { by: 'p1', accept: false });
	r.as('p1', 'peek');
	assert.equal(r.view('p1').hand.filter(Boolean).length, 4);
	r.tick(5000);
	for (let i = 0; i < 15; i++) r.as('p0', 'flip');
	assert.equal(r.view().phase, 'done');
	r.views();
});

test('dice destiny + romance', () => {
	const r = makeRoom('dice-destiny', 3);
	for (let i = 0; i < 20; i++) r.as(r.view().next, 'roll');
	assert.ok(r.view().roll.rules.length >= 1);
	const m = makeRoom('dice-romance', 2, { heat: 'hot' });
	m.as('p0', 'roll');
	m.as('p0', 'startTimer');
	assert.ok(m.view().roll.until);
	m.views();
});

test('pathboards', () => {
	const r = makeRoom('snakes-ladders', 1);
	let guard = 0;
	while (!r.view().over && guard++ < 3000) {
		if (r.view().turn === 'p0') r.as('p0', 'roll');
		else r.tick(1500);
	}
	assert.ok(r.view().over);
	const b = makeRoom('bar-crawl', 3);
	guard = 0;
	while (!b.view().over && guard++ < 500) b.as(b.view().turn, 'roll');
	assert.ok(b.view().over);
	b.views();
	b.as('p0', 'end');
});
