<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Waiting from './common/Waiting.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const N = $derived(v.names);
	const ids = $derived(Object.keys(v.alive));
	const living = $derived(ids.filter((id) => v.alive[id]));
	const amAlive = $derived(!!v.alive[room.me]);
	let peek = $state(false);
	const roleText = {
		wolf: (N) => `Each night, agree with your pack on a victim. By day, act innocent. Win when ${N.wolves} equal the rest.`,
		seer: (N) => `Each night, pick one player to learn if they're one of ${N.wolves}.`,
		healer: () => 'Each night, protect one player from attack (not the same person twice in a row).',
		villager: (N) => `Find ${N.wolves} and vote them out. Trust no one.`
	};
	// Narration (TV + host) via speech
	let lastSpoken = '';
	$effect(() => {
		if (!tv) return;
		const line = v.log[0];
		if (line && line !== lastSpoken) {
			lastSpoken = line;
			try { speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(line.replace(/[^\p{L}\p{N}\s.,!?']/gu, '')), { rate: 0.9 })); } catch {}
		}
	});
</script>

<div class="ww" class:night={v.phase === 'night'}>
	<div class="row between">
		<span class="chip">{v.phase === 'night' ? `🌙 Night ${v.night}` : v.phase === 'roles' ? '🎭 Roles' : v.phase === 'over' ? '🏁 Game over' : `☀️ Day ${v.night}`}</span>
		{#if v.phase !== 'over'}<Countdown deadline={v.deadline} total={v.secs} size={tv ? 'lg' : 'md'} />{/if}
	</div>

	{#if v.myRole && !tv}
		<button class="rolecard panel" onclick={() => (peek = !peek)}>
			{#if peek || v.phase === 'roles'}
				<div class="icon">{v.icons[v.myRole]}</div>
				<h2>You are {v.myRole === 'wolf' ? 'one of ' + N.wolves : 'the ' + N[v.myRole]}</h2>
				<p class="small">{roleText[v.myRole](N)}</p>
				{#if v.wolfTeam}<p class="small">Your pack: {v.wolfTeam.map(nameOf).join(', ')}</p>{/if}
				{#if !amAlive}<p class="bad">💀 You're dead. Watch silently — no hints!</p>{/if}
			{:else}<span class="muted">👆 Tap to peek at your role</span>{/if}
		</button>
	{/if}

	{#if v.phase === 'roles'}
		<p class="center muted">Read your role secretly. Tap ready when done.</p>
		{#if !v.ready.includes(room.me) && v.myRole}<div class="center"><button class="btn primary" onclick={() => act('ready')}>I'm ready</button></div>{/if}
		<Waiting done={v.ready} label="ready" />
	{:else if v.phase === 'night'}
		<h2 class="center">{v.log[0]}</h2>
		{#if amAlive && !tv && ['wolf', 'seer', 'healer'].includes(v.myRole)}
			<p class="center">{v.myRole === 'wolf' ? '🐾 Choose a victim:' : v.myRole === 'seer' ? '🔮 Choose who to inspect:' : '🛡️ Choose who to protect:'}</p>
			<div class="targets">
				{#each living.filter((id) => (v.myRole === 'wolf' ? !v.wolfTeam.includes(id) : v.myRole === 'seer' ? id !== room.me : true)) as id}
					<button class="btn" class:selected={v.myAct === id} disabled={v.myRole === 'seer' && v.myAct} onclick={() => act('night', { target: id })}>
						{room.player(id)?.avatar} {nameOf(id)}
						{#if v.wolfVotes}{#each Object.entries(v.wolfVotes).filter(([, t]) => t === id) as [w]}<span class="badge">🐺{nameOf(w)}</span>{/each}{/if}
					</button>
				{/each}
			</div>
			{#if v.myRole === 'seer' && v.myAct}<p class="center big pop">{nameOf(v.myAct)} is {v.seen[v.myAct] ? `🐺 one of ${N.wolves}!` : '😇 innocent.'}</p>{/if}
		{:else if amAlive && !tv}<p class="center muted">😴 Sleep tight. Keep your eyes closed (well, metaphorically).</p>{/if}
		{#if v.nightActs}<p class="small dim center">👻 Ghost view — kills: {Object.values(v.nightActs.kill).map(nameOf).join(', ') || '—'} · protect: {v.nightActs.heal ? nameOf(v.nightActs.heal) : '—'}</p>{/if}
	{:else if v.phase === 'day' || v.phase === 'vote' || v.phase === 'verdict'}
		{#if v.dawn}<h2 class="center pop">☀️ {v.dawn.msg}</h2>{/if}
		{#if v.phase === 'day'}
			<p class="center muted">Discuss! Who is lying?</p>
			{#if amAlive || room.isHost}<div class="center"><button class="btn" onclick={() => act('callVote')}>🗳️ Call the vote now</button></div>{/if}
		{:else if v.phase === 'vote'}
			<h3 class="center">Vote to eliminate</h3>
			{#if amAlive && !tv}
				<div class="targets">
					{#each living.filter((id) => id !== room.me) as id}<button class="btn" class:selected={v.myVote === id} onclick={() => act('vote', { target: id })}>{room.player(id)?.avatar} {nameOf(id)}</button>{/each}
					<button class="btn ghost" class:selected={v.myVote === 'skip'} onclick={() => act('vote', { target: 'skip' })}>🤷 Skip</button>
				</div>
			{/if}
			<Waiting done={v.votes} among={living} label="voting" />
		{:else if v.verdict}
			<h2 class="center pop">{v.verdict.out ? `⚖️ ${nameOf(v.verdict.out)} was ${v.verdict.role === 'wolf' ? `one of ${N.wolves}! 🎉` : `a ${N[v.verdict.role]}. 😬`}` : '⚖️ No one was eliminated.'}</h2>
		{/if}
	{:else if v.phase === 'over'}
		<div class="center mt2 pop">
			<h1>{v.winner === 'wolves' ? `${v.icons.wolf} ${N.wolves} win!` : `🎉 The ${N.villagers} win!`}</h1>
			<div class="row" style="justify-content:center">{#each ids as id}<span class="chip" class:dead={!v.alive[id]}>{v.icons[v.roles[id]]} {nameOf(id)} · {N[v.roles[id]]}</span>{/each}</div>
		</div>
	{/if}

	<div class="town mt2">
		{#each ids as id}
			<div class="villager" class:dead={!v.alive[id]}>
				<PlayerChip {id} size="sm" dim={!v.alive[id]} />
				{#if v.roles[id]}<span class="small">{v.icons[v.roles[id]]}</span>{:else if !v.alive[id]}<span>💀</span>{/if}
				{#if v.seen && v.seen[id] !== undefined}<span class="badge">{v.seen[id] ? '🐺' : '😇'}</span>{/if}
			</div>
		{/each}
	</div>
	<details class="mt"><summary class="muted">📜 Story so far</summary>{#each v.log as l}<div class="small">{l}</div>{/each}</details>
	{#if room.isHost && v.phase !== 'over'}<div class="center mt"><button class="btn small ghost" onclick={() => act('next')}>⏭ Advance phase</button></div>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.ww.night { background: radial-gradient(circle at 50% 0%, #1e1b4b, transparent 70%); border-radius: 20px; padding: 0.5rem; }
	.rolecard { display: block; width: 100%; max-width: 460px; margin: 1rem auto; text-align: center; color: var(--text); border: 1px solid var(--border); cursor: pointer; }
	.icon { font-size: 3rem; }
	.targets { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; }
	.town { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; }
	.villager { display: flex; gap: 0.3rem; align-items: center; background: var(--panel); padding: 0.3rem 0.6rem; border-radius: 999px; }
	.dead { opacity: 0.45; }
	.bad { color: var(--bad); }
</style>
