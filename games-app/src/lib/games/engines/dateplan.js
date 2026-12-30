import { assert } from './_util.js';
import { isPlayer } from './_phase.js';

const stages = [
  ['When', ['Tonight', 'Tomorrow evening', 'This weekend', 'Pick a day together']],
  ['Dinner', ['Cook a new recipe', 'Picnic for two', 'Try a neighborhood restaurant', 'Order our favorite takeout']],
  ['Activity', ['Sunset photo walk', 'Board game showdown', 'Movie and homemade popcorn', 'Make a playlist for each other']],
  ['Dessert', ['Share an ice cream', 'Bake cookies together', 'Tea under the stars', 'Skip dessert']]
];

function mutualChoices(state, players, stage) {
  return stages[stage][1].filter(choice => players.every(p => state.votes[p.id]?.[stage].includes(choice)));
}

export default {
  setup() { return { votes: {}, ready: {}, selected: {} }; },
  action(state, a, ctx) {
    const id = a.playerId;
    assert(isPlayer(ctx, id), 'Players only');
    const revealed = ctx.players.length === 2 && ctx.players.every(p => state.ready[p.id]);
    if (a.type === 'end') {
      assert(id === ctx.hostId && revealed, 'Finish after the reveal');
      return ctx.finish(ctx.players.map(p => ({ playerId: p.id, score: 0 })), { recap: 'Your date is planned' });
    }
    if (a.type === 'choose') {
      assert(revealed, 'Lock both plans first');
      assert(Number.isInteger(a.stage) && stages[a.stage] && mutualChoices(state, ctx.players, a.stage).includes(a.choice), 'Choose a shared pick');
      state.selected[a.stage] = a.choice;
      return;
    }
    assert(!revealed, 'Plan revealed');
    const votes = state.votes[id] ||= stages.map(() => []);
    if (a.type === 'edit') { delete state.ready[id]; return; }
    assert(!state.ready[id], 'Unlock your choices first');
    if (a.type === 'ready') {
      assert(votes.every(group => group.length), 'Choose something for every part');
      state.ready[id] = true;
      return;
    }
    assert(a.type === 'toggle' && Number.isInteger(a.stage) && stages[a.stage]?.[1].includes(a.choice), 'Invalid choice');
    const group = votes[a.stage];
    votes[a.stage] = group.includes(a.choice) ? group.filter(x => x !== a.choice) : [...group, a.choice];
  },
  view(state, me, ctx) {
    const ready = ctx.players.filter(p => state.ready[p.id]).length;
    const plan = ready === 2 ? stages.map((_, i) => mutualChoices(state, ctx.players, i)) : null;
    const selected = plan?.map((choices, i) => choices.includes(state.selected[i]) ? state.selected[i] : choices[0] ?? null);
    return { stages, selected, mine: state.votes[me] || [], locked: !!state.ready[me], ready,
      plan };
  }
};
