<script>
	// Standard game layout: header (title / timer), main, side (scores).
	let { title = '', sub = '', children, side, top } = $props();
</script>

<div class="stage">
	{#if title || top}
		<div class="hd">
			<div>
				{#if title}<h2>{title}</h2>{/if}
				{#if sub}<div class="muted small">{sub}</div>{/if}
			</div>
			{#if top}{@render top()}{/if}
		</div>
	{/if}
	<div class="body" class:has-side={!!side}>
		<div class="main">{@render children()}</div>
		{#if side}<aside class="side">{@render side()}</aside>{/if}
	</div>
</div>

<style>
	.hd { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1rem; }
	.hd h2 { margin: 0; }
	.body.has-side { display: grid; grid-template-columns: 1fr 260px; gap: 1.2rem; align-items: start; }
	.main { min-width: 0; }
	@media (max-width: 860px) { .body.has-side { grid-template-columns: 1fr; } }
</style>
