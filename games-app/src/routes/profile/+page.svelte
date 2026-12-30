<script>
	import { BASE } from '#lib/base.js';
	import { onMount } from 'svelte';
	import { invalidateAll, goto } from '$app/navigation';
	import { api } from '#lib/client/api.js';
	import { room } from '#lib/client/room.svelte.js';
	import AvatarPicker from '#lib/components/AvatarPicker.svelte';

	let { data } = $props();
	const user = $derived(data.user);
	let form = $state({ displayName: '', avatar: '🙂', color: '#8b5cf6' });
	let msg = $state('');
	let err = $state('');
	let pw = $state({ currentPassword: '', newPassword: '' });
	let pin = $state({ pin: '', currentPin: '' });
	let stats = $state(null);

	onMount(async () => {
		if (!data.user) return goto(BASE + '/login?next=/profile');
		form = { displayName: data.user.displayName, avatar: data.user.avatar, color: data.user.color };
		stats = (await (await fetch(BASE + '/api/stats')).json()).me;
	});

	async function run(fn, ok) {
		msg = '';
		err = '';
		try {
			await fn();
			msg = ok;
			room.reset();
			await invalidateAll();
		} catch (e) {
			err = e.message;
		}
	}
	const save = () => run(() => api('/api/profile', { method: 'PATCH', body: form }), 'Profile saved ✨');
	const setAdult = (v) => run(() => api('/api/profile', { method: 'PATCH', body: { adultOk: v } }), v ? '18+ games enabled' : '18+ games hidden');
	const changePw = () => run(() => api('/api/profile', { method: 'PATCH', body: pw }), 'Password changed');
	const pinAction = (action) =>
		run(async () => {
			await api('/api/pin', { method: 'POST', body: { action, ...pin } });
			pin = { pin: '', currentPin: '' };
		}, { set: 'PIN saved & intimate games unlocked for 2 hours 🔓', lock: 'Locked 🔒', unlock: 'Unlocked for 2 hours 🔓', remove: 'PIN removed' }[action]);
</script>

<svelte:head><title>Profile · orpulus.com/games</title></svelte:head>

{#if user}
	<div class="container">
		<h1><span class="avatar lg" style="background:{user.color}33">{user.avatar}</span> {user.displayName}</h1>
		{#if msg}<div class="alert good mb">{msg}</div>{/if}
		{#if err}<div class="alert mb">{err}</div>{/if}
		<div class="grid two">
			<div class="panel stack">
				<h3>Profile</h3>
				<div><label for="dn">Display name</label><input id="dn" bind:value={form.displayName} maxlength="32" /></div>
				<AvatarPicker bind:avatar={form.avatar} bind:color={form.color} />
				<button class="btn primary" onclick={save}>Save profile</button>
				<p class="small dim">Username: @{user.username} · Role: {user.role}</p>
			</div>

			<div class="stack">
				<div class="panel stack">
					<h3>Content settings</h3>
					{#if user.role === 'child'}
						<p class="muted">👶 Kid's profile — only family games are shown. An admin can change this.</p>
					{:else}
						<label class="inline"><input type="checkbox" checked={user.adultOk} onchange={(e) => setAdult(e.currentTarget.checked)} /> Show 18+ games (drinking, spicy party, intimate)</label>
						<p class="small dim">You confirm you're 18 or older. Intimate games also need a PIN.</p>
					{/if}
				</div>

				{#if user.adultOk}
					<div class="panel stack" id="pin">
						<h3>🔒 Intimate PIN</h3>
						<p class="small muted">Keeps intimate games hidden behind a PIN, even on a shared device. Unlocking lasts 2 hours.</p>
						{#if user.hasPin}
							<div class="row">
								<span class="badge {user.pinUnlocked ? 'good' : ''}">{user.pinUnlocked ? '🔓 Unlocked' : '🔒 Locked'}</span>
								{#if user.pinUnlocked}<button class="btn small" onclick={() => pinAction('lock')}>Lock now</button>{/if}
							</div>
							{#if !user.pinUnlocked}
								<div class="row"><input type="password" inputmode="numeric" placeholder="PIN" bind:value={pin.pin} style="max-width:10rem" /><button class="btn" onclick={() => pinAction('unlock')}>Unlock</button></div>
							{/if}
							<details>
								<summary class="small muted">Change or remove PIN</summary>
								<div class="stack mt">
									<input type="password" inputmode="numeric" placeholder="Current PIN" bind:value={pin.currentPin} />
									<input type="password" inputmode="numeric" placeholder="New PIN (4–8 digits)" bind:value={pin.pin} />
									<div class="row"><button class="btn small" onclick={() => pinAction('set')}>Change PIN</button><button class="btn small bad" onclick={() => pinAction('remove')}>Remove PIN</button></div>
								</div>
							</details>
						{:else}
							<div class="row"><input type="password" inputmode="numeric" placeholder="New PIN (4–8 digits)" bind:value={pin.pin} style="max-width:14rem" /><button class="btn primary" onclick={() => pinAction('set')}>Set PIN</button></div>
						{/if}
					</div>
				{/if}

				<div class="panel stack">
					<h3>Password</h3>
					<input type="password" placeholder="Current password" bind:value={pw.currentPassword} autocomplete="current-password" />
					<input type="password" placeholder="New password (8+)" bind:value={pw.newPassword} autocomplete="new-password" />
					<button class="btn" onclick={changePw} disabled={!pw.newPassword}>Change password</button>
				</div>
			</div>
		</div>

		{#if stats}
			<h2 class="mt2">🏅 Achievements</h2>
			<p class="muted">{stats.plays} games played · {stats.wins} wins</p>
			<div class="grid cards">
				{#each stats.achievements as a (a.id)}
					<div class="panel ach" class:locked={!a.unlocked}>
						<div class="e">{a.unlocked ? a.emoji : '🔒'}</div>
						<b>{a.name}</b>
						<div class="small muted">{a.desc}</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
{/if}

<style>
	.ach { text-align: center; }
	.ach .e { font-size: 2.4rem; }
	.ach.locked { background: none; border-style: dashed; }
	.ach.locked .e { opacity: 0.45; }
	.ach.locked b { color: var(--muted); }
	.badge.good { background: rgba(52, 211, 153, 0.2); color: #a7f3d0; }
</style>
