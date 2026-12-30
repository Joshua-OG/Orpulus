<script>
	// Lobby: group play. Host picks solo or 2–4 teams; players tap a team to join it.
	import { room } from '#lib/client/room.svelte.js';
	import { TEAMS, TEAM_COUNTS } from '#lib/games/teams.js';
	import { flip } from 'svelte/animate';
	import { scale } from 'svelte/transition';
	import { backOut } from 'svelte/easing';

	const d = $derived(room.data);
	const count = $derived(d.teamCount || 0);
	const players = $derived(d.players.filter((p) => !p.spectator));
	const teams = $derived(TEAMS.slice(0, count).map((t) => ({ ...t, members: players.filter((p) => p.team === t.id) })));
	const mine = $derived(d.players.find((p) => p.id === room.me)?.team ?? null);
	let err = $state('');
	async function setCount(n) {
		err = '';
		const r = await room.host('teams', { count: n });
		if (!r.ok) err = r.error;
	}
	async function join(t) {
		err = '';
		const r = await room.joinTeam(t);
		if (!r.ok) err = r.error;
	}
	// Host can move anyone: tap their chip to send them to the next team.
	function move(p) {
		if (!room.isHost) return;
		room.host('setTeam', { playerId: p.id, team: ((p.team ?? -1) + 1) % count });
	}
</script>

<div class="teams">
	<div class="row between">
		<h3 style="margin:0">👥 Group play</h3>
		{#if room.isHost}
			<div class="seg" role="group" aria-label="Number of teams">
				{#each TEAM_COUNTS as n}
					<button class:on={count === n} onclick={() => setCount(n)}>{n ? `${n} teams` : 'Solo'}</button>
				{/each}
			</div>
		{:else}<span class="small muted">{count ? `${count} teams` : 'Everyone for themselves'}</span>{/if}
	</div>
	{#if !count}
		<p class="small muted">Play in teams: everyone still takes their own turns, and points add up for the team.</p>
	{:else}
		<div class="cols" style="--n:{count}">
			{#each teams as t (t.id)}
				<div class="col" class:mine={mine === t.id} style="--c:{t.color}" in:scale={{ start: 0.85, duration: 350, easing: backOut }}>
					<div class="th"><span class="te">{t.emoji}</span><b>{t.name}</b><span class="dim small">{t.members.length}</span></div>
					<div class="mem">
						{#each t.members as p (p.id)}
							<button class="pm" animate:flip={{ duration: 350 }} onclick={() => move(p)} disabled={!room.isHost} title={room.isHost ? 'Tap to move to the next team' : ''}>
								<span>{p.avatar}</span>{p.name}
							</button>
						{/each}
					</div>
					{#if mine !== t.id}<button class="btn small join" onclick={() => join(t.id)}>Join {t.emoji}</button>{/if}
				</div>
			{/each}
		</div>
		{#if room.isHost}<div class="row mt"><button class="btn small ghost" onclick={() => setCount(count)}>🔀 Shuffle teams</button><span class="small dim">Tap a player to move them.</span></div>{/if}
	{/if}
	{#if err}<div class="alert small mt">{err}</div>{/if}
</div>

<style>
	.seg { display: inline-flex; background: var(--panel-2); border-radius: 999px; padding: 3px; gap: 2px; flex-wrap: wrap; }
	.seg button { border: 0; background: transparent; color: var(--muted); font: inherit; font-size: 0.8rem; font-weight: 700; padding: 0.3rem 0.65rem; border-radius: 999px; cursor: pointer; transition: background 0.2s, color 0.2s; }
	.seg button.on { background: var(--accent); color: #140f22; }
	.cols { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 0.5rem; margin-top: 0.7rem; }
	@media (max-width: 520px) { .cols { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
	.col { display: flex; flex-direction: column; gap: 0.35rem; padding: 0.5rem; border-radius: 14px; border: 2px solid color-mix(in srgb, var(--c) 45%, transparent); background: color-mix(in srgb, var(--c) 10%, var(--panel)); transition: box-shadow 0.3s; }
	.col.mine { box-shadow: 0 0 0 2px var(--c), 0 0 22px -6px var(--c); }
	.th { display: flex; align-items: center; gap: 0.35rem; font-size: 0.9rem; }
	.th b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.te { font-size: 1.3rem; }
	.mem { display: flex; flex-direction: column; gap: 0.25rem; min-height: 1.5rem; }
	.pm { display: flex; align-items: center; gap: 0.3rem; border: 0; background: var(--panel-2); color: var(--text); font: inherit; font-size: 0.8rem; font-weight: 600; padding: 0.25rem 0.45rem; border-radius: 8px; text-align: left; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
	.pm:not(:disabled) { cursor: pointer; }
	.join { margin-top: auto; }
</style>
