<script>
	import { RATING_INFO } from '#lib/games/catalog.js';
	// age: optional stricter age for a game (e.g. 21 for the heavy drinking games)
	let { rating, age = null } = $props();
	const info = $derived(RATING_INFO[rating]);
</script>

<span class="badge {rating}" title={age ? `Ages ${age}+` : info.label}>{info.badge} {age ? `${age}+` : info.short}</span>
