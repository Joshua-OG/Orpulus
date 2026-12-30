<script>
	import { room } from '#lib/client/room.svelte.js';
	import { TEAMS } from '#lib/games/teams.js';
	let { id, size = 'md', extra = '', dim = false } = $props();
	const p = $derived(room.player(id) ?? (String(id).startsWith('bot') ? { name: String(id).split(':')[1] || 'Bot', avatar: '🤖', color: '#64748b' } : null));
	// Group play: a small team badge on the avatar.
	const team = $derived(room.data?.teamCount && p?.team != null ? TEAMS[p.team] : null);
</script>

<span class="pc {size}" class:dim class:me={id === room.me}>
	<span class="avatar" style="background:{p?.color ?? '#555'}33;border:2px solid {p?.color ?? '#555'}">{p?.avatar ?? '❔'}{#if team}<span class="tm" style="background:{team.color}" title={team.name}>{team.emoji}</span>{/if}</span>
	<span class="nm">{p?.name ?? 'Someone'}{id === room.me ? ' (you)' : ''}</span>
	{#if extra}<span class="ex">{extra}</span>{/if}
</span>

<style>
	.pc { display: inline-flex; align-items: center; gap: 0.4rem; font-weight: 600; }
	.pc.dim { opacity: 0.45; }
	.avatar { position: relative; }
	.tm { position: absolute; right: -0.35em; bottom: -0.3em; width: 1.05em; height: 1.05em; border-radius: 50%; display: grid; place-items: center; font-size: 0.6em; box-shadow: 0 0 0 2px var(--bg); }
	.sm .avatar { width: 1.7rem; height: 1.7rem; font-size: 0.95rem; }
	.lg .avatar { width: 3rem; height: 3rem; font-size: 1.6rem; }
	.lg .nm { font-size: 1.2rem; }
	.ex { color: var(--muted); font-weight: 500; }
</style>
