<script>
	import { BASE } from '#lib/base.js';
	import { room } from '#lib/client/room.svelte.js';
	import { CATALOG_BY_ID } from '#lib/games/catalog.js';
	import GamePicker from './GamePicker.svelte';
	import OptionsForm from '#lib/components/OptionsForm.svelte';
	import RatingBadge from '#lib/components/RatingBadge.svelte';
	import PlayerChip from '#lib/games/ui/common/PlayerChip.svelte';
	import Invite from './Invite.svelte';
	import LocalSeats from './LocalSeats.svelte';
	import TeamsPanel from './TeamsPanel.svelte';
	import GameNight from './GameNight.svelte';
	import { supportsTeams } from '#lib/games/teams.js';
	import { preloadRoomUi } from './GameView.svelte';
	import { flip } from 'svelte/animate';
	import { fly, slide } from 'svelte/transition';
	import { backOut, cubicOut } from 'svelte/easing';

	let { user } = $props();
	// Fetch the game's screen while everyone's still in the lobby, so "Start" is instant.
	$effect(() => {
		preloadRoomUi(game.engine);
	});
	const d = $derived(room.data);
	const game = $derived(CATALOG_BY_ID[d.gameId]);
	const players = $derived(d.players.filter((p) => !p.spectator));
	const spectators = $derived(d.players.filter((p) => p.spectator));
	const adult = $derived(game.rating === 'adult' || game.rating === 'intimate');
	const needAge = $derived(adult ? players.filter((p) => !p.ageOk) : []);
	const enough = $derived(players.length >= game.players[0] && players.length <= game.players[1]);
	const missing = $derived(Math.max(0, game.players[0] - players.length));
	const over = $derived(Math.max(0, players.length - game.players[1]));
	let picking = $state(false);
	let err = $state('');

	let values = $state({});
	$effect(() => {
		values = { ...d.options };
	});

	async function start() {
		err = '';
		const r = await room.host('start');
		if (!r.ok) err = r.error;
	}
	async function setOptions(v) {
		const r = await room.host('options', { options: v });
		if (!r.ok) err = r.error;
	}
	async function pick(id) {
		const g = CATALOG_BY_ID[id];
		const r = await room.host('setGame', { gameId: id, options: Object.fromEntries((g.options || []).map((o) => [o.key, o.default])) });
		if (r.ok) picking = false;
		else err = r.error;
	}
	const upNext = $derived((d.playlist || []).map((id) => CATALOG_BY_ID[id]).filter(Boolean));
	const unqueue = (id) => room.host('playlist', { playlist: d.playlist.filter((x) => x !== id) });
</script>

