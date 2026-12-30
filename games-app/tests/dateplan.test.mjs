import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../src/lib/games/engines/dateplan.js';
test('two phones reveal only mutual itinerary choices to the TV', () => {
  const ctx = {players:[{id:'a'},{id:'b'}],hostId:'a'};
  const s = engine.setup();
  const view = () => engine.view(s, null, ctx);
  const act = (playerId,type,extra={}) => engine.action(s,{playerId,type,...extra},ctx);
  for (const id of ['a','b']) {
    view().stages.forEach(([,items],stage) => act(id,'toggle',{stage,choice:items[stage === 2 && id === 'b' ? 1 : 0]}));
    assert.equal(view().plan,null);
    assert.deepEqual(view().mine,[]);
    act(id,'ready');
  }
  assert.deepEqual(view().plan,[['Tonight'],['Cook a new recipe'],[],['Share an ice cream']]);
  assert.throws(()=>act('a','edit'));
});
