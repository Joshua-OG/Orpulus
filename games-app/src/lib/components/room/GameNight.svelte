<script>
	// Game Night scoreboard: running points across every game finished in this room tonight.
	import { room } from '#lib/client/room.svelte.js';
	import { CATALOG_BY_ID } from '#lib/games/catalog.js';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';

	/** compact: fewer rows (lobby); big: TV sizing */
	let { compact = false, big = false } = $props();
	const night = $derived(room.data?.night);
	const rows = $derived(night ? night.standings.filter((s) => s.here || s.points > 0).slice(0, compact ? 5 : 10) : []);
	const medal = (r) => ['🥇', '🥈', '🥉'][r - 1] ?? `${r}.`;
	const games = $derived(night ? night.history.map((g) => CATALOG_BY_ID[g.gameId]?.emoji ?? '🎮').join(' ') : '');
	function reset() {
		if (confirm('Start a new Game Night? The running scores go back to zero.')) room.host('resetNight');
	}
</script>

{#if night}
	<div class="night" class:big>
		<div class="row between head">
			<h3 style="margin:0">🌙 Game Night <span class="dim small">· {night.games} game{night.games === 1 ? '' : 's'}</span></h3>
			{#if room.isHost && !big}<button class="btn small ghost" onclick={reset} title="Start the scores again">Reset</button>{/if}
		</div>
		<div class="games dim small" title="Games played tonight">{games}</div>
		<div class="list">
			{#each rows as s (s.id)}
				<div class="r" class:me={s.id === room.me} class:gone={!s.here} animate:flip={{ duration: 500, easing: cubicOut }}>
					<span class="m">{medal(s.rank)}</span>
					<span class="av">{s.avatar}</span>
					<span class="nm">{s.name}{#if s.id === room.me}<span class="dim small"> (you)</span>{/if}</span>
					<span class="dim small w">{s.wins ? `${s.wins} win${s.wins === 1 ? '' : 's'}` : ''}</span>
					<b class="pts">{s.points}</b>
				</div>
			{/each}
		</div>
		{#if !compact}<p class="tiny dim">Each game: 🥇 3 pts · 🥈 2 · 🥉 1 · last place 0</p>{/if}
	</div>
{/if}

<style>
	.night { text-align: left; }
	.head { gap: 0.5rem; }
	.games { margin: 0.2rem 0 0.5rem; letter-spacing: 0.1em; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
	.list { display: flex; flex-direction: column; gap: 0.3rem; }
	.r { display: flex; align-items: center; gap: 0.5rem; padding: 0.35rem 0.6rem; border-radius: 12px; background: color-mix(in srgb, var(--panel) 80%, transparent); }
	.r:first-child { background: color-mix(in srgb, #facc15 14%, var(--panel)); }
	.r.me { outline: 2px solid color-mix(in srgb, var(--accent, #a78bfa) 60%, transparent); }
	.r.gone { opacity: 0.55; }
	.m { width: 1.8rem; text-align: center; }
	.av { font-size: 1.3em; }
	.nm { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
	.pts { font-variant-numeric: tabular-nums; min-width: 2ch; text-align: right; }
	.big { font-size: 1.35em; }
	.big .r { padding: 0.55rem 0.9rem; }
</style>
