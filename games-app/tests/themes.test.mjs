// Per-game themes: every game gets a valid theme, and every background simulation runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/lib/games/catalog.js';
import { themeFor, THEME_PRESETS, THEMED_GAME_IDS } from '../src/lib/games/themes.js';
import { makeScene, SCENE_KINDS } from '../src/lib/client/scenes.js';

const HEX = /^#[0-9a-f]{6}$/i;
const INTROS = ['spin', 'roll', 'deal', 'pop', 'heartbeat', 'flicker', 'zoom', 'drop', 'bounce', 'glitch', 'breathe', 'spotlight', 'scan', 'clink'];

test('every catalog game resolves to a complete theme', () => {
	for (const g of CATALOG) {
		const t = themeFor(g);
		assert.ok(THEME_PRESETS[t.key], `${g.id}: unknown preset ${t.key}`);
		assert.equal(t.colors.length, 3, g.id);
		for (const c of t.colors) assert.match(c, HEX, `${g.id} colour ${c}`);
		for (const c of t.sim.colors || []) assert.match(c, HEX, `${g.id} sim colour ${c}`);
		assert.ok(SCENE_KINDS.includes(t.sim.kind), `${g.id}: sim ${t.sim.kind}`);
		assert.ok(INTROS.includes(t.intro), `${g.id}: intro ${t.intro}`);
		assert.ok(t.burst.length >= 2, `${g.id}: burst`);
	}
});

test('every game is themed on purpose, not by fallback', () => {
	const missing = CATALOG.filter((g) => !THEMED_GAME_IDS.includes(g.id)).map((g) => g.id);
	assert.deepEqual(missing, []);
	const stale = THEMED_GAME_IDS.filter((id) => !CATALOG.some((g) => g.id === id));
	assert.deepEqual(stale, [], 'theme map names games that no longer exist');
});

test('themes are varied, not one look for everything', () => {
	const keys = new Set(CATALOG.map((g) => themeFor(g).key));
	assert.ok(keys.size >= 25, `only ${keys.size} distinct themes`);
	assert.equal(themeFor(null).key, 'default');
});

// A canvas context that accepts any drawing call.
const fake = new Proxy(function () {}, {
	get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 10 : fake),
	apply: () => fake,
	set: () => true
});
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => fake }) };

test('every preset background simulation steps and draws', () => {
	for (const [key, p] of Object.entries(THEME_PRESETS)) {
		const scene = makeScene({ key, ...p });
		scene.resize(1280, 720);
		for (let i = 0; i < 90; i++) {
			scene.step(1 / 30);
			scene.draw(fake);
		}
		scene.resize(375, 812);
		scene.step(0.1);
		scene.draw(fake);
	}
});
