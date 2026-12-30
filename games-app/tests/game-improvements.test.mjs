import assert from 'node:assert/strict';
import test from 'node:test';
import { makeRoom } from './harness.mjs';
import { turnOf } from '../src/lib/client/turn.js';

function remove(room, id) {
  room.players.splice(room.players.findIndex(p => p.id === id), 1);
  room.engine.leave(room.state, id, room.ctx());
}

for (const direction of [-1, 1]) {
  for (const removed of [0, 1, 2]) {
    test('Ocho keeps play order after seat ' + removed + ' leaves in direction ' + direction, () => {
      const room = makeRoom('ocho', 3);
      const state = room.state;
      state.turn = 1;
      state.dir = direction;
      const before = [...state.order];
      const id = before[removed];
      remove(room,id);
      const expected = removed !== 1 ? before[1] : before[1 + direction];
      assert.equal(turnOf(room.view(),room.players),expected);
      assert.deepEqual(room.view().hand,[]);
      assert.ok(!room.view().counts.some(p => p.id === id));
      assert.equal(state.stock.length + state.discard.length + 1 + Object.values(state.hands).flat().length,104);
      room.as(expected,'draw');
      assert.notEqual(room.view().actor,expected);
      remove(room,expected);
      assert.equal(room.results.length,1);
      assert.equal(room.view().actor,null);
    });
  }
}

test('Ocho reports a draw-two effect without showing drawn cards on TV', () => {
  const r = makeRoom('ocho',3);
  const actor = r.view().actor;
  const target = r.state.order[1];
  const before = r.state.hands[target].length;
  r.state.hands[actor][0] = {color:r.state.color,rank:'+2'};
  r.as(actor,'play',{index:0});
  assert.equal(r.state.hands[target].length,before+2);
  assert.match(r.view().lastMove,/drew 2 and missed a turn/);
  assert.equal(r.view().actor,r.state.order[2]);
  assert.deepEqual(r.view().hand,[]);
});

for (const game of ['dungeons-dragons-pg13','dungeons-dragons-after-dark']) {
  test(game + ' hands leadership on and clears the TV turn at the ending', () => {
    const r=makeRoom(game,3);
    remove(r,r.view().actor);
    for (let i=0;i<4;i++) {
      const actor=turnOf(r.view(),r.players);
      assert.equal(actor,r.players[i%2].id);
      r.as(actor,'roll',{pick:1,role:1});
    }
    assert.equal(turnOf(r.view(),r.players),null);
    assert.ok(r.view().ending);
  });
}

test('date-night selection syncs only shared choices after both ballots lock', () => {
  const r=makeRoom('date-night-planner',2);
  const {stages}=r.view();
  for (const player of r.players) {
    for (const [i,[,choices]] of stages.entries()) {
      r.as(player.id,'toggle',{stage:i,choice:choices[0]});
    }
    r.as(player.id,'toggle',{stage:1,choice:stages[1][1][1]});
    if (player===r.players[0]) r.as(player.id,'toggle',{stage:1,choice:stages[1][1][2]});
    assert.equal(r.view().selected,undefined);
    assert.throws(()=>r.as(player.id,'choose',{stage:1,choice:stages[1][1][1]}));
    r.as(player.id,'ready');
  }
  const desired=stages[1][1][1];
  r.as('p1','choose',{stage:1,choice:desired});
  for (const id of [null,'p0','p1']) assert.equal(r.view(id).selected[1],desired);
  assert.throws(()=>r.as('p0','choose',{stage:1,choice:stages[1][1][2]}));
  assert.throws(()=>r.as('spectator','choose',{stage:1,choice:desired}));
  assert.deepEqual(r.view().mine,[]);
});
