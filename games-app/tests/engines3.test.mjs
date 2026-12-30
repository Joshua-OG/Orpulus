import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRoom } from './harness.mjs';

test('spy: accusation + location guess', () => {
	const r = makeRoom('secret-agent', 4);
	const spy = r.state.spies[0];
	assert.equal(r.view(spy).location, null);
	const agent = r.players.find((p) => p.id !== spy).id;
	assert.ok(r.view(agent).location);
	// failed accusation
	const innocent = r.players.find((p) => p.id !== spy && p.id !== agent).id;
	r.as(agent, 'accuse', { target: innocent });
	r.as(spy, 'voteAccuse', { yes: false });
	assert.equal(r.view().vote, null);
	// successful
	r.as(agent, 'accuse', { target: spy });
	for (const p of r.players) if (p.id !== spy && p.id !== agent) r.as(p.id, 'voteAccuse', { yes: true });
	assert.equal(r.view().winner, 'agents');
	const r2 = makeRoom('secret-agent', 3);
	r2.as(r2.state.spies[0], 'guessLocation', { place: r2.state.location });
	assert.equal(r2.view().winner, 'spy');
	const r3 = makeRoom('secret-agent', 3);
	r3.tick(8 * 60 * 1000);
	assert.equal(r3.view().phase, 'final');
	for (const p of r3.players) r3.as(p.id, 'finalVote', { target: r3.state.spies[0] });
	assert.equal(r3.view().winner, 'agents');
});

test('werewolf: full game to a winner', () => {
	for (const id of ['werewolf', 'mafia-dinner']) {
		const r = makeRoom(id, 7);
		for (const p of r.players) r.as(p.id, 'ready');
		let g = 0;
		while (r.view().phase !== 'over' && g++ < 200) {
			const v = r.view();
			if (v.phase === 'night') {
				for (const p of r.players) {
					const pv = r.view(p.id);
					if (!pv.alive[p.id]) continue;
					const alive = Object.keys(pv.alive).filter((x) => pv.alive[x] && x !== p.id);
					if (pv.myRole === 'wolf') r.as(p.id, 'night', { target: alive.find((x) => !pv.wolfTeam.includes(x)) });
					else if (pv.myRole === 'seer' && !pv.myAct) r.as(p.id, 'night', { target: alive[0] });
					else if (pv.myRole === 'healer' && !pv.myAct) { const e = r.tryAs(p.id, 'night', { target: alive[g % alive.length] }); if (e) r.as(p.id, 'night', { target: alive[(g + 1) % alive.length] }); }
					if (r.view().phase !== 'night') break;
				}
			} else if (v.phase === 'day') r.as('p0', 'next');
			else if (v.phase === 'vote') {
				const alive = Object.keys(v.alive).filter((x) => v.alive[x]);
				for (const p of alive) { if (r.view().phase !== 'vote') break; r.as(p, 'vote', { target: alive[0] === p ? alive[1] : alive[0] }); }
			} else r.tick(10000);
		}
		assert.equal(r.view().phase, 'over', id);
		assert.ok(r.view().winner);
		assert.ok(r.view('p1').roles.p0, 'roles revealed at end');
	}
});

test('werewolf: roles hidden from the living', () => {
	const r = makeRoom('werewolf', 6);
	const v = r.view('p0');
	assert.deepEqual(v.roles, {});
	assert.ok(v.myRole);
});

test('undercover: plays to an end', () => {
	const r = makeRoom('undercover', 5);
	let g = 0;
	while (r.view().phase !== 'over' && g++ < 200) {
		const v = r.view();
		if (v.phase === 'clue') r.as(v.speaker, 'clue', { text: 'thing' + g });
		else if (v.phase === 'vote') {
			const alive = v.order.filter((x) => v.alive[x]);
			for (const p of alive) if (r.view().phase === 'vote') r.as(p, 'vote', { target: alive.find((x) => x !== p && r.state.roles[x] !== 'civilian') || alive.find((x) => x !== p) });
		} else if (v.phase === 'whiteGuess') r.as(v.lastOut.id, 'whiteGuess', { text: 'nope' });
	}
	assert.equal(r.view().phase, 'over');
	assert.ok(r.view().words);
});

test('cluegrid: teams, clue, guesses, trap', () => {
	const r = makeRoom('clue-grid', 4);
	r.as('p0', 'start');
	const v = r.view();
	const master = v.masters[v.turn];
	assert.ok(r.view(master).cards.every((c) => c.k));
	const guesser = v.teams[v.turn].find((x) => x !== master);
	assert.ok(r.view(guesser).cards.every((c) => !c.k));
	assert.ok(r.tryAs(master, 'clue', { word: v.cards[0].w, n: 1 }));
	r.as(master, 'clue', { word: 'zzqx', n: 2 });
	const trap = r.state.cards.findIndex((c) => c.k === 'trap');
	r.as(guesser, 'guess', { index: trap });
	assert.equal(r.view().phase, 'over');
	assert.notEqual(r.view().winner, v.turn);
});

test('describe: forbidden + charades', () => {
	const r = makeRoom('forbidden-words', 3, { rounds: 1 });
	r.tick(6000);
	const v = r.view();
	assert.equal(v.phase, 'turn');
	const d = v.describer;
	const word = r.view(d).card.word;
	const g = r.players.find((p) => p.id !== d).id;
	assert.equal(r.view(g).card, null);
	r.as(g, 'guess', { text: word.toLowerCase() });
	assert.equal(r.view().scores[g], 1);
	r.as(d, 'pass');
	for (const p of r.players) if (p.id !== d) r.as(p.id, 'buzz');
	assert.equal(r.view().scores[d], 0);
	for (let i = 0; i < 10; i++) r.tick(70000);
	assert.equal(r.view().phase, 'done');
	const c = makeRoom('charades', 2, { rounds: 1 });
	c.as(c.view().describer, 'begin');
	c.as(c.view().describer, 'got', { guesser: c.players.find((p) => p.id !== c.view().describer).id });
	c.views();
});
