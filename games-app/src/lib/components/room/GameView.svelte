<script>
	// Loads the UI component for the room's engine.
	import { room } from '#lib/client/room.svelte.js';
	import { CATALOG_BY_ID } from '#lib/games/catalog.js';
	import { ROOM_UIS } from '#lib/games/ui/index.js';
	import { fade } from 'svelte/transition';
	let { tv = false } = $props();
	const game = $derived(CATALOG_BY_ID[room.data.gameId]);
	let Comp = $state(null);
	let loadedFor = '';
	$effect(() => {
		const eng = game.engine;
		if (eng === loadedFor) return;
		loadedFor = eng;
		// Already loaded (e.g. preloaded in the lobby)? Show it this frame, no "Loading…" flash.
		Comp = LOADED.get(eng) ?? null;
		if (Comp) return;
		ROOM_UIS[eng]?.().then((m) => {
			LOADED.set(eng, m.default);
			if (loadedFor === eng) Comp = m.default;
		});
	});
</script>

<script module>
	import { ROOM_UIS as UIS } from '#lib/games/ui/index.js';
	const LOADED = new Map();
	/** Load a room game's screen ahead of time so it appears the moment the game starts. */
	export function preloadRoomUi(engine) {
		if (!engine || LOADED.has(engine) || !UIS[engine]) return;
		UIS[engine]()
			.then((m) => LOADED.set(engine, m.default))
			.catch(() => {});
	}
</script>

{#if !ROOM_UIS[game.engine]}
	<div class="alert">This game's screen is missing.</div>
{:else if Comp}
	<div class="gv" in:fade={{ duration: 250 }}><Comp {tv} {game} /></div>
{:else}
	<div class="center mt2 loading"><div class="huge spin">{game.emoji}</div><div class="muted pulse">Loading {game.name}…</div></div>
{/if}

<style>
	.spin { display: inline-block; animation: spin-bounce 1.1s var(--spring) infinite; }
	@keyframes spin-bounce { 0% { transform: rotate(0) scale(1); } 50% { transform: rotate(180deg) scale(1.15); } 100% { transform: rotate(360deg) scale(1); } }
</style>
