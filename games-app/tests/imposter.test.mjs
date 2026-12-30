import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRoom } from './harness.mjs';

const allReady = (r) => r.players.forEach((p) => r.as(p.id, 'ready'));
function giveAllClues(r) {
	for (let i = 0; i < 50 && r.view().phase === 'clue'; i++) r.as(r.view().speaker, 'clue', { text: 'thing' + i });
}

test('imposter: secret word stays secret, crew catches the imposter', () => {
	const r = makeRoom('imposter', 5, { discuss: 0, clueRounds: 1, clueMode: 'type' });
	const imp = r.state.imposters[0];
	const crew = r.players.map((p) => p.id).filter((id) => id !== imp);
	// Imposter and TV never see the word; crew do. Nobody sees who the imposter is.
	assert.equal(r.view(imp).myWord, null);
	assert.equal(r.view(imp).amImposter, true);
	assert.equal(r.view(null).myWord, null);
	assert.equal(r.view(crew[0]).myWord, r.state.word);
	for (const v of r.views()) assert.ok(!JSON.stringify(v).includes(r.state.word) || v.myWord === r.state.word, 'word leaked');
	assert.notEqual(r.state.order[0], imp, 'imposter never speaks first');

	allReady(r);
	assert.equal(r.view().phase, 'clue');
	// Wrong speaker is rejected; crew can't say the word itself.
	const notSpeaker = r.players.find((p) => p.id !== r.view().speaker && p.id !== 'p0').id;
	assert.match(r.tryAs(notSpeaker, 'clue', { text: 'x' }), /turn/);
	const sp = r.view().speaker;
	if (sp !== imp) assert.match(r.tryAs(sp, 'clue', { text: `my ${r.state.word}` }), /Don't say the word/);
	giveAllClues(r);
	assert.equal(r.view().phase, 'vote');

	for (const id of crew) r.as(id, 'vote', { target: imp });
	r.as(imp, 'vote', { target: crew[0] });
	assert.equal(r.view().phase, 'guess');
	assert.equal(r.view().accused, imp);
	r.as(imp, 'guess', { text: 'definitely-not-it' });
	const v = r.view();
	assert.equal(v.phase, 'result');
	assert.equal(v.outcome.winner, 'crew');
	assert.equal(v.outcome.word, r.state.word);
	assert.deepEqual(v.outcome.imposters, [imp]);
	assert.equal(r.state.scores[crew[0]], 3, 'crew: +2 win +1 for voting right');
	assert.equal(r.state.scores[imp], 0);
});

test('imposter: a caught imposter can steal the round by guessing the word', () => {
	const r = makeRoom('imposter', 4, { discuss: 0, clueRounds: 1 });
	const imp = r.state.imposters[0];
	allReady(r);
	giveAllClues(r); // "say" mode: empty clue is fine
	for (const p of r.players) if (p.id !== imp) r.as(p.id, 'vote', { target: imp });
	r.as(imp, 'vote', { target: r.players.find((p) => p.id !== imp).id });
	r.as(imp, 'guess', { text: r.state.word.toLowerCase() });
	assert.equal(r.view().outcome.winner, 'stolen');
	assert.equal(r.state.scores[imp], 2);
});

test('imposter: voting out an innocent lets the imposter win; rounds roll on to the end', () => {
	const r = makeRoom('imposter', 4, { discuss: 30, clueRounds: 2, rounds: 2 });
	const imp = r.state.imposters[0];
	const crew = r.players.map((p) => p.id).filter((id) => id !== imp);
	allReady(r);
	giveAllClues(r);
	assert.equal(r.view().phase, 'discuss');
	// Each player gave two clues
	for (const p of r.players) assert.equal(r.view().clues[p.id].length, 2);
	r.tick(31_000); // discussion timer runs out
	assert.equal(r.view().phase, 'vote');
	for (const id of [...crew, imp]) r.as(id, 'vote', { target: id === crew[1] ? crew[0] : crew[1] });
	assert.equal(r.view().outcome.winner, 'imposter');
	assert.equal(r.state.scores[imp], 3);
	assert.match(r.tryAs('p1', 'next') ?? '', /Host only/);
	r.as('p0', 'next');
	assert.equal(r.view().round, 2);
	assert.equal(r.view().phase, 'reveal');
	assert.notEqual(r.state.used[0], r.state.used[1], 'new word each round');
	r.as('p0', 'end');
	assert.equal(r.view().phase, 'over');
	assert.ok(Array.isArray(r.results) && r.results.length === 4);
});

test('imposter after dark: only uses the 18+ word bank', async () => {
	const { IMPOSTER_ADULT } = await import('../src/lib/games/content/imposter.js');
	const adultWords = new Set(IMPOSTER_ADULT.flatMap((c) => c.words));
	for (let i = 0; i < 10; i++) {
		const r = makeRoom('imposter-after-dark', 4);
		assert.ok(adultWords.has(r.state.word), `${r.state.word} is from the adult bank`);
		const fam = makeRoom('imposter', 4);
		assert.ok(!adultWords.has(fam.state.word), `family Imposter keeps family words (${fam.state.word})`);
	}
});

test('new 18+ / 21+ deck games all start and deal a card', async () => {
	const { CATALOG_BY_ID } = await import('../src/lib/games/catalog.js');
	const { DECKS } = await import('../src/lib/games/content/decks.js');
	for (const id of ['sip-or-spill', 'never-after-dark', 'pick-your-poison', 'crowd-control', 'last-call', 'receipts', 'hot-seat-dark', 'dare-devil']) {
		const g = CATALOG_BY_ID[id];
		assert.ok(g, `${id} is in the catalog`);
		assert.equal(g.rating, 'adult', `${id} is 18+`);
		for (const d of g.config.decks) assert.ok(DECKS[d]?.length >= 15, `${id}: deck ${d} has cards`);
		const r = makeRoom(id, Math.max(g.players[0], 4));
		assert.ok(r.view(), `${id} renders a view`);
	}
});

test('imposter: timers keep the game moving and a leaving imposter ends the round', () => {
	const r = makeRoom('imposter', 3, { discuss: 0, clueRounds: 1 });
	r.tick(91_000); // nobody pressed ready
	assert.equal(r.view().phase, 'clue');
	r.tick(26_000); // first speaker silent
	assert.equal(r.view().clues[r.state.order[0]][0], '…');
	const imp = r.state.imposters[0];
	r.players = r.players.filter((p) => p.id !== imp);
	r.engine.leave(r.state, imp, r.ctx());
	assert.equal(r.view().phase, 'result');
	assert.equal(r.view().outcome.winner, 'crew');
});
