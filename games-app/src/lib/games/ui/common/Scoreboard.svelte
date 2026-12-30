<script>
	import { flip } from 'svelte/animate';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import PlayerChip from './PlayerChip.svelte';
	import Num from './Num.svelte';
	import TeamTotals from './TeamTotals.svelte';
	import { page } from '$app/state';
	let { scores = {}, label = 'pts', highlight = null, compact = false, lowWins = false } = $props();
	const rows = $derived(Object.entries(scores).sort((a, b) => (lowWins ? a[1] - b[1] : b[1] - a[1])));
</script>

<!-- On the TV page the status strip already shows team totals. -->
{#if !lowWins && !page.route.id?.endsWith('/tv')}<TeamTotals {scores} />{/if}
<div class="sb" class:compact>
	{#each rows as [id, s], i (id)}
		<div class="r" class:hl={highlight === id} class:lead={i === 0 && s !== 0} animate:flip={{ duration: 450, easing: cubicOut }} in:fly={{ y: 10, duration: 300, delay: i * 40 }}>
			<span class="rank">{#if i === 0 && s !== 0}<span class="crown">👑</span>{:else}{i + 1}{/if}</span>
			<PlayerChip {id} size="sm" />
			<span class="spacer"></span>
			<b><Num value={s} /></b><span class="dim small">{label}</span>
		</div>
	{/each}
</div>

<style>
	.sb { display: flex; flex-direction: column; gap: 0.3rem; }
	.r { display: flex; align-items: center; gap: 0.5rem; padding: 0.4rem 0.6rem; border-radius: 10px; background: var(--panel); transition: background 0.3s; }
	.r.hl { background: rgba(167, 139, 250, 0.2); }
	.r.lead { background: linear-gradient(90deg, rgba(250, 204, 21, 0.16), var(--panel) 70%); }
	.r.hl.lead { background: linear-gradient(90deg, rgba(250, 204, 21, 0.2), rgba(167, 139, 250, 0.2) 70%); }
	.rank { width: 1.6rem; text-align: center; color: var(--muted); font-weight: 700; }
	.crown { display: inline-block; animation: crown 2.4s ease-in-out infinite; }
	@keyframes crown { 0%, 100% { transform: rotate(-8deg) translateY(0); } 50% { transform: rotate(8deg) translateY(-2px); } }
	.compact .r { padding: 0.25rem 0.5rem; }
	b { font-variant-numeric: tabular-nums; }
</style>
