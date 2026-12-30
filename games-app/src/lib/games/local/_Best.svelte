<script>
	// Score + persistent personal best line.
	let { score = 0, best = 0, label = 'Score', extra = '' } = $props();
</script>

<div class="row between sb">
	<span class="chip">{label}: <strong>{score}</strong></span>
	{#if extra}<span class="chip">{extra}</span>{/if}
	<span class="chip">🏆 Best: <strong>{best}</strong></span>
</div>

<style>
	.sb { justify-content: center; margin-bottom: 0.6rem; }
</style>
