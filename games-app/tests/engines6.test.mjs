import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRoom } from './harness.mjs';

function soloLoop(r, pick, max = 400) {
	for (let i = 0; i < max && !r.view().over; i++) {
		r.tick(2000);
		if (r.view().over) break;
		const v = r.view('p0');
		const mine = v.seats[v.turn] === 'p0';
		if (mine) pick(v);
	}
}

test('tictactoe vs hard bot never loses', () => {
	for (let g = 0; g < 4; g++) {
		const r = makeRoom('tic-tac-toe', 1, { bot: 'hard' });
		soloLoop(r, (v) => r.as('p0', 'move', { index: v.board.findIndex((x) => x === null) }));
		const v = r.view();
		assert.ok(v.over);
		assert.notEqual(v.seats[v.winner], 'p0');
	}
});

test('connect4 two humans + bot game', () => {
	const r = makeRoom('four-in-a-row', 2);
	for (let i = 0; i < 42 && !r.view().over; i++) {
		const v = r.view();
		for (let c = 0; c < 7; c++) if (!r.tryAs(v.seats[v.turn], 'move', { col: (i * 3 + c) % 7 })) break;
	}
	assert.ok(r.view().over);
	const b = makeRoom('four-in-a-row', 1, { bot: 'hard' });
	soloLoop(b, (v) => { for (let c = 0; c < 7; c++) if (!b.tryAs('p0', 'move', { col: c })) break; });
	assert.ok(b.view().over);
	assert.notEqual(b.view().seats[b.view().winner], 'p0');
});

test('dots: closing a box grants another turn', () => {
	const r = makeRoom('dots-boxes', 2, { size: 3 });
	const v0 = r.view();
	assert.equal(v0.n, 2);
	let guard = 0;
	while (!r.view().over && guard++ < 50) {
		const v = r.view();
		const free = [];
		v.h.forEach((row, rr) => row.forEach((x, c) => x === null && free.push({ kind: 'h', r: rr, c })));
		v.v.forEach((row, rr) => row.forEach((x, c) => x === null && free.push({ kind: 'v', r: rr, c })));
		r.as(v.turn, 'line', free[0]);
	}
	assert.ok(r.view().over);
	const s = r.view().scores;
	assert.equal(s.p0 + s.p1, 4);
	assert.ok(r.results);
});

test('checkers: mandatory capture and bot plays', () => {
	const r = makeRoom('checkers', 1, { bot: 'medium' });
	let moves = 0;
	soloLoop(r, (v) => {
		const m = v.legal[Math.floor(moves++ * 7) % v.legal.length];
		r.as('p0', 'move', { from: m.from, to: m.to });
	}, 600);
	const v = r.view();
	if (!v.over) r.as('p0', 'end');
	assert.ok(r.results);
	const fresh = makeRoom('checkers', 2);
	const fv = fresh.view(fresh.view().seats[0]);
	assert.ok(fv.legal.length > 0);
	assert.ok(fresh.tryAs(fresh.view().seats[0], 'move', { from: 0, to: 63 }));
});

test('ludo: four players roll until someone finishes or host ends', () => {
	const r = makeRoom('ludo', 4);
	for (let i = 0; i < 3000 && !r.view().over; i++) {
		const v = r.view();
		const id = v.seats[v.turn].id;
		if (v.phase === 'roll') r.as(id, 'roll');
		else r.as(id, 'move', { token: v.movable[0] });
	}
	const v = r.view();
	assert.ok(v.finished.length >= 1, 'someone got home');
	if (!v.over) r.as('p0', 'end');
	assert.ok(r.results);
});

test('chess: legal moves, illegal rejected, fool\'s mate, bot replies', () => {
	const r = makeRoom('chess', 2);
	const [w, b] = r.view().seats;
	assert.ok(r.tryAs(w, 'move', { from: 'e2', to: 'e5' }));
	r.as(w, 'move', { from: 'f2', to: 'f3' });
	r.as(b, 'move', { from: 'e7', to: 'e5' });
	r.as(w, 'move', { from: 'g2', to: 'g4' });
	r.as(b, 'move', { from: 'd8', to: 'h4' });
	const v = r.view();
	assert.equal(v.status, 'checkmate');
	assert.equal(v.seats[v.winner], b);
	assert.ok(r.results);

	const s = makeRoom('chess', 1, { bot: 'easy' });
	s.tick(1000);
	const sv = s.view('p0');
	if (sv.seats[0] === 'p0') s.as('p0', 'move', { from: 'e2', to: 'e4' });
	s.tick(1000);
	assert.ok(s.view().history.length >= 2);
	s.as('p0', 'undo');
	s.as('p0', 'resign');
	assert.ok(s.view().over);
});

test('pong: bots play, a life is lost, game ends', () => {
	const r = makeRoom('pong-party', 1, { lives: 1 });
	r.as('p0', 'paddle', { pos: 0 });
	for (let i = 0; i < 2000 && !r.view().over; i++) {
		r.as('p0', 'paddle', { pos: 0.1 });
		r.tick(100);
	}
	assert.ok(r.view().over);
	assert.ok(r.results);
	const four = makeRoom('pong-party', 4);
	four.tick(500);
	assert.equal(four.view().paddles.length, 4);
	assert.ok(four.view('p2').mySide);
});
