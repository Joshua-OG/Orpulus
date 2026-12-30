<script>
	import { BASE } from '#lib/base.js';
	import OpenRooms from '#lib/components/OpenRooms.svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import CodeInput from '#lib/components/CodeInput.svelte';
	let code = $state((page.url.searchParams.get('code') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4));
	function go(e) {
		e?.preventDefault();
		if (code.length === 4) goto(`${BASE}/r/${code}`);
	}
</script>

<svelte:head><title>Join a game · orpulus.com/games</title></svelte:head>

<div class="narrow">
	<form class="panel pad-lg glow stack center" onsubmit={go}>
		<div class="huge float">📱</div>
		<h1>Join a game</h1>
		<p class="muted">Enter a four-letter room code or choose an open game below. No account needed.</p>
		<CodeInput bind:value={code} autofocus big oncomplete={() => go()} />
		<button class="btn primary xl" disabled={code.length !== 4}>Let's go →</button>
		<p class="small dim">Tip: scanning the QR code on the TV with your camera skips this step.</p>
	</form>
	<OpenRooms />
</div>
