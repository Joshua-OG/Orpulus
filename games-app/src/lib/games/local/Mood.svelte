<script>
	const VIBES = {
		candle: { name: '🕯️ Candlelight', colors: ['#7c2d12', '#c2410c', '#f59e0b'], music: ['Slow acoustic soul', 'Neo-soul & R&B slow jams', 'Jazz ballads'], lines: ['Tell me about a moment you felt completely at ease with me.', 'What\'s something about tonight you\'ve been looking forward to?'] },
		ocean: { name: '🌊 Moonlit ocean', colors: ['#0c4a6e', '#0369a1', '#22d3ee'], music: ['Ambient chill', 'Dream pop', 'Downtempo electronica'], lines: ['If we could teleport anywhere right now, where would we wake up?', 'What does a perfect lazy Sunday with me look like?'] },
		rose: { name: '🌹 Velvet rose', colors: ['#500724', '#be185d', '#f472b6'], music: ['Classic love songs', 'Bossa nova', 'Smooth R&B'], lines: ['What was the first thing you noticed about me?', 'What\'s a compliment you\'ve never told me?'] },
		aurora: { name: '🌌 Aurora', colors: ['#1e1b4b', '#7c3aed', '#10b981'], music: ['Cinematic piano', 'Lo-fi beats', 'Ethereal ambient'], lines: ['What\'s a dream you haven\'t told many people?', 'Where do you see us in five years — the fun version?'] },
		party: { name: '🎉 Party glow', colors: ['#db2777', '#7c3aed', '#06b6d4'], music: ['Disco & funk', 'Throwback party hits', 'Dance pop'], lines: ['Dance with me — whoever stops first picks the next song.', 'What song always gets you on the dance floor?'] }
	};
	let vibe = $state(null);
	let full = $state(false);
	let speed = $state(8);
	let el;
	async function go(k) {
		vibe = k;
		full = true;
		try { await el?.requestFullscreen?.(); } catch {}
		try { await navigator.wakeLock?.request('screen'); } catch {}
	}
	function exit() { full = false; document.fullscreenElement && document.exitFullscreen(); }
	const v = $derived(vibe ? VIBES[vibe] : null);
	const line = $derived(v ? v.lines[Math.floor(Math.random() * v.lines.length)] : '');
</script>

<div bind:this={el} class:full>
	{#if full && v}
		<button class="light" style="--a:{v.colors[0]};--b:{v.colors[1]};--c:{v.colors[2]};--t:{speed}s" onclick={exit} aria-label="Exit mood light">
			<div class="hint">tap to exit</div>
		</button>
	{:else}
		<div class="narrow">
			<h2>🎶 Set the mood</h2>
			<div class="choice-grid">
				{#each Object.entries(VIBES) as [k, x]}
					<button class="choice-btn vibe" style="background:linear-gradient(135deg, {x.colors.join(', ')})" onclick={() => (vibe = k)} class:selected={vibe === k}><b>{x.name}</b></button>
				{/each}
			</div>
			{#if v}
				<div class="panel mt stack">
					<div><div class="label">🎧 Playlist ideas</div>{#each v.music as m}<span class="chip">{m}</span> {/each}</div>
					<div><div class="label">💬 Opening line</div><p class="big">"{line}"</p></div>
					<div class="row"><span class="small">Glow speed</span><input type="range" min="3" max="20" bind:value={speed} style="width:10rem" /></div>
					<button class="btn primary large" onclick={() => go(vibe)}>✨ Turn screen into mood light</button>
					<p class="tiny dim">Tip: dim your room, turn the brightness down, and cast this page to the TV.</p>
				</div>
			{/if}
		</div>
	{/if}
</div>

<style>
	.full { position: fixed; inset: 0; z-index: 100; }
	.light { position: absolute; inset: 0; border: none; cursor: pointer; background: radial-gradient(circle at 30% 30%, var(--c), transparent 60%), radial-gradient(circle at 70% 70%, var(--b), transparent 60%), var(--a); background-size: 200% 200%; animation: drift var(--t) ease-in-out infinite alternate; }
	@keyframes drift { 0% { background-position: 0% 0%; filter: brightness(0.8); } 100% { background-position: 100% 100%; filter: brightness(1.1); } }
	.hint { position: absolute; bottom: 1rem; width: 100%; text-align: center; color: #fff4; font-size: 0.8rem; }
	.vibe { color: #fff; min-height: 5rem; text-shadow: 0 1px 4px #000; }
</style>
