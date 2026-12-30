<script>
	import { BASE } from '#lib/base.js';
	import { goto } from '$app/navigation';
	import { CATEGORIES, CATALOG_BY_ID } from '#lib/games/catalog.js';
	import { canPlay, visible } from '#lib/components/access.js';
	import { familyOf } from '#lib/games/families.js';
	import RatingBadge from '#lib/components/RatingBadge.svelte';
	import { supportsTeams } from '#lib/games/teams.js';
	import OptionsForm from '#lib/components/OptionsForm.svelte';
	import PinGate from '#lib/components/PinGate.svelte';
	import { LOCAL_GAMES } from '#lib/games/local/index.js';
	import { room } from '#lib/client/room.svelte.js';
	import { reportPlay } from '#lib/client/api.js';
	import ThemeLayer from '#lib/components/fx/ThemeLayer.svelte';
	import GameIntro from '#lib/components/fx/GameIntro.svelte';
	import { fly } from 'svelte/transition';

	let { data } = $props();
	const game = $derived(data.game);
	const user = $derived(data.user);
	const cat = $derived(CATEGORIES.find((c) => c.id === game.category));
	const allowed = $derived(canPlay(game, user));
	// Other decks/themes of the same game.
	const versions = $derived((familyOf(game.id)?.versions ?? []).map(([id, label]) => ({ g: CATALOG_BY_ID[id], label })).filter((v) => v.g && visible(v.g, user)));

	let values = $state({});
	let busy = $state(false);
	let err = $state('');
	let started = $state(false);
	let Comp = $state(null);
	// Phones: a sticky Play/Create bar while the start panel is scrolled out of view.
	let startPanel = $state();
	let startVisible = $state(true);
	$effect(() => {
		if (!startPanel || typeof IntersectionObserver === 'undefined') return;
		const io = new IntersectionObserver(([e]) => (startVisible = e.isIntersecting), { threshold: 0.15 });
		io.observe(startPanel);
		return () => io.disconnect();
	});
	const canStart = $derived(allowed && (game.kind === 'local' || (game.kind === 'room' && !!user)));

	$effect(() => {
		// reset when navigating between games
		const g = game;
		values = Object.fromEntries((g.options || []).map((o) => [o.key, o.default]));
		started = false;
		Comp = null;
		err = '';
	});

	async function createRoom() {
		busy = true;
		err = '';
		const res = await room.create(game.id, values);
		busy = false;
		if (res.ok) goto(`${BASE}/r/${res.code}`);
		else err = res.error;
	}

	async function startLocal() {
		const loader = LOCAL_GAMES[game.engine];
		if (!loader) {
			err = 'This game is still being built.';
			return;
		}
		Comp = (await loader()).default;
		started = true;
		reportPlay(game.id);
	}
</script>

<svelte:head><title>{game.name} · orpulus.com/games</title></svelte:head>

<ThemeLayer {game} quiet={started} />
<GameIntro {game} active={started} />

