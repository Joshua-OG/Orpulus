<script>
	// Pick a partner account; exposes the shared pair-key prefix "pair:<lo>-<hi>:".
	import { onMount } from 'svelte';
	import { api } from '#lib/client/api.js';
	import { load, save } from './_store.js';
	let { user, store = 'partner', onpick } = $props();
	let users = $state([]);
	let pid = $state(null);
	onMount(async () => {
		if (!user) return;
		try { users = (await api('/api/users')).users.filter((u) => u.id !== user.id); } catch {}
		pid = await load(user, store, null);
		if (pid && users.some((u) => u.id === pid)) emit();
		else pid = null;
	});
	function emit() {
		const p = users.find((u) => u.id === pid);
		const [a, b] = [user.id, pid].sort((x, y) => x - y);
		onpick?.({ partner: p, prefix: `pair:${a}-${b}:` });
	}
	function pick(id) { pid = id; save(user, store, id); emit(); }
</script>

{#if !user}
	<div class="alert info">Sign in to use this — it syncs between your two accounts.</div>
{:else if !pid}
	<div class="panel stack">
		<h3>💞 Who's your partner?</h3>
		<p class="small muted">They need an account on this server. Only the two of you can see your shared space.</p>
		<div class="row">{#each users as u}<button class="chip" onclick={() => pick(u.id)}>{u.avatar} {u.displayName}</button>{:else}<span class="muted small">No other accounts yet — ask the admin for an invite code.</span>{/each}</div>
	</div>
{/if}
