<script>
	import { room } from '#lib/client/room.svelte.js';
	import { onDestroy } from 'svelte';
	let { deadline, total = 0, size = 'md' } = $props();
	let left = $state(0);
	const tick = () => (left = deadline ? Math.max(0, deadline - room.serverNow()) : 0);
	const iv = setInterval(tick, 200);
	onDestroy(() => clearInterval(iv));
	$effect(() => {
		deadline;
		tick();
	});
	const secs = $derived(Math.ceil(left / 1000));
	const pct = $derived(total ? Math.min(100, (left / (total * 1000)) * 100) : 100);
</script>

{#if deadline}
	<div class="cd {size}" class:low={secs <= 5 && secs > 0} class:out={secs === 0}>
		{#key secs}<span class="num">{secs}</span>{/key}
		{#if total}<div class="bar"><div style="transform:scaleX({pct / 100})"></div></div>{/if}
	</div>
{/if}

<style>
	.cd { display: inline-flex; flex-direction: column; align-items: center; gap: 0.2rem; min-width: 3.5rem; }
	.num { display: inline-block; font-family: var(--display); font-weight: 700; font-size: 1.6rem; font-variant-numeric: tabular-nums; }
	.lg .num { font-size: 3rem; }
	/* Last five seconds: each second lands with a red thump. */
	.low .num { color: var(--bad); animation: tick 0.45s var(--spring); text-shadow: 0 0 18px rgba(248, 113, 113, 0.6); }
	.out .num { color: var(--dim); }
	.bar { width: 100%; height: 5px; border-radius: 3px; background: var(--panel-2); overflow: hidden; }
	/* scaleX instead of width: animates on the GPU without re-layout every 200 ms. */
	.bar div { height: 100%; background: var(--grad); transform-origin: left; transition: transform 0.2s linear, background 0.3s; }
	.low .bar div { background: var(--bad); }
</style>
