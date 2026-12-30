import { assert, nextTurn } from './_util.js';

import { removeSeat } from './_turnOrder.js';

const campaigns = {
  glass: [
    ['The bell beneath the lake','The drowned bell rings once for each missing villager. A ferryman offers passage for a memory.', 'Row through the reeds','Trade a childhood song','Read the ripples'],
    ['The upside-down archive','Books roost like bats. The only map is folded into the wings of a paper owl.', 'Climb the shelves','Befriend the owl','Unfold a decoy'],
    ['The dragon at the sluice','A glass dragon plugs the floodgate with its tail. It fears its first flight.', 'Lift the gate','Teach it a lullaby','Weave a wind spell'],
    ['The midnight bell','The tower rises. Break the enchantment before the last toll turns the village to glass.', 'Catch the clapper','Call the missing home','Reverse the rune']
  ],
  velvet: [
    ['The Velvet Vice','A devil in a dinner jacket confiscates your shadows at the door of his scandalous midnight club.', 'Crash the velvet rope','Flirt past the bouncer','Forge a VIP seal'],
    ['Dirty laundry','An enchanted corset is blackmailing half the court. Its ledger is hidden in the coat check.', 'Wrestle the coat rack','Trade a filthy limerick','Charm the hangers'],
    ['The boudoir mimic','A four-poster bed bares its fangs and demands gossip as rent.', 'Pin its tassels','Roast its last lover','Hex its silk sheets'],
    ['Last call in hell','The hostess holds your shadows in her champagne flute. The house band strikes its last chord.', 'Swing from the chandelier','Seduce the spotlight','Enchant the bubbles']
  ]
};
export default {
  setup(ctx) { return { order:ctx.players.map(p=>p.id), turn:0, step:0, wins:0, log:[], done:false, role:{} }; },
  leave(s,id) {
    removeSeat(s,id);
    delete s.role[id];
  },
  action(s,a,ctx) {
    const id=a.playerId;
    assert(s.order.includes(id),'Players only');
    if (a.type==='finish') {
      assert(s.done && id===ctx.hostId,'Host finishes the campaign');
      return ctx.finish(s.order.map(playerId=>({playerId,score:s.wins})));
    }
    assert(!s.done && id===s.order[s.turn],'Wait for your turn');
    const choices=campaigns[ctx.config.campaign][s.step];
    assert(a.type==='roll' && Number.isInteger(a.pick) && a.pick>=0 && a.pick<3,'Choose an approach');
    const role=s.role[id] ?? a.role;
    assert([0,1,2].includes(role),'Choose a class');
    s.role[id]=role;
    const die=1+ctx.randInt(20), bonus=role===a.pick?5:1, target=10+s.step;
    const pass=die+bonus>=target;
    s.log.push({id,choice:choices[a.pick+2],die,bonus,target,pass});
    if(pass) s.wins++;
    s.step++;
    s.done=s.step===campaigns[ctx.config.campaign].length;
    s.turn=nextTurn(s.order,s.turn,ctx);
  },
  view(s,me,ctx) {
    const velvet=ctx.config.campaign==='velvet';
    return { actor:s.done ? null : s.order[s.turn], role:s.role[me], scene:campaigns[ctx.config.campaign][s.step], log:s.log, wins:s.wins, done:s.done,
      ending:s.done?(s.wins>=3?(velvet?'You steal back your shadows and the devil picks up your tab.':'The bell falls silent. The villagers return on the wings of a glass dragon.'):(velvet?'You escape at dawn. Your shadows stay behind to headline the cabaret.':'The village survives, but the glass dragon carries the tower away in its claws.')):'' };
  }
};
