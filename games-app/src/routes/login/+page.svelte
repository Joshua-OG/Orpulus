<script>
	import { BASE } from '#lib/base.js';
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { api } from '#lib/client/api.js';
	import { room } from '#lib/client/room.svelte.js';

	let { data } = $props();
	// After a Log out, the username is already filled in next time (never the password).
	let username = $state(typeof localStorage !== 'undefined' ? localStorage.getItem('gjl_last_user') || '' : '');
	let password = $state('');
	let err = $state('');
	let busy = $state(false);

	async function submit(e) {
		e.preventDefault();
		busy = true;
		err = '';
		try {
			await api('/api/auth/login', { method: 'POST', body: { username, password } });
			try { localStorage.setItem('gjl_last_user', username.trim()); } catch {}
			room.reset();
			await invalidateAll();
			goto(BASE + (page.url.searchParams.get('next') || '/'));
		} catch (e) {
			err = e.message;
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Sign in · orpulus.com/games</title></svelte:head>

<div class="narrow">
	<form class="panel pad-lg glow stack" onsubmit={submit}>
		<h1>Welcome back 👋</h1>
		{#if data.setupNeeded}
			<div class="alert info">No accounts yet — <a href="{BASE}/register">create the admin account</a>.</div>
		{/if}
		<div><label for="u">Username</label><input id="u" bind:value={username} autocomplete="username" autocapitalize="none" spellcheck="false" required /></div>
		<div><label for="p">Password</label><input id="p" type="password" bind:value={password} autocomplete="current-password" required /></div>
		{#if err}<div class="alert">{err}</div>{/if}
		<button class="btn primary large" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
		<p class="small dim center">🔒 You'll stay signed in on this device. Use <b>Log out</b> on shared devices.</p>
		<p class="muted small center">New here? <a href="{BASE}/register">Create an account</a> (you'll need the invite code). Just joining a friend's game? <a href="{BASE}/join">No account needed</a>.</p>
	</form>
</div>
