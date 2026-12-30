// Game Night scoreboard: points per place, ties, solo games, standings order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newNight, addGame, undoLast, nightView } from '../src/lib/server/gamenight.js';

const R = (rows) => rows.map(([playerId, rank]) => ({ playerId, rank, name: playerId.toUpperCase(), avatar: '🙂' }));

test('a game that reports again replaces its earlier result', () => {
	const n = newNight();
	addGame(n, 'quiz', R([['a', 1], ['b', 2], ['c', 3]]));
	addGame(n, 'tic-tac-toe', R([['a', 1], ['b', 2]]));
	undoLast(n);
	addGame(n, 'tic-tac-toe', R([['b', 1], ['a', 2]]));
	assert.equal(n.games.length, 2);
	assert.deepEqual([n.tally.a.points, n.tally.b.points, n.tally.c.points], [3, 5, 0]);
	assert.deepEqual([n.tally.a.wins, n.tally.b.wins, n.tally.a.played], [1, 1, 2]);
});

test('points: 3/2/1, nothing for last place', () => {
	const n = newNight();
	addGame(n, 'quiz-night', R([['a', 1], ['b', 2], ['c', 3], ['d', 4]]));
	assert.deepEqual([n.tally.a.points, n.tally.b.points, n.tally.c.points, n.tally.d.points], [3, 2, 1, 0]);
	addGame(n, 'chess', R([['a', 1], ['b', 2]]));
	assert.equal(n.tally.b.points, 2, 'loser of a 2-player game gets nothing');
	addGame(n, 'spectrum', R([['a', 1], ['b', 2], ['c', 3]]));
	assert.equal(n.tally.c.points, 1, 'last of three gets nothing');
	assert.equal(n.tally.a.wins, 3);
	assert.equal(n.tally.a.played, 3);
});

test('ties share the place; a full tie gives everyone the win', () => {
	const n = newNight();
	addGame(n, 'x', R([['a', 1], ['b', 1], ['c', 3]]));
	assert.deepEqual([n.tally.a.points, n.tally.b.points, n.tally.c.points], [3, 3, 0]);
	addGame(n, 'y', R([['a', 1], ['b', 1]]));
	assert.equal(n.tally.a.points, 6);
	assert.equal(n.tally.b.wins, 2);
});

test('solo games do not count; standings sort and rank', () => {
	const n = newNight();
	addGame(n, 'solo', R([['a', 1]]));
	assert.equal(nightView(n), null, 'nothing to show yet');
	addGame(n, 'g1', R([['a', 1], ['b', 2], ['c', 3]]));
	addGame(n, 'g2', R([['b', 1], ['a', 2], ['c', 3]]));
	const v = nightView(n, [{ id: 'a' }, { id: 'c' }]);
	assert.equal(v.games, 2);
	assert.deepEqual(v.standings.map((s) => [s.id, s.points, s.rank]), [['a', 5, 1], ['b', 5, 1], ['c', 0, 3]]);
	assert.equal(v.standings.find((s) => s.id === 'b').here, false, 'b left the room');
	assert.deepEqual(v.history.map((h) => h.winners), [['a'], ['b']]);
});
