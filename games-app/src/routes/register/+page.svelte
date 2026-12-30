<script>
	import { BASE } from '#lib/base.js';
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { api } from '#lib/client/api.js';
	import { room } from '#lib/client/room.svelte.js';
	import AvatarPicker from '#lib/components/AvatarPicker.svelte';

	let { data } = $props();
	let form = $state({ username: '', displayName: '', password: '', code: page.url.searchParams.get('code') || '', avatar: '😎', color: '#8b5cf6', adultOk: false, role: 'member' });
	let err = $state('');
	let busy = $state(false);

	async function submit(e) {
		e.preventDefault();
		busy = true;
		err = '';
		try {
			const res = await api('/api/auth/register', { method: 'POST', body: form });
			room.reset();
			await invalidateAll();
			goto(BASE + (res.first ? '/admin?welcome=1' : '/'));
		} catch (e) {
			err = e.message;
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Create account · orpulus.com/games</title></svelte:head>

<div class="narrow">
	<form class="panel pad-lg glow stack" onsubmit={submit}>
		<h1>{data.setupNeeded ? '🛠️ Set up your game server' : '🎟️ Create a host account'}</h1>
		{#if data.setupNeeded}
			<div class="alert info">This first account becomes the <b>admin</b>. You'll get an invite code to share with family and friends.</div>
		{/if}
		<div class="grid two">
			<div><label for="u">Username</label><input id="u" bind:value={form.username} autocomplete="username" required minlength="3" maxlength="24" /></div>
			<div><label for="d">Display name</label><input id="d" bind:value={form.displayName} placeholder={form.username} maxlength="32" /></div>
		</div>
		<div><label for="p">Password (8+ characters)</label><input id="p" type="password" bind:value={form.password} autocomplete="new-password" required minlength="8" /></div>
		{#if data.setupNeeded}
			<div><label for="setup">Administrator setup code</label><input id="setup" type="password" bind:value={form.code} required autocomplete="off" /></div>
		{:else}
			<div><label for="c">Invite code</label><input id="c" bind:value={form.code} required placeholder="Ask whoever runs this server" /></div>
		{/if}
		<div role="group" aria-labelledby="av-l"><span id="av-l" class="label">Avatar</span><AvatarPicker bind:avatar={form.avatar} bind:color={form.color} /></div>
		{#if !data.setupNeeded}
			<label class="inline"><input type="checkbox" checked={form.role === 'child'} onchange={(e) => { form.role = e.currentTarget.checked ? 'child' : 'member'; if (form.role === 'child') form.adultOk = false; }} /> This is a kid's profile (family games only)</label>
		{/if}
		{#if form.role !== 'child'}
			<label class="inline"><input type="checkbox" bind:checked={form.adultOk} /> I'm 18 or older and want to see 18+ games (drinking, spicy). You can change this later.</label>
		{/if}
		{#if err}<div class="alert">{err}</div>{/if}
		<button class="btn primary large" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
		<p class="muted small center">Already have one? <a href="{BASE}/login">Sign in</a></p>
	</form>
</div>
