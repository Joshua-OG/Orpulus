<script>
 import {room} from '#lib/client/room.svelte.js';
 import {act,nameOf} from './common/act.svelte.js';
 import Err from './common/Err.svelte';
 let {tv=false}=$props();
 const v=$derived(room.view);
 let role=$state(0);
</script>
<div class="panel">
{#if v.done}<h2>Campaign ending</h2><p>{v.ending}</p><p>{v.wins} of 4 encounters won</p>
{#if !tv && room.isHost}<button class="btn primary" onclick={()=>act('finish')}>Finish campaign</button>{/if}
{:else}<p>Encounter {v.log.length+1} of 4 · {nameOf(v.actor)} leads</p><h2>{v.scene[0]}</h2><p>{v.scene[1]}</p>
{#if !tv && v.actor===room.me}
{#if v.role===undefined}<label>Choose your class <select bind:value={role}><option value={0}>Fighter · Strength</option><option value={1}>Bard · Charm</option><option value={2}>Mage · Magic</option></select></label>{/if}
<div class="stack mt">{#each v.scene.slice(2) as action,i}<button class="btn" onclick={()=>act('roll',{pick:i,role})}>{action} · {['Strength','Charm','Magic'][i]} +{(v.role??role)===i?5:1}</button>{/each}</div>{/if}{/if}</div>
{#each [...v.log].reverse() as r}<p class="panel">{nameOf(r.id)} · {r.choice}<br/>d20 {r.die} + {r.bonus} against {r.target} · {r.pass?'Success':'Setback'}</p>{/each}<Err />
