<script>
	import { BASE } from '#lib/base.js';
	import { goto } from '$app/navigation';
	import CodeInput from '#lib/components/CodeInput.svelte';
	let code = $state('');
	function open() {
		if (code.length === 4) goto(BASE + '/r/' + code + '/tv');
	}
</script>

<svelte:head><title>TV · Orpulus Games</title></svelte:head>
<div class="narrow" style="padding-top:15vh">
	<form class="panel pad-lg glow stack center" onsubmit={e => { e.preventDefault(); open(); }}>
		<h1>Watch on TV</h1>
		<p>Enter the four letters from your game lobby.</p>
		<CodeInput bind:value={code} autofocus big />
		<button class="btn primary xl" disabled={code.length !== 4}>Open board</button>
		<a href="{BASE}/">Back to games</a>
	</form>
</div>
