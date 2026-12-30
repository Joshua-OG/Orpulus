// The explicit tier stays where it belongs: only PIN-locked Intimate games can reach 🔥 XXX cards,
// and group games stay talk-only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/lib/games/catalog.js';
import { DECKS } from '../src/lib/games/content/decks.js';
import { byHeat } from '../src/lib/games/engines/_util.js';

const decksOf = (g) => [...(g.config?.decks || []), ...(typeof g.config?.items === 'string' && g.config.items !== 'desires' ? [g.config.items] : [])];
const heatChoices = (g) => (g.options || []).find((o) => o.key === 'heat')?.choices.map((c) => c.value) || [];

test('only PIN-locked intimate games offer the XXX heat', () => {
	for (const g of CATALOG) {
		if (heatChoices(g).includes('xxx')) assert.equal(g.rating, 'intimate', `${g.id} offers XXX but is ${g.rating}`);
	}
	const offering = CATALOG.filter((g) => heatChoices(g).includes('xxx')).map((g) => g.id);
	for (const id of ['spark-deck', 'sensual-tod', 'wheel-pleasure', 'dice-romance', 'position-roulette', 'filthy-mouth', 'tease-deny', 'power-play']) assert.ok(offering.includes(id), `${id} should offer XXX`);
});

test('XXX cards only live in decks that intimate games use', () => {
	const xxxDecks = Object.entries(DECKS).filter(([, list]) => list.some((c) => c.heat === 'xxx')).map(([k]) => k);
	assert.ok(xxxDecks.length >= 7, `xxx decks: ${xxxDecks}`);
	for (const g of CATALOG) {
		if (g.rating === 'intimate') continue;
		for (const d of decksOf(g)) assert.ok(!xxxDecks.includes(d), `${g.id} (${g.rating}) uses deck ${d} which has XXX cards`);
	}
});

test('at the default "hot" ceiling, no XXX card can be drawn', () => {
	for (const list of Object.values(DECKS)) assert.ok(byHeat(list, 'hot').every((c) => c.heat !== 'xxx'));
	assert.ok(byHeat(DECKS.spark, 'xxx').some((c) => c.heat === 'xxx'));
});

test('new filthy decks are full and every referenced deck exists', () => {
	for (const g of CATALOG) for (const d of decksOf(g)) assert.ok(DECKS[d]?.length, `${g.id}: missing deck ${d}`);
	const min = { positions: 30, 'filthy-mouth': 25, 'tease-deny': 20, 'power-play': 20, 'kink-menu': 45, 'never-filthy': 40, 'most-likely-filthy': 25, 'wyr-filthy': 20 };
	for (const [k, n] of Object.entries(min)) assert.ok(DECKS[k].length >= n, `${k} has ${DECKS[k].length}`);
	for (const c of DECKS['wyr-filthy']) assert.ok(c.a && c.b, `wyr-filthy card missing a side: ${JSON.stringify(c)}`);
});

test('group filthy games are talk-only and never XXX', () => {
	for (const id of ['never-filthy', 'most-likely-filthy', 'wyr-filthy']) {
		const g = CATALOG.find((x) => x.id === id);
		assert.equal(g.rating, 'adult');
		assert.ok(['tally', 'who', 'choice'].includes(g.config.mode), `${id} must be a vote/confession game`);
		assert.ok(DECKS[g.config.decks[0]].every((c) => c.heat !== 'xxx'));
	}
});

test('hard lines: no breath play, age-play or family role-play anywhere in the adult decks', () => {
	const banned = /\b(chok\w*|strangl\w*|teen|schoolgirl|daddy|mommy|step-?(sister|brother|mom|dad)|drunk sex|passed out|asleep)\b/i;
	for (const [k, list] of Object.entries(DECKS)) {
		for (const c of list) {
			if (!['hot', 'xxx'].includes(c.heat)) continue;
			const text = c.text ?? `${c.a} ${c.b}`;
			assert.ok(!banned.test(text), `${k}: "${text}"`);
		}
	}
});
