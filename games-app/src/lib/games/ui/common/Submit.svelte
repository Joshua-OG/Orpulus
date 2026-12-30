<script>
	// A text box + submit button used by many writing games.
	let { placeholder = 'Type your answer…', maxlength = 140, onsubmit, button = 'Submit', multiline = false, value = $bindable(''), autofocus = true } = $props();
	let busy = $state(false);
	async function go(e) {
		e?.preventDefault();
		if (!value.trim() || busy) return;
		busy = true;
		await onsubmit(value.trim());
		busy = false;
	}
</script>

<form class="sub" onsubmit={go}>
	{#if multiline}
		<!-- svelte-ignore a11y_autofocus -->
		<textarea bind:value {placeholder} {maxlength} rows="3" {autofocus}></textarea>
	{:else}
		<!-- svelte-ignore a11y_autofocus -->
		<input bind:value {placeholder} {maxlength} {autofocus} autocomplete="off" />
	{/if}
	<button class="btn primary" disabled={!value.trim() || busy}>{button}</button>
</form>

<style>
	.sub { display: flex; gap: 0.5rem; width: 100%; }
	.sub textarea { flex: 1; }
	@media (max-width: 520px) { .sub { flex-direction: column; } }
</style>
