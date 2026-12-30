import { removeSeat } from './_turnOrder.js';
import { assert, nameOf } from './_util.js';

const colors = ['Ruby', 'Gold', 'Jade', 'Sky'];
const ranks = [...Array.from({length: 10}, (_, i) => String(i)), 'Skip', 'Reverse', '+2'];
const legal = (card, state) => card.color === 'Wild' || card.color === state.color || card.rank === state.top.rank;

function take(s, ctx, id, count) {
  const before = s.hands[id].length;
  for (let i = 0; i < count; i++) {
    if (!s.stock.length) s.stock = ctx.shuffle(s.discard.splice(0));
    if (!s.stock.length) break;
    s.hands[id].push(s.stock.pop());
  }
  return s.hands[id].length - before;
}
function advance(s) { s.turn = (s.turn + s.dir + s.order.length) % s.order.length; }

export default {
  setup(ctx) {
    const cards = colors.flatMap(color => ranks.flatMap(rank => Array.from({length: rank === '0' ? 1 : 2}, () => ({color, rank}))));
    for (let i = 0; i < 4; i++) cards.push({color:'Wild',rank:'Wild'});
    const order = ctx.shuffle(ctx.players.map(p => p.id));
    const stock = ctx.shuffle(cards);
    const top = stock.splice(stock.findIndex(card => /^\d$/.test(card.rank)),1)[0];
    const s = {stock, top, color:top.color, order, hands:{}, turn:0, dir:1, discard:[], over:false};
    for (const id of order) { s.hands[id] = []; take(s,ctx,id,7); }
    return s;
  },
  leave(s, id, ctx) {
    if (s.over || !s.hands[id]) return;
    s.discard.push(...s.hands[id]);
    delete s.hands[id];
    removeSeat(s, id, s.dir);
    if (s.order.length === 1) {
      s.over = true;
      ctx.finish([{playerId:s.order[0], score:1}]);
    }
  },
  action(s,a,ctx) {
    assert(!s.over && a.playerId === s.order[s.turn], 'Wait for your turn');
    const player = nameOf(ctx, a.playerId);
    if (a.type === 'draw') {
      const drawn = take(s,ctx,a.playerId,1);
      s.lastMove = drawn ? player + ' drew one and passed.' : player + ' passed. The pile is empty.';
      advance(s);
      return;
    }
    const hand = s.hands[a.playerId];
    const card = hand[a.index];
    assert(a.type === 'play' && Number.isInteger(a.index) && card && legal(card,s), 'Choose a matching card');
    if (card.color === 'Wild') assert(colors.includes(a.color), 'Choose a color');
    hand.splice(a.index,1); s.discard.push(s.top); s.top = card;
    s.color = card.color === 'Wild' ? a.color : card.color;
    if (!hand.length) {
      s.over = true;
      return ctx.finish(s.order.map(id => ({playerId:id, score:id === a.playerId ? 1 : 0})));
    }
    if (card.rank === 'Reverse') s.dir *= -1;
    advance(s);
    const next = s.order[s.turn];
    s.lastMove = player + ' played ' + card.color + ' ' + card.rank + '.';
    if (card.rank === 'Wild') s.lastMove = player + ' called ' + s.color + ' with a wild.';
    if (card.rank === 'Reverse') s.lastMove = player + ' reversed the direction of play.';
    if (card.rank === 'Skip') s.lastMove = player + ' skipped ' + nameOf(ctx,next) + '.';
    if (card.rank === '+2') {
      const drawn = take(s,ctx,next,2);
      s.lastMove = nameOf(ctx,next) + ' drew ' + drawn + ' and missed a turn.';
    }
    if (card.rank === '+2' || card.rank === 'Skip' || (card.rank === 'Reverse' && s.order.length === 2)) advance(s);
  },
  view(s,me) {
    return { actor:s.over ? null : s.order[s.turn], lastMove:s.lastMove, top:s.top, color:s.color, colors, hand:(s.hands[me] || []).map(c => ({...c,legal:legal(c,s)})),
      counts:s.order.map(id => ({id,count:s.hands[id].length})) };
  }
};
