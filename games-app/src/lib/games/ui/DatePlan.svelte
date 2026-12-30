<script>
  import { room } from '#lib/client/room.svelte.js';
  import { act } from './common/act.svelte.js';
  import Err from './common/Err.svelte';
  let { tv = false } = $props();
  const v = $derived(room.view);
  const itinerary = $derived(v.plan ? ['Our date night', ...v.stages.map(([label], i) => label + ' · ' + (v.selected[i] || 'Decide together'))].join('\n') : '');
</script>

{#if v.plan}
  <h1 class="gradient-text">Our date night</h1>
  <div class="itinerary">{#each v.stages as [label], i}
    <section class="panel"><h2>{label}</h2><p aria-live="polite">{v.selected[i] || 'Decide together'}</p>
      {#if !tv && v.plan[i].length > 1}
        <label>Choose a shared pick for {label.toLowerCase()}
          <select value={v.selected[i]} onchange={e => act('choose', {stage:i, choice:e.currentTarget.value})}>
            {#each v.plan[i] as choice}<option value={choice}>{choice}</option>{/each}
          </select>
        </label>
      {/if}
    </section>
  {/each}</div>
  {#if !tv}<a class="btn mt" download="our-date-night.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(itinerary)}>Save itinerary</a>{/if}
  {#if !tv && room.isHost}<button class="btn primary mt" onclick={() => act('end')}>Finish date plan</button>{/if}
{:else if tv || v.locked}
  <div class="panel center"><h1>Date night for two</h1><p>{v.ready} of 2 plans locked in</p><p>Your shared picks appear here when both phones are ready.</p>
  {#if !tv}<button class="btn" onclick={() => act('edit')}>Edit my picks</button>{/if}</div>
{:else}
  <h1>Plan our date</h1><p>Pick every option you’d enjoy. Only shared picks appear on the TV.</p>
  {#each v.stages as [label, choices], i}<section class="panel mt"><h2>{label}</h2><div class="picks">{#each choices as choice}<button class="btn" aria-pressed={v.mine[i]?.includes(choice) || false} onclick={() => act('toggle', { stage: i, choice })}>{choice}</button>{/each}</div></section>{/each}
  <button class="btn primary mt" disabled={!v.stages.every((_, i) => v.mine[i]?.length)} onclick={() => act('ready')}>Lock my picks</button>
{/if}
<Err />
<style>
  .picks,.itinerary {display:grid;gap:.65rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))}
  .picks button {min-height:48px;white-space:normal}
  [aria-pressed=true] {outline:2px solid #f9a8d4;background:#673455;color:white}
  .itinerary p {font-size:clamp(1.25rem,3vw,2.4rem);margin:.4rem 0}
</style>
