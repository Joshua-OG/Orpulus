import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRoom } from './harness.mjs';
import { CATALOG } from '../src/lib/games/catalog.js';

for (const g of CATALOG.filter((x) => x.engine === 'quiz')) {
	test('quiz flow: ' + g.id, () => {
		const r = makeRoom(g.id, 3);
		let guard = 0;
		while (r.view().phase !== 'done' && guard++ < 200) {
			const v = r.view();
			if (v.phase === 'question') {
				if (v.question.type === 'type') r.as('p0', 'answer', { text: 'xyz' });
				else r.as('p0', 'answer', { choice: 0 });
				assert.ok(r.tryAs('p0', 'answer', { choice: 1 }));
				r.tick(70000); // timeout others
			} else r.tick(8000);
			assert.equal((v.question.answer ?? v.question.text) === undefined, v.phase === 'question', 'answer hidden during question');
		}
		assert.equal(r.view().phase, 'done');
		assert.equal(r.results.length, 3);
		r.views();
	});
}
