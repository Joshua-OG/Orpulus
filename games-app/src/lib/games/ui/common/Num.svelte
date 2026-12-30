<script>
	// A number that counts up/down to its new value and flashes "+N" when it grows.
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { untrack } from 'svelte';
	let { value = 0, duration = 650, delta = true } = $props();
	const num = (x) => (Number.isFinite(+x) ? +x : 0);
	const t = new Tween(untrack(() => num(value)), { duration: untrack(() => duration), easing: cubicOut });
	let gain = $state(0);
	let gainKey = $state(0);
	let prev = untrack(() => num(value));
	$effect(() => {
		const v = num(value);
		if (v === prev) return;
		if (delta && v > prev) {
			gain = v - prev;
			gainKey++;
		}
		prev = v;
		t.target = v;
	});
	const isInt = $derived(Number.isInteger(num(value)));
</script>

<span class="num" class:bump={gainKey > 0}>
	{#key gainKey}<span class="val" class:flash={gainKey > 0}>{isInt ? Math.round(t.current) : t.current.toFixed(1)}</span>{/key}
	{#if gain > 0}{#key gainKey}<span class="gain" aria-hidden="true">+{gain}</span>{/key}{/if}
</span>

<style>
	.num { position: relative; display: inline-block; font-variant-numeric: tabular-nums; }
	.val { display: inline-block; }
	.val.flash { animation: flash 0.6s var(--spring, ease-out); }
	.gain {
		position: absolute;
		left: 50%;
		bottom: 100%;
		color: var(--good);
		font-weight: 800;
		font-size: 0.85em;
		white-space: nowrap;
		pointer-events: none;
		animation: float-up 1.1s ease-out forwards;
	}
	@keyframes flash { 0% { transform: scale(1); } 35% { transform: scale(1.35); color: var(--good); } 100% { transform: scale(1); } }
	@keyframes float-up { 0% { opacity: 0; transform: translate(-50%, 6px); } 20% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -18px); } }
</style>
