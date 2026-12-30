<script>
	import { onMount, untrack } from 'svelte';
	import { DECKS } from '#lib/games/content/decks.js';
	import { load, save } from './_store.js';
	let { user, config } = $props();

	const reels = untrack(() => config.reels || []);
	let vals = $state(reels.map(() => '❔'));
	let locked = $state(reels.map(() => false));
	let spinning = $state(reels.map(() => false));
	let saved = $state([]);
	let lever = $state(false);
	const key = untrack(() => `slots:${config.saveKey || 'default'}`);

	onMount(async () => { saved = await load(user, key, []); });
	const pick = (deck) => { const d = DECKS[deck] || []; return d[Math.floor(Math.random() * d.length)]?.text ?? '—'; };
	function spin() {
		lever = true; setTimeout(() => (lever = false), 300);
		reels.forEach((r, i) => {
			if (locked[i]) return;
			spinning[i] = true;
			let n = 0;
			const iv = setInterval(() => { vals[i] = pick(r.deck); if (++n > 8 + i * 5) { clearInterval(iv); spinning[i] = false; navigator.vibrate?.(15); } }, 70);
		});
	}
	function keep() {
		if (vals.includes('❔')) return;
		saved = [{ at: new Date().toLocaleDateString(), vals: [...vals], done: false }, ...saved];
		save(user, key, saved);
	}
	const toggleDone = (s) => { s.done = !s.done; save(user, key, saved); };
	const remove = (s) => { saved = saved.filter((x) => x !== s); save(user, key, saved); };
</script>

<div class="narrow center">
	<div class="machine">
		{#each reels as r, i}
			<div class="reel" class:spin={spinning[i]} class:locked={locked[i]}>
				<div class="tiny muted">{r.label}</div>
				<div class="val">{vals[i]}</div>
				<button class="btn small ghost" onclick={() => (locked[i] = !locked[i])}>{locked[i] ? '🔒 Locked' : '🔓 Lock'}</button>
			</div>
		{/each}
	</div>
	<div class="row mt" style="justify-content:center">
		<button class="btn primary xl lever" class:pull={lever} onclick={spin} disabled={spinning.some(Boolean)}>🎰 Spin</button>
		<button class="btn large" onclick={keep} disabled={vals.includes('❔') || spinning.some(Boolean)}>💾 Save this</button>
	</div>
	{#if saved.length}
		<h3 class="mt2">⭐ Saved ideas</h3>
		<div class="stack">
			{#each saved as s}
				<div class="panel row between" class:done={s.done}>
					<span class="small" style="text-align:left">{s.vals.join(' · ')}</span>
					<span class="row"><button class="btn small" onclick={() => toggleDone(s)}>{s.done ? '↩️' : '✅ Did it'}</button><button class="btn small ghost" onclick={() => remove(s)}>✕</button></span>
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	.machine { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.6rem; padding: 1rem; border-radius: 20px; background: linear-gradient(#7c2d12, #431407); border: 4px solid #f59e0b; box-shadow: 0 0 40px #f59e0b55; }
	.reel { background: #fffbeb; color: #1c1917; border-radius: 12px; padding: 0.7rem; min-height: 9rem; display: flex; flex-direction: column; justify-content: space-between; gap: 0.4rem; }
	.reel .val { font-weight: 800; font-size: 1.1rem; }
	.reel .btn { color: #57534e; }
	.reel.spin .val { filter: blur(1.5px); }
	.reel.locked { outline: 3px solid #16a34a; }
	.lever.pull { transform: translateY(4px) scale(0.97); }
	.done { opacity: 0.55; }
</style>
