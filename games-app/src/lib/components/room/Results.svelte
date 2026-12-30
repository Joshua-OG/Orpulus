<script>
	import { room } from '#lib/client/room.svelte.js';
	import { page } from '$app/state';
	import { CATALOG, CATALOG_BY_ID } from '#lib/games/catalog.js';
	import { canPlay, RATING_ORDER } from '#lib/components/access.js';
	import { familyOf } from '#lib/games/families.js';
	import { onMount } from 'svelte';
	import { confetti } from '#lib/client/fx.js';
	import Num from '#lib/games/ui/common/Num.svelte';
	import GameNight from './GameNight.svelte';
	import { sfx } from '#lib/client/sound.svelte.js';
	let { results } = $props();
	// Scores count up from zero as the podium rises.
	let shown = $state(false);
	// Games nobody wins (Deep Talk, Would You Rather…) end with a recap instead of a podium.
	const recap = $derived(room.data?.recap);
	// Host: three games to go straight on to. They fit this group, are new tonight, and are no
	// spicier than what was just played.
	let ideas = $state([]);
	function suggest() {
		const d = room.data;
		const cur = CATALOG_BY_ID[d.gameId];
		const n = d.players.filter((p) => !p.spectator).length;
		const done = new Set([d.gameId, ...(d.night?.history ?? []).map((h) => h.gameId)]);
		const level = RATING_ORDER.indexOf(cur.rating);
		const pool = CATALOG.filter((g) => g.kind === 'room' && !done.has(g.id) && n >= g.players[0] && n <= g.players[1] && canPlay(g, page.data.user) && RATING_ORDER.indexOf(g.rating) <= level && (!familyOf(g.id) || familyOf(g.id) !== familyOf(cur.id)));
		const near = (g) => (g.category === cur.category ? 0.5 : 0) + Math.random();
		ideas = pool.map((g) => ({ g, k: near(g) })).sort((a, b) => b.k - a.k).slice(0, 3).map((x) => x.g);
	}
	onMount(() => {
		if (room.isHost) suggest();
		if (room.data?.recap) {
			const t = setTimeout(() => confetti({ power: 0.45, y: 0.3 }), 350);
			return () => clearTimeout(t);
		}
		const t1 = setTimeout(() => (shown = true), 350);
		const t2 = setTimeout(() => {
			confetti({ power: 1, y: 0.3 });
			// TV always; a phone only cheers for its own winner(s).
			sfx('win', { phone: results.some((r) => r.rank === 1 && room.seats.includes(r.playerId)) });
		}, 650);
		const t3 = setTimeout(() => confetti({ power: 0.5, x: 0.2, y: 0.5 }), 1100);
		const t4 = setTimeout(() => confetti({ power: 0.5, x: 0.8, y: 0.5 }), 1300);
		return () => [t1, t2, t3, t4].forEach(clearTimeout);
	});
	const podium = $derived(results.slice(0, 3));
	// This device's own seat(s), so you can find yourself at a glance (empty on the TV).
	const mine = $derived(results.filter((r) => room.seats?.includes(r.playerId)));
	const ord = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
	const teams = $derived(room.data?.teamResults);
	const next = $derived(room.data.playlist?.[0] ? CATALOG_BY_ID[room.data.playlist[0]] : null);
	async function playNext() {
		const [id, ...rest] = room.data.playlist;
		await room.host('playlist', { playlist: rest });
		await room.host('setGame', { gameId: id });
	}
</script>

