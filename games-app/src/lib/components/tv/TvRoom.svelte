<script>
	// What the TV shows for the room it is watching: lobby + join QR, the game, or the results.
	import { room } from '#lib/client/room.svelte.js';
	import { CATALOG_BY_ID } from '#lib/games/catalog.js';
	import Invite from '#lib/components/room/Invite.svelte';
	import Results from '#lib/components/room/Results.svelte';
	import GameView from '#lib/components/room/GameView.svelte';
	import TvStatus from '#lib/components/room/TvStatus.svelte';
	import PlayerChip from '#lib/games/ui/common/PlayerChip.svelte';
	import GameNight from '#lib/components/room/GameNight.svelte';
	import { useRoomSounds } from '#lib/client/sound.svelte.js';
	import ThemeLayer from '#lib/components/fx/ThemeLayer.svelte';
	import GameIntro from '#lib/components/fx/GameIntro.svelte';
	import GameFx from '#lib/components/fx/GameFx.svelte';

	// The TV is the room's speaker: game start, turn changes, timers and the win fanfare.
	useRoomSounds({ tv: true });
	import { flip } from 'svelte/animate';
	import { scale, fly } from 'svelte/transition';
	import { backOut, cubicOut } from 'svelte/easing';

	const d = $derived(room.data);
	const game = $derived(d ? CATALOG_BY_ID[d.gameId] : null);
</script>

{#if d && game}
	<ThemeLayer {game} tv />
	<GameIntro {game} tv active={d.status === 'playing' && !d.results} />
	<GameFx tv />
{/if}

<div class="tv">
	{#if !d || !game}
		<div class="center mt2 huge pulse">📺</div>
	{:else if d.status === 'lobby'}
		<div class="lobby" in:fly={{ y: 40, duration: 600, easing: cubicOut }}>
			<div class="center">
				{#key game.id}<div class="ge">{game.emoji}</div>{/key}
				<h1 class="huge">{game.name}</h1>
				<p class="muted big">{game.tagline}</p>
				<div class="players">
					{#each d.players.filter((p) => !p.spectator) as p (p.id)}
						<div class="pl" animate:flip={{ duration: 400 }} in:scale={{ start: 0.3, duration: 550, easing: backOut }} out:scale={{ duration: 250 }}><PlayerChip id={p.id} size="lg" /></div>
					{/each}
				</div>
				{#if d.night}<div class="tvnight"><GameNight big compact /></div>{/if}
			</div>
			{#key d.code}<Invite code={d.code} big />{/key}
		</div>
	{:else if d.results}
		<div in:scale={{ start: 0.9, duration: 500, easing: backOut }}><Results results={d.results} /></div>
	{:else}
		<div class="playing" in:fly={{ y: 40, duration: 600, easing: cubicOut }}>
			{#key d.code}<TvStatus {game} />{/key}
			<GameView tv />
		</div>
	{/if}
</div>

<style>
	/* Big screens get big boards: up to 78% of the screen height. */
	.tv { --board: min(92vw, 78vh); font-size: 1.1rem; }
	.lobby { display: grid; grid-template-columns: 1.3fr 1fr; gap: 3rem; align-items: center; min-height: 85vh; }
	.ge { display: inline-block; font-size: 7rem; animation: pop 0.7s var(--spring); filter: drop-shadow(0 12px 40px rgba(167, 139, 250, 0.45)); }
	.players { display: flex; flex-wrap: wrap; gap: 1rem 2rem; justify-content: center; margin-top: 2rem; }
	.playing { max-width: 92rem; margin: 0 auto; }
	.tvnight { max-width: 34rem; margin: 2rem auto 0; }
	@media (orientation: portrait) {
		.lobby { grid-template-columns: 1fr; gap: 1.5rem; min-height: 0; }
	}
	:global(.tv .game-card) { font-size: 3rem; min-height: 40vh; }
</style>
