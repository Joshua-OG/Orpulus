<script>
	import { BASE } from '#lib/base.js';
	import { invalidateAll } from '$app/navigation';
	import { api } from '#lib/client/api.js';
	let { user } = $props();
	let pin = $state('');
	let err = $state('');
	async function unlock(e) {
		e.preventDefault();
		err = '';
		try {
			await api('/api/pin', { method: 'POST', body: { action: 'unlock', pin } });
			pin = '';
			await invalidateAll();
		} catch (e) {
			err = e.message;
		}
	}
</script>

<div class="panel pad-lg center stack gate">
	<div class="huge">🔒</div>
	<h2>Intimate games are locked</h2>
	{#if !user}
		<p class="muted">Sign in with an 18+ profile to continue.</p>
		<a class="btn primary" href="{BASE}/login">Sign in</a>
	{:else if !user.adultOk}
		<p class="muted">Turn on 18+ content in your profile first.</p>
		<a class="btn primary" href="{BASE}/profile">Open profile</a>
	{:else if !user.hasPin}
		<p class="muted">Set a private PIN in your profile. It keeps these games hidden from anyone else using your device.</p>
		<a class="btn primary" href="{BASE}/profile#pin">Set a PIN</a>
	{:else}
		<p class="muted">Enter your PIN. It stays unlocked for 2 hours on this device.</p>
		<form class="row center" onsubmit={unlock}>
			<input type="password" inputmode="numeric" maxlength="8" bind:value={pin} placeholder="PIN" style="max-width:10rem;text-align:center;font-size:1.4rem" autocomplete="off" />
			<button class="btn primary">Unlock</button>
		</form>
		{#if err}<div class="alert">{err}</div>{/if}
	{/if}
</div>

<style>
	.gate { max-width: 460px; margin: 2rem auto; }
</style>