<div class="res panel pad-lg glow center">
	{#if recap}
		<div class="huge pop">🎬</div>
		<h2>That's a wrap!</h2>
		{#if recap.text}<p class="big recap">{recap.text}</p>{/if}
		<div class="cast">
			{#each results as r, i (r.playerId)}<span class="castp" style="--d:{0.25 + i * 0.07}s"><span class="av">{r.avatar}</span><b>{r.name}</b></span>{/each}
		</div>
	{:else}
	<div class="huge pop">🏆</div>
	<h2>Final results</h2>
	{#if mine.length === 1}
		{@const m = mine[0]}
		<div class="you" class:win={m.rank === 1}>{m.rank === 1 ? '🎉 You won!' : m.rank <= 3 ? `You came ${ord(m.rank)}, nice!` : `You came ${ord(m.rank)} of ${results.length}`}</div>
	{/if}
	{#if teams?.length}
		{@const win = teams.filter((t) => t.rank === 1)}
		<div class="tw" style="--c:{win[0].color}">
			<div class="big">{win.map((t) => t.emoji).join(' ')}</div>
			<h2 class="gradient-text" style="margin:0.2rem 0">{win.length > 1 ? `It's a tie: ${win.map((t) => t.name).join(' & ')}!` : `${win[0].name} win!`}</h2>
		</div>
		<div class="tlist">
			{#each teams as t, i (t.team)}
				<div class="trow" style="--c:{t.color};--d:{0.15 + i * 0.12}s">
					<span class="tr">{['🥇', '🥈', '🥉', '4'][t.rank - 1] ?? t.rank}</span>
					<span>{t.emoji}</span><b class="tn">{t.name}</b>
					<span class="dim small tm">{t.members.map((id) => results.find((r) => r.playerId === id)?.avatar).join('')}</span>
					<b><Num value={shown ? t.score : 0} duration={1200} delta={false} /></b>
				</div>
			{/each}
		</div>
		<h3 class="muted mt">Players</h3>
	{/if}
	<div class="podium">
		{#each podium as r, i (r.playerId)}
			<div class="pod p{i + 1}" class:me={room.seats?.includes(r.playerId)} style="--d:{0.2 + (2 - i) * 0.18}s">
				<div class="av">{r.avatar}</div>
				<div class="nm">{r.name}</div>
				<div class="sc"><Num value={shown ? r.score : 0} duration={1200} delta={false} /></div>
				<div class="blk"><span>{['🥇', '🥈', '🥉'][i]}</span></div>
			</div>
		{/each}
	</div>
	{#if results.length > 3}
		<div class="rest">
			{#each results.slice(3) as r (r.playerId)}<div class="row between rrow" class:me={room.seats?.includes(r.playerId)}><span>{r.rank}. {r.avatar} {r.name}</span><b>{r.score}</b></div>{/each}
		</div>
	{/if}
	{/if}
	{#if room.data?.night?.games > 1}
		<div class="nightbox mt"><GameNight /></div>
	{/if}
	{#if room.isHost}
		<div class="row center mt">
			<button class="btn primary large" onclick={() => room.host('restart')}>🔁 Play again</button>
			<button class="btn large" onclick={() => room.host('lobby')}>🏠 Back to lobby</button>
			{#if next}<button class="btn large" onclick={playNext}>⏭️ Next: {next.emoji} {next.name}</button>{/if}
		</div>
		{#if !next && ideas.length}
			<div class="ideas">
				<div class="small muted">Or keep the night going with</div>
				<div class="row center">{#each ideas as g (g.id)}<button class="btn" onclick={() => room.host('setGame', { gameId: g.id })}>{g.emoji} {g.name}</button>{/each}</div>
			</div>
		{/if}
	{:else}
		<p class="muted mt">The host can start another round.</p>
	{/if}
</div>

<style>
	.res { max-width: 680px; margin: 0 auto; }
	.recap { color: var(--muted); }
	.cast { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.6rem 1.4rem; margin: 1.2rem 0; }
	.castp { display: grid; justify-items: center; animation: rise 0.5s var(--ease-out) var(--d) backwards; }
	.ideas { margin-top: 1.2rem; padding-top: 1rem; border-top: 1px solid var(--border); animation: rise 0.5s var(--ease-out) 1.2s backwards; }
	.ideas .row { margin-top: 0.6rem; }
	.res > .huge { display: inline-block; animation: trophy 1.2s var(--spring) both; }
	@keyframes trophy { 0% { transform: scale(0) rotate(-40deg); } 60% { transform: scale(1.25) rotate(10deg); } 100% { transform: none; } }
	.podium { display: flex; justify-content: center; align-items: flex-end; gap: clamp(0.4rem, 2vw, 0.8rem); margin: 1.5rem 0; }
	.pod { display: flex; flex-direction: column; align-items: center; gap: 0.2rem; }
	/* Avatar + name drop in after their block has risen (3rd, then 2nd, then the winner). */
	.pod > :not(.blk) { animation: pop 0.5s var(--spring) backwards; animation-delay: calc(var(--d) + 0.45s); }
	.p1 { order: 2; }
	.p2 { order: 1; }
	.p3 { order: 3; }
	.av { font-size: 2.6rem; }
	.p1 .av { font-size: 3.2rem; animation: pop 0.5s var(--spring) calc(var(--d) + 0.45s) backwards, float 3s ease-in-out 2.5s infinite; }
	.nm { font-weight: 700; }
	.pod.me .nm::after { content: ' (you)'; color: var(--accent-3); font-weight: 600; font-size: 0.8em; }
	.pod.me .av { filter: drop-shadow(0 0 12px rgba(34, 211, 238, 0.7)); }
	.rrow { padding: 0.25rem 0.6rem; border-radius: 10px; }
	.rrow.me { background: rgba(34, 211, 238, 0.12); outline: 1px solid rgba(34, 211, 238, 0.4); }
	.you { display: inline-block; margin: 0 auto 0.4rem; padding: 0.35rem 1rem; border-radius: 999px; background: rgba(34, 211, 238, 0.12); border: 1px solid rgba(34, 211, 238, 0.35); font-weight: 700; animation: pop 0.5s var(--spring) 1.4s backwards; }
	.you.win { background: rgba(250, 204, 21, 0.15); border-color: rgba(250, 204, 21, 0.5); }
	.sc { color: var(--muted); font-variant-numeric: tabular-nums; }
	.blk { width: clamp(76px, 24vw, 110px); border-radius: 14px 14px 0 0; background: var(--grad); display: grid; place-items: center; font-size: 2rem; transform-origin: bottom; animation: grow 0.7s var(--ease-out) backwards; animation-delay: var(--d); position: relative; overflow: hidden; }
	.blk::after { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgba(255, 255, 255, 0.4) 50%, transparent 65%); transform: translateX(-120%); animation: sheen 3.5s ease-in-out infinite 2s; }
	.blk span { animation: pop 0.5s var(--spring) backwards; animation-delay: calc(var(--d) + 0.35s); }
	@keyframes grow { from { transform: scaleY(0); } }
	.p1 .blk { height: 120px; box-shadow: 0 0 40px -6px rgba(250, 204, 21, 0.6); }
	.p2 .blk { height: 84px; opacity: 0.85; }
	.p3 .blk { height: 60px; opacity: 0.7; }
	.rest { max-width: 320px; margin: 0 auto; text-align: left; }
	.rest > :global(*) { animation: rise 0.4s var(--ease-out) backwards; animation-delay: 1.3s; }
	.nightbox { max-width: 480px; margin-left: auto; margin-right: auto; animation: rise 0.5s var(--ease-out) 1.6s backwards; }
	.tw { animation: pop 0.6s var(--spring) 0.2s backwards; }
	.tw .big { font-size: 3rem; }
	.tlist { display: flex; flex-direction: column; gap: 0.4rem; max-width: 480px; margin: 0.6rem auto 0; }
	.trow { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.8rem; border-radius: 14px; text-align: left; background: color-mix(in srgb, var(--c) 16%, var(--panel)); border: 2px solid color-mix(in srgb, var(--c) 50%, transparent); animation: rise 0.5s var(--ease-out) var(--d) backwards; }
	.trow:first-child { box-shadow: 0 0 26px -6px var(--c); }
	.tr { width: 1.6rem; text-align: center; }
	.tn { flex: 1; }
	.tm { letter-spacing: -0.1em; }
</style>
