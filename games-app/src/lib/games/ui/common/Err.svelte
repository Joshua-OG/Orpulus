<script>
	import { ui } from './act.svelte.js';
	import { fly, fade } from 'svelte/transition';
	import { backOut } from 'svelte/easing';
	$effect(() => {
		if (!ui.err) return;
		const at = ui.at;
		const t = setTimeout(() => { if (ui.at === at) ui.err = ''; }, 3500);
		return () => clearTimeout(t);
	});
</script>

{#if ui.err}
	<div class="toast-wrap" in:fly={{ y: 40, duration: 350, easing: backOut }} out:fade={{ duration: 200 }}>
		{#key ui.at}<div class="toast-err shake" role="alert">⚠️ {ui.err}</div>{/key}
	</div>
{/if}

<style>
	/* Centred by the wrapper so the shake (which animates transform) can't knock it off-centre. */
	.toast-wrap { position: fixed; left: 0; right: 0; bottom: max(1.2rem, env(safe-area-inset-bottom)); z-index: 60; display: flex; justify-content: center; pointer-events: none; }
	.toast-err { background: #7f1d1d; color: #fff; padding: 0.6rem 1rem; border-radius: 12px; box-shadow: 0 8px 30px #0008; max-width: 90vw; pointer-events: auto; }
</style>
