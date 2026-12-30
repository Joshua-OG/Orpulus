<script>
	// On-screen controls for arcade games. buttons: [{ key, label, wide? }]
	let { buttons = [], onpress, onrelease = () => {} } = $props();
</script>

<div class="pad">
	{#each buttons as b}
		<button class="btn pbtn" class:wide={b.wide} onpointerdown={(e) => { e.preventDefault(); onpress(b.key); }} onpointerup={() => onrelease(b.key)} onpointerleave={() => onrelease(b.key)} oncontextmenu={(e) => e.preventDefault()}>{b.label}</button>
	{/each}
</div>

<style>
	.pad { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; margin-top: 0.8rem; user-select: none; touch-action: none; }
	.pbtn { min-width: 3.6rem; height: 3.6rem; font-size: 1.4rem; }
	.pbtn.wide { min-width: 7rem; }
</style>