<div class="lobby">
	<div class="panel pad-lg glow gamebox">
		<div class="row between">
			<div class="row">
				{#key game.id}<span class="ge">{game.emoji}</span>{/key}
				<div>
					<h2 style="margin:0">{game.name}</h2>
					<div class="row small"><RatingBadge rating={game.rating} age={game.age} /><span class="muted">{game.players[0]}–{game.players[1]} players · ~{game.minutes} min</span></div>
				</div>
			</div>
			{#if room.isHost}<button class="btn small" aria-expanded={picking} onclick={() => (picking = !picking)}>{picking ? '✕ Close' : '🔄 Change game'}</button>{/if}
		</div>
		<p class="muted mt">{game.tagline}</p>
		<ol class="how small">{#each game.howTo as s}<li>{s}</li>{/each}</ol>

		{#if picking}
			<div class="panel mt" transition:slide={{ duration: 280, easing: cubicOut }}>
				<GamePicker {user} onpick={pick} />
			</div>
		{/if}
		{#if upNext.length}
			<div class="next row small">
				<b>⏭️ Up next</b>
				{#each upNext as g (g.id)}
					<span class="badge" animate:flip={{ duration: 250 }} in:fly={{ y: 8, duration: 250 }}>{g.emoji} {g.name}{#if room.isHost}<button class="unq" aria-label="Remove {g.name} from up next" onclick={() => unqueue(g.id)}>✕</button>{/if}</span>
				{/each}
			</div>
		{/if}

		{#if game.options?.length}
			<h3 class="mt">Settings {#if !room.isHost}<span class="dim small">(host decides)</span>{/if}</h3>
			<OptionsForm options={game.options} bind:values disabled={!room.isHost} onchange={setOptions} />
		{/if}
	</div>

	<div class="stack">
		<div class="panel">
			<Invite code={d.code} />
			{#if room.isHost && user && !adult}
				<label class="inline"><input type="checkbox" checked={d.listed} onchange={async e => {
					const res = await room.host('listing', { value: e.currentTarget.checked });
					err = res.error || '';
				}} /> List in open games</label>
				<p class="small muted">Anyone can join until the game starts or the room fills. Anyone who sees the code can reuse it later.</p>
			{:else if d.listed}
				<p class="small">Listed in open games</p>
			{/if}
		</div>
		<div class="panel">
			<div class="row between"><h3 style="margin:0">Players ({players.length})</h3><a class="btn small ghost" href="{BASE}/r/{d.code}/tv" target="_blank">📺 TV mode</a></div>
			<div class="plist">
				{#each players as p (p.id)}
					<div class="prow" animate:flip={{ duration: 350, easing: cubicOut }} in:fly={{ x: -30, duration: 450, easing: backOut }} out:fly={{ x: 30, duration: 250 }}>
						<PlayerChip id={p.id} dim={!p.connected} extra={p.id === d.hostId ? '👑 host' : p.ownerId ? `📱 on ${room.nameOf(p.ownerId)}'s device` : !p.connected ? '(away)' : ''} />
						{#if adult && !p.ageOk}<span class="badge adult">18+?</span>{/if}
						{#if room.isHost && p.id !== room.me && p.id !== room.ownId && !p.ownerId}
							<span class="spacer"></span>
							<button class="btn small ghost" title="Make spectator" aria-label="Make {p.name} a spectator" onclick={() => room.host('spectator', { playerId: p.id, value: true })}>👀</button>
							{#if !p.isGuest}<button class="btn small ghost" title="Make host" aria-label="Make {p.name} the host" onclick={() => room.host('transfer', { playerId: p.id })}>👑</button>{/if}
							<button class="btn small ghost" title="Remove" aria-label="Remove {p.name}" onclick={() => room.host('kick', { playerId: p.id })}>✕</button>
						{/if}
					</div>
				{/each}
				<!-- Empty seats still needed before the game can start. -->
				{#each Array(Math.min(missing, 6)) as _, i (i)}
					<div class="prow slot" in:fly={{ y: 8, duration: 300 }}><span class="sav">?</span><span class="dim small">Waiting for a player…</span></div>
				{/each}
			</div>
			{#if spectators.length}
				<div class="small muted mt">Watching:</div>
				{#each spectators as p (p.id)}
					<div class="prow">
						<PlayerChip id={p.id} size="sm" dim={!p.connected} />
						{#if room.isHost}<button class="btn small ghost" onclick={() => room.host('spectator', { playerId: p.id, value: false })}>Seat</button>{/if}
					</div>
				{/each}
			{/if}
		</div>
		{#if d.night}<div class="panel"><GameNight compact /></div>{/if}
		{#if supportsTeams(game)}<div class="panel"><TeamsPanel /></div>{/if}
		{#if room.seats.length}<div class="panel"><LocalSeats {adult} /></div>{/if}
	</div>

	<!-- Outside the columns so it can stick to the bottom of the screen on phones. -->
	<div class="panel stack startbox">
		{#if needAge.length}<div class="alert warn small">Waiting for 18+ confirmation: {needAge.map((p) => p.name).join(', ')}</div>{/if}
		{#if room.isHost}
			<button class="btn primary xl" class:glow-pulse={enough && !needAge.length} onclick={start} disabled={!enough || needAge.length > 0}>▶ Start game</button>
			{#if missing}<div class="small muted center">Need {missing} more player{missing === 1 ? '' : 's'} · share the code {d.code}</div>{:else if over}<div class="small muted center">Too many players: {game.name} takes up to {game.players[1]}. Make {over} a spectator (👀).</div>{/if}
		{:else}
			<div class="center muted waiting">Waiting for the host to start<span class="dots"><span>.</span><span>.</span><span>.</span></span></div>
		{/if}
		{#if err}<div class="alert small">{err}</div>{/if}
	</div>
</div>

<style>
	/* Desktop: game info on the left; invite, players and Start stacked on the right. */
	.lobby { display: grid; grid-template-columns: 1.5fr 1fr; grid-template-areas: 'game side' 'game start'; grid-template-rows: auto 1fr; gap: 1.2rem; align-items: start; }
	.gamebox { grid-area: game; }
	.lobby > .stack:not(.startbox) { grid-area: side; }
	.startbox { grid-area: start; }
	.ge { display: inline-block; font-size: 3rem; animation: pop 0.5s var(--spring), float 3.5s ease-in-out 0.5s infinite; }
	.how { padding-left: 1.2rem; color: var(--muted); }
	.plist { display: flex; flex-direction: column; gap: 0.4rem; margin-top: 0.6rem; }
	.prow { display: flex; align-items: center; gap: 0.3rem; }
	.slot { gap: 0.55rem; padding: 0.25rem 0.4rem; border: 1.5px dashed var(--border); border-radius: 999px; }
	.sav { display: inline-grid; place-items: center; width: 2rem; height: 2rem; border-radius: 50%; border: 1.5px dashed var(--dim); color: var(--dim); font-weight: 700; animation: pulse 2s infinite; }
	.next { margin-top: 1rem; }
	.next .badge { font-size: 0.85rem; padding: 0.25rem 0.7rem; color: var(--text); }
	.unq { all: unset; cursor: pointer; padding: 0.35rem 0.3rem; margin: -0.35rem -0.3rem -0.35rem 0.1rem; color: var(--muted); }
	.unq:focus-visible { outline: 3px solid var(--accent-3); border-radius: 6px; }
	.dots span { animation: dot 1.4s infinite; opacity: 0.2; }
	.dots span:nth-child(2) { animation-delay: 0.2s; }
	.dots span:nth-child(3) { animation-delay: 0.4s; }
	@keyframes dot { 0%, 60%, 100% { opacity: 0.2; } 30% { opacity: 1; } }
	/* Phones/tablets: one column, and Start stays pinned to the bottom while you scroll. */
	@media (max-width: 860px) {
		.lobby { display: flex; flex-direction: column; align-items: stretch; }
		.startbox {
			position: sticky;
			bottom: 0;
			z-index: 20;
			margin: 0 -0.25rem;
			padding-bottom: max(1.1rem, env(safe-area-inset-bottom));
			background: rgba(19, 17, 31, 0.92);
			box-shadow: 0 -12px 30px -12px #000a;
		}
	}
</style>
