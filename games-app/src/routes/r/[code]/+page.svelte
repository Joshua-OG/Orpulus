<script>
	import { BASE } from '#lib/base.js';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { room, guestProfile, saveGuest, restoreGuest } from '#lib/client/room.svelte.js';
	import { CATALOG_BY_ID } from '#lib/games/catalog.js';
	import Lobby from '#lib/components/room/Lobby.svelte';
	import Results from '#lib/components/room/Results.svelte';
	import GameView from '#lib/components/room/GameView.svelte';
	import AvatarPicker from '#lib/components/AvatarPicker.svelte';
	import SeatBar from '#lib/components/room/SeatBar.svelte';
	import { useRoomSounds, soundOn, setSound } from '#lib/client/sound.svelte.js';
	import { rememberRoom, forgetRoom } from '#lib/client/lastRoom.js';
	import { effects, setEffects } from '#lib/client/effects.svelte.js';
	import ThemeLayer from '#lib/components/fx/ThemeLayer.svelte';
	import GameIntro from '#lib/components/fx/GameIntro.svelte';
	import GameFx from '#lib/components/fx/GameFx.svelte';
	import { fly, scale } from 'svelte/transition';
	import { cubicOut, backOut } from 'svelte/easing';

	let { data } = $props();
	const code = $derived(page.params.code.toUpperCase());
	let needName = $state(false);
	let name = $state('');
	let avatar = $state('🦊');
	let ageOk = $state(false);
	let err = $state('');
	let joining = $state(false);
	let menu = $state(false);
	let tools = $state(false); // phone ⋯ menu
	let sure = $state(false); // "Leave?" confirmation showing

	const d = $derived(room.data);
	const game = $derived(d ? CATALOG_BY_ID[d.gameId] : null);
	const meP = $derived(d?.players.find((p) => p.id === d.me));
	const adult = $derived(game && (game.rating === 'adult' || game.rating === 'intimate'));

	onMount(() => {
		// Guests: bring back the name this browser's long-lived cookie remembers, before connecting.
		if (!data.user) restoreGuest(data.guest);
		room.ensure();
		if (room.data?.code === code) return;
		if (data.user) join();
		else {
			const g = guestProfile();
			name = g.name || '';
			avatar = g.avatar || '🦊';
			if (g.name) join();
			else {
				needName = true;
				// This browser forgot us? The server may remember this phone's name from an earlier game.
				fetch(BASE + '/api/guest')
					.then((r) => r.json())
					.then(({ guest }) => {
						if (!guest || name.trim()) return;
						name = guest.name;
						avatar = guest.avatar;
						remembered = guest.name;
					})
					.catch(() => {});
			}
		}
	});
	let remembered = $state(false);

	async function join(e) {
		e?.preventDefault();
		joining = true;
		err = '';
		if (!data.user) saveGuest({ name, avatar });
		const r = await room.join(code, { name, avatar, ageOk });
		joining = false;
		if (r.ok) {
			needName = false;
			// Remember this guest's name for this phone, for next time.
			if (!data.user && name.trim())
				fetch(BASE + '/api/guest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: name.trim(), avatar, guestId: guestProfile().guestId }) }).catch(() => {});
		}
		else {
			err = r.error;
			if (!data.user) needName = true;
		}
	}

	async function confirmAge() {
		const r = await room.emit('room:confirmAge');
		if (!r.ok) err = r.error;
	}

	async function leave() {
		await room.leave();
		forgetRoom();
		goto(BASE + '/');
	}

	// Phones: "your turn" chime + buzz, 🔔 in the tab title, the fanfare when you win.
	useRoomSounds();
	let sound = $state(soundOn());
	function toggleSound() {
		sound = !sound;
		setSound(sound);
	}
	// Remember this room so the home page can offer "Back to your game" if you wander off.
	$effect(() => {
		if (d?.code === code && game) rememberRoom({ code, gameId: game.id });
	});
</script>

<svelte:head><title>{game ? `${game.emoji} ${game.name}` : 'Room'} · {code}</title></svelte:head>

<div class="container">
	{#if room.kicked}
		<div class="panel pad-lg center narrow"><h2>You were removed from the room</h2><a class="btn primary" href="{BASE}/" onclick={forgetRoom}>Back to library</a></div>
	{:else if needName}
		<form class="panel pad-lg glow narrow stack" onsubmit={join}>
			<h1>Join room <span class="gradient-text">{code}</span></h1>
			{#if remembered}<div class="alert good small">👋 Welcome back, <b>{remembered}</b>! Just tap Join, or change your name below.</div>{/if}
			<div><label for="nm">Your name</label><input id="nm" bind:value={name} maxlength="20" required placeholder="What should we call you?" /></div>
			<div role="group" aria-labelledby="av-l"><span id="av-l" class="label">Pick an avatar</span><AvatarPicker bind:avatar showColor={false} /></div>
			<label class="inline small"><input type="checkbox" bind:checked={ageOk} /> I'm 18+ (needed for drinking & spicy games)</label>
			{#if err}<div class="alert">{err}</div>{/if}
			<button class="btn primary large" disabled={joining || !name.trim()}>{joining ? 'Joining…' : remembered && name.trim() ? `Join game as ${avatar} ${name.trim()} →` : 'Join game →'}</button>
			<p class="small muted center">Have an account? <a href="{BASE}/login?next=/r/{code}">Sign in</a> to save stats.</p>
		</form>
	{:else if !d || d.code !== code}
		<div class="center mt2">
			{#if err}
				<div class="alert narrow">{err}</div>
				<a class="btn mt" href="{BASE}/join">Try another code</a>
			{:else}
				<div class="huge pulse">🎲</div>
				<p class="muted">Connecting to room {code}…</p>
			{/if}
		</div>
	{:else}
		{#if game}
			<ThemeLayer {game} />
			<GameIntro {game} active={d.status === 'playing' && !d.results} />
			<GameFx />
		{/if}
		<div class="bar row between">
			<div class="row">
				<span class="code">{d.code}</span>
				<span class="muted small hide-sm">{game.emoji} {game.name}</span>
				{#if !room.connected}<span class="badge adult pulse">reconnecting…</span>{/if}
			</div>
			<div class="row tools-wrap">
				<button class="btn small ghost" onclick={toggleSound} aria-pressed={sound} title={sound ? 'Sound on: your-turn chime (tap to mute)' : 'Sound off (tap to turn on)'}>{sound ? '🔊' : '🔇'}</button>
				<!-- Phones: everything else folds into the ⋯ menu so the bar never wraps. -->
				<button class="btn small ghost more" aria-label="Room menu" aria-expanded={tools} onclick={() => { tools = !tools; sure = false; }}>{tools ? '✕' : '⋯'}</button>
				<div class="tools" class:open={tools}>
					{#if room.isHost && d.status === 'playing'}
						<button class="btn small" onclick={() => { menu = !menu; tools = false; }}>⚙️ Host</button>
					{/if}
					<a class="btn small ghost" href="{BASE}/r/{code}/tv" target="_blank">📺 TV view</a>
					<button class="btn small ghost fxbtn" class:off={!effects.on} onclick={() => setEffects(!effects.on)} aria-pressed={effects.on} aria-label="Themed effects" title={effects.on ? 'Themed animations on (tap to turn off)' : 'Themed animations off (tap to turn on)'}>✨<span class="lbl"> Effects {effects.on ? 'on' : 'off'}</span></button>
					{#if sure}
						<span class="confirm row" in:scale={{ start: 0.85, duration: 200 }}>
							<span class="small muted">Leave {d.status === 'playing' ? 'mid-game' : 'the room'}?</span>
							<button class="btn small bad" onclick={leave}>Yes, leave</button>
							<button class="btn small ghost" onclick={() => (sure = false)}>Stay</button>
						</span>
					{:else}
						<button class="btn small ghost" onclick={() => (sure = true)}>🚪 Leave</button>
					{/if}
				</div>
			</div>
		</div>
		{#if tools}<button class="scrim" aria-label="Close room menu" onclick={() => { tools = false; sure = false; }}></button>{/if}
		{#if menu && room.isHost}
			<div class="panel row mb" transition:fly={{ y: -10, duration: 220 }}>
				<button class="btn small" onclick={() => { room.host('restart'); menu = false; }}>🔁 Restart</button>
				<button class="btn small" onclick={() => { room.host('lobby'); menu = false; }}>🏠 Back to lobby</button>
				<a class="btn small" href="{BASE}/r/{d.code}/tv" target="_blank">📺 Open TV view</a>
			</div>
		{/if}

		{#if adult && meP && !meP.ageOk}
			<div class="panel pad-lg narrow center stack">
				<h2>🔞 This is an 18+ game</h2>
				<p class="muted">Confirm you're 18 or older to play. Otherwise ask the host to switch games.</p>
				<button class="btn primary" onclick={confirmAge}>I'm 18+, let me in</button>
				<button class="btn ghost" onclick={leave}>Leave room</button>
				{#if err}<div class="alert">{err}</div>{/if}
			</div>
		{:else if d.status === 'lobby'}
			<div in:fly={{ y: 24, duration: 420, easing: cubicOut }}><Lobby user={data.user} /></div>
		{:else if d.results}
			<div in:scale={{ start: 0.92, duration: 450, easing: backOut }}><Results results={d.results} /></div>
		{:else if meP?.spectator}
			<div in:fly={{ y: 24, duration: 420, easing: cubicOut }}>
				<div class="alert info mb">👀 You're watching this round — you'll be seated next game.</div>
				<GameView tv />
			</div>
		{:else}
			<SeatBar />
			<!-- Re-mount per seat so one player's revealed card/selection never carries over to the next. -->
			{#key room.me}
				<div in:fly={{ y: 24, duration: 420, easing: cubicOut }}><GameView /></div>
			{/key}
		{/if}
	{/if}
</div>

<style>
	.bar { margin-bottom: 0.9rem; flex-wrap: nowrap; position: relative; z-index: 46; }
	.bar > .row:first-child { min-width: 0; flex-wrap: nowrap; }
	.tools-wrap { flex-wrap: nowrap; position: relative; }
	.tools { display: flex; gap: 0.6rem; align-items: center; }
	.more, .lbl { display: none; }
	.confirm { flex-wrap: nowrap; gap: 0.4rem; }
	.fxbtn.off { filter: grayscale(1); opacity: 0.55; }
	.scrim { position: fixed; inset: 0; z-index: 45; background: rgba(0, 0, 0, 0.4); border: 0; padding: 0; cursor: default; }
	/* Phones: room code + sound + ⋯; the rest drops down as a menu. */
	@media (max-width: 640px) {
		.more { display: inline-flex; min-width: 44px; font-size: 1.1rem; }
		.lbl { display: inline; }
		.tools {
			display: none;
			position: absolute;
			top: calc(100% + 0.5rem);
			right: 0;
			flex-direction: column;
			align-items: stretch;
			min-width: 220px;
			padding: 0.6rem;
			border-radius: var(--radius);
			background: var(--bg-2);
			border: 1px solid var(--border);
			box-shadow: var(--shadow);
		}
		.tools.open { display: flex; animation: drop 0.22s var(--ease-out); }
		.tools > .btn { justify-content: flex-start; }
		.tools .confirm { flex-direction: column; align-items: stretch; flex-wrap: wrap; }
		.tools .confirm > .small { text-align: center; padding: 0.2rem 0; }
	}
	@keyframes drop { from { opacity: 0; transform: translateY(-6px) scale(0.97); } }
	/* Room code with a slow shimmering gradient, so it's easy to spot and read out. */
	.code {
		font-family: var(--display); font-weight: 700; font-size: 1.3rem; letter-spacing: 0.12em; padding: 0.2rem 0.7rem; border-radius: 10px;
		background: linear-gradient(var(--panel-2), var(--panel-2)) padding-box, var(--grad) border-box;
		border: 2px solid transparent;
		background-size: 100%, 200% 200%;
		animation: grad-shift 5s ease-in-out infinite;
	}
</style>
