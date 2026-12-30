<script>
  import {room} from '#lib/client/room.svelte.js';
  import {act, nameOf} from './common/act.svelte.js';
  import Err from './common/Err.svelte';
  let {tv = false} = $props();
  const v = $derived(room.view);
  const myTurn = $derived(v.actor === room.me && !tv);
  let color = $state('Ruby');
</script>
<section class="panel table">
  <div>
    <div class="muted small">Discard pile</div>
    <div class="card face" data-color={v.top.color}>{v.top.rank}<small>{v.top.color}</small></div>
  </div>
  <div aria-live="polite">
    <h2>{myTurn ? 'Your turn' : nameOf(v.actor) + '’s turn'}</h2>
    <p>Match <b>{v.color}</b> or <b>{v.top.rank}</b>, or play a wild.</p>
    {#if v.lastMove}<p>{v.lastMove}</p>{/if}
    {#each v.counts as p}<span class="chip">{nameOf(p.id)} · {p.count} {p.count === 1 ? 'card' : 'cards'}</span>{/each}
  </div>
</section>
{#if !tv}
  <h2>Your hand</h2>
  {#if v.hand.some(c => c.color === 'Wild')}<label>Color to call with a wild <select bind:value={color}>{#each v.colors as c}<option>{c}</option>{/each}</select></label>{/if}
  <div class="hand">
    {#each v.hand as c,i}
      <button class="card" data-color={c.color} disabled={!myTurn || !c.legal}
        aria-label={'Play ' + c.color + (c.color === 'Wild' ? '' : ' ' + c.rank)}
        onclick={() => act('play', {index:i,color})}>{c.rank}<small>{c.color}</small></button>
    {/each}
  </div>
  <button class="btn primary mt" disabled={!myTurn} onclick={() => act('draw')}>Draw one and pass</button>
{/if}
<Err />
<style>
  .table {display:flex;align-items:center;gap:1.3rem;flex-wrap:wrap}
  .hand {display:grid;grid-template-columns:repeat(auto-fill,minmax(5rem,1fr));gap:.55rem;margin-top:.8rem}
  .card {color:#fff;background:#59417e;border:2px solid #ffffff8a;border-radius:.8rem;display:grid;align-content:center;justify-items:center;gap:.15rem;font-size:1.35rem;font-weight:750;min-height:5.5rem}
  .card[data-color=Ruby] {background:#982847}.card[data-color=Gold] {background:#795309}
  .card[data-color=Jade] {background:#146652}.card[data-color=Sky] {background:#235c99}
  .card small {font-size:.8rem;font-weight:500}.card:disabled {opacity:.62}
  .face {min-width:6rem;min-height:7rem;margin-top:.3rem;font-size:1.8rem}
</style>
