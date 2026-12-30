<script>
	// A playing card face. card = { r: 'A'|'2'..'10'|'J'|'Q'|'K', s: '♠'|'♥'|'♦'|'♣' } or null (face down).
	let { card = null, size = 'md', faded = false, flip = true, onclick = null, selected = false } = $props();
	const red = $derived(card && (card.s === '♥' || card.s === '♦'));
</script>

<svelte:element this={onclick ? 'button' : 'div'} class="pcard {size}" class:back={!card} class:red class:faded class:pop={flip && card} class:selected {onclick} role={onclick ? 'button' : undefined}>
	{#if card}
		<span class="tl">{card.r}<br />{card.s}</span>
		<span class="mid">{card.s}</span>
		<span class="br">{card.r}<br />{card.s}</span>
	{:else}
		<span class="mid">✦</span>
	{/if}
</svelte:element>

<style>
	.pcard { position: relative; width: 4.2rem; height: 6rem; border-radius: 10px; background: #fafafa; color: #111; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px #0006; font-weight: 800; border: 2px solid transparent; padding: 0; flex: none; }
	.pcard.red { color: #dc2626; }
	.pcard.back { background: repeating-linear-gradient(45deg, #6d28d9, #6d28d9 6px, #7c3aed 6px, #7c3aed 12px); color: #fff8; }
	.pcard.faded { opacity: 0.35; }
	.pcard.selected { border-color: var(--accent, #a78bfa); transform: translateY(-6px); }
	.sm { width: 2.8rem; height: 4rem; font-size: 0.8rem; border-radius: 7px; }
	.lg { width: 7rem; height: 10rem; font-size: 1.4rem; border-radius: 14px; }
	.xl { width: 9.5rem; height: 13.5rem; font-size: 1.8rem; border-radius: 16px; }
	.tl { position: absolute; top: 0.25rem; left: 0.35rem; line-height: 1; text-align: center; font-size: 0.8em; }
	.br { position: absolute; bottom: 0.25rem; right: 0.35rem; line-height: 1; text-align: center; font-size: 0.8em; transform: rotate(180deg); }
	.mid { font-size: 2em; }
	.sm .mid { font-size: 1.4em; }
	.sm .tl, .sm .br { display: none; }
</style>
