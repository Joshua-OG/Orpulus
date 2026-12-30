import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dealTeams, smallestTeam, teamStandings, supportsTeams } from '../src/lib/games/teams.js';
import { CATALOG, CATALOG_BY_ID } from '../src/lib/games/catalog.js';

test('teams: deal evenly, fill the smallest, add up scores', () => {
	const t = dealTeams(['a', 'b', 'c', 'd', 'e'], 2);
	assert.deepEqual(Object.values(t).sort(), [0, 0, 0, 1, 1]);
	assert.equal(smallestTeam(t, 2), 1);
	assert.equal(smallestTeam({}, 3), 0);
	const s = teamStandings(
		[{ playerId: 'a', score: 5 }, { playerId: 'b', score: 1 }, { playerId: 'c', score: 4 }, { playerId: 'd', score: 3 }],
		{ a: 0, b: 1, c: 0, d: 1 },
		3
	);
	assert.equal(s.length, 2, 'empty teams are left out');
	assert.deepEqual(s.map((r) => [r.team, r.score, r.rank]), [[0, 9, 1], [1, 4, 2]]);
	const tie = teamStandings([{ playerId: 'a', score: 2 }, { playerId: 'b', score: 2 }], { a: 0, b: 1 }, 2);
	assert.deepEqual(tie.map((r) => r.rank), [1, 1]);
});

test('teams: offered on competitive group games, not duels or deduction games', () => {
	for (const id of ['quiz-night', 'charades', 'survey-says', 'draw-it-out', 'typing-racer', 'spectrum']) assert.ok(supportsTeams(CATALOG_BY_ID[id]), id);
	for (const id of ['chess', 'tic-tac-toe', 'werewolf', 'imposter', 'strip-trivia', 'never-ever']) assert.ok(!supportsTeams(CATALOG_BY_ID[id]), id);
	assert.ok(CATALOG.filter(supportsTeams).length >= 25);
});