<div class="container">
	{#if game.rating === 'intimate' && !allowed}
		<PinGate {user} />
	{:else if started && Comp}
		<div class="row between mb">
			<button class="btn small ghost" onclick={() => (started = false)}>← {game.name}</button>
			<span class="muted small">{game.emoji} {game.name}</span>
		</div>
		<Comp {game} {user} config={game.config || {}} aiEnabled={data.aiEnabled} />
	{:else}
		<div class="detail" style="--c:{cat?.color}">
			<div class="panel pad-lg hero">
				<div class="emoji float">{game.emoji}</div>
				<div>
					<div class="row small"><a href="{BASE}/">Library</a><span class="dim">/</span><span class="muted">{cat?.emoji} {cat?.name}</span></div>
					<h1>{game.name}</h1>
					<p class="big muted">{game.tagline}</p>
					<div class="row">
						<RatingBadge rating={game.rating} age={game.age} />
						<span class="badge">👥 {game.players[0] === game.players[1] ? game.players[0] : `${game.players[0]}–${game.players[1]}`} players</span>
						<span class="badge">⏱️ ~{game.minutes} min</span>
						<span class="badge">{game.kind === 'room' ? '📱 Phones or pass-and-play · 📺 TV' : '🧍 One device'}</span>
						{#if supportsTeams(game)}<span class="badge">🤝 Team play</span>{/if}
					</div>
					{#if versions.length > 1}
						<nav class="versions row" aria-label="Versions of this game">
							<span class="small muted">🔀 Versions</span>
							{#each versions as v (v.g.id)}
								<a class="chip" class:active={v.g.id === game.id} aria-current={v.g.id === game.id ? 'page' : undefined} href="{BASE}/play/{v.g.id}" data-sveltekit-replacestate data-sveltekit-noscroll>{v.g.emoji} {v.label}{canPlay(v.g, user) ? '' : ' 🔒'}</a>
							{/each}
						</nav>
					{/if}
				</div>
			</div>

			<div class="grid two mt">
				<div class="panel">
					<h3>How to play</h3>
					<ol class="how">
						{#each game.howTo as step}<li>{step}</li>{/each}
					</ol>
					{#if game.category === 'drinking'}
						<div class="alert warn small">🍻 Drink responsibly. Every card offers a forfeit instead, water counts as a drink, and nobody has to drink. Plan your ride home.</div>
					{/if}
					{#if game.rating === 'intimate'}
						<div class="alert info small">💜 Consent first. Pass any card, pause any time, and check in with each other. A "red" check-in pauses the game for both of you.</div>
					{/if}
				</div>

				<div class="panel stack" bind:this={startPanel}>
					{#if !allowed}
						<h3>🔒 Locked</h3>
						{#if game.rating === 'adult'}
							<p class="muted">This is an 18+ game. {user ? 'Enable 18+ content in your profile.' : 'Sign in with an 18+ profile.'}</p>
							<a class="btn primary" href={BASE + (user ? '/profile' : '/login')}>{user ? 'Open profile' : 'Sign in'}</a>
						{/if}
						{#if game.kind === 'room'}<p class="small muted">Friends can still invite you into their room with a code.</p>{/if}
					{:else if game.kind === 'room'}
						<h3>Start a room</h3>
						{#if !user}
							<p class="muted">Sign in to host. Guests can join with a room code — no account needed.</p>
							<div class="row"><a class="btn primary" href="{BASE}/login?next=/play/{game.id}">Sign in to host</a><a class="btn" href="{BASE}/join">Join with a code</a></div>
						{:else}
							<OptionsForm options={game.options} bind:values />
							<button class="btn primary large" onclick={createRoom} disabled={busy}>{busy ? 'Creating…' : '🚀 Create room'}</button>
							<p class="small dim">You'll get a 4-letter code and a QR code to share. Put the room on a TV with TV mode.</p>
						{/if}
					{:else}
						<h3>Ready?</h3>
						<button class="btn primary xl" onclick={startLocal}>▶ Play now</button>
						{#if !user}<p class="small dim">Playing as a guest — progress saves on this device only.</p>{/if}
					{/if}
					{#if err}<div class="alert">{err}</div>{/if}
				</div>
			</div>
		</div>
		{#if canStart && !startVisible}
			<div class="stickycta" transition:fly={{ y: 80, duration: 260 }}>
				<span class="row nowrap"><span class="se">{game.emoji}</span><b class="sn">{game.name}</b></span>
				{#if game.kind === 'room'}
					<button class="btn primary" onclick={createRoom} disabled={busy}>{busy ? 'Creating…' : '🚀 Create room'}</button>
				{:else}
					<button class="btn primary" onclick={startLocal}>▶ Play now</button>
				{/if}
			</div>
		{/if}
	{/if}
</div>

<style>
	.hero { display: flex; gap: 1.5rem; align-items: center; background: linear-gradient(135deg, color-mix(in srgb, var(--c) 30%, transparent), var(--panel)); animation: rise 0.5s var(--ease-out) backwards; }
	.detail .grid > * { animation: rise 0.5s var(--ease-out) backwards; }
	.detail .grid > :nth-child(1) { animation-delay: 0.08s; }
	.detail .grid > :nth-child(2) { animation-delay: 0.16s; }
	.emoji { filter: drop-shadow(0 10px 30px color-mix(in srgb, var(--c) 60%, transparent)); }
	.emoji { font-size: clamp(4rem, 12vw, 7rem); line-height: 1; view-transition-name: game-emoji; }
	.versions { margin-top: 0.9rem; }
	.versions .chip { text-decoration: none; padding: 0.45rem 0.85rem; }
	.how { padding-left: 1.2rem; margin: 0 0 1rem; }
	.how li { margin-bottom: 0.4rem; }
	.stickycta { display: none; }
	@media (max-width: 820px) {
		.stickycta {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 0.8rem;
			position: fixed;
			left: 0.6rem;
			right: 0.6rem;
			bottom: max(0.6rem, env(safe-area-inset-bottom));
			z-index: 40;
			padding: 0.55rem 0.55rem 0.55rem 1rem;
			border-radius: 999px;
			background: rgba(19, 17, 31, 0.92);
			border: 1px solid color-mix(in srgb, var(--c, var(--accent)) 45%, transparent);
			box-shadow: var(--shadow);
			backdrop-filter: blur(14px);
			-webkit-backdrop-filter: blur(14px);
		}
		.stickycta .row { min-width: 0; flex-wrap: nowrap; }
		.se { font-size: 1.5rem; }
		.sn { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
		.stickycta .btn { flex-shrink: 0; }
	}
	@media (max-width: 640px) { .hero { flex-direction: column; text-align: center; } .hero .row { justify-content: center; } }
</style>
