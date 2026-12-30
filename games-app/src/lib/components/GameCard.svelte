<script module>
	// The emoji flies from the card you tapped to the game page's big one (see .emoji on /play).
	let morphing = null;
	function morph(e) {
		if (!document.startViewTransition) return;
		if (morphing) morphing.style.viewTransitionName = '';
		morphing = e.currentTarget.querySelector('.emoji');
		if (morphing) morphing.style.viewTransitionName = 'game-emoji';
	}
</script>

<script>
	import { BASE } from '#lib/base.js';
	import RatingBadge from './RatingBadge.svelte';
	import { CATEGORIES } from '#lib/games/catalog.js';
	import { lockReason } from './access.js';
	import { tilt } from '#lib/client/fx.js';
	let { game, user, fav = false, onfav, index = 0, versions = 1 } = $props();
	const cat = $derived(CATEGORIES.find((c) => c.id === game.category));
	const lock = $derived(lockReason(game, user));
	const players = $derived(game.players[0] === game.players[1] ? `${game.players[0]}` : `${game.players[0]}–${game.players[1]}`);
</script>

<div class="cell">
	<a class="card" href={BASE + (game.kind === 'tool' ? game.href : `/play/${game.id}`)} style="--c:{cat?.color};--i:{Math.min(index, 11)}" class:locked={!!lock} use:tilt onclick={morph}>
		<span class="emoji">{game.emoji}</span>
		<h3>{game.name}</h3>
		<p class="small muted">{game.tagline}</p>
		<div class="meta row">
			<RatingBadge rating={game.rating} age={game.age} />
			{#if game.kind !== 'tool'}
				<span class="badge">👥 {players}</span>
				<span class="badge kind">{game.kind === 'room' ? '📱 Multi' : '🧍 Solo'}</span>
			{/if}
			{#if versions > 1}<span class="badge vers">🔀 {versions} versions</span>{/if}
		</div>
		{#if lock}<div class="lock small">🔒 {lock}</div>{/if}
	</a>
	{#if onfav}
		<button class="fav" aria-label="{fav ? 'Remove' : 'Add'} {game.name} {fav ? 'from' : 'to'} favorites" aria-pressed={fav} onclick={() => onfav(game.id)}>{fav ? '★' : '☆'}</button>
	{/if}
</div>

<style>
	.cell { position: relative; display: grid; min-width: 0; }
	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.3rem;
		padding: 1rem;
		border-radius: var(--radius);
		background: linear-gradient(160deg, color-mix(in srgb, var(--c) 22%, transparent), rgba(255, 255, 255, 0.03) 60%);
		border: 1px solid color-mix(in srgb, var(--c) 35%, transparent);
		color: var(--text);
		text-decoration: none !important;
		min-height: 170px;
		overflow: hidden;
		transform: perspective(700px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateY(var(--lift, 0px)) scale(var(--press, 1));
		transition: transform 0.35s var(--spring), box-shadow 0.3s, border-color 0.3s;
		/* backwards (not both): once it lands, hover/tilt transforms take over cleanly */
		animation: card-rise 0.5s var(--ease-out) backwards;
		animation-delay: calc(var(--i, 0) * 35ms);
	}
	@keyframes card-rise { from { opacity: 0; transform: translateY(18px) scale(0.97); } }
	/* Glare that follows the mouse (position set by the tilt action). */
	.card::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(260px circle at var(--mx, 50%) var(--my, 0%), rgba(255, 255, 255, 0.13), transparent 60%);
		opacity: 0;
		transition: opacity 0.3s;
	}
	@media (hover: hover) {
		.card:hover { --lift: -4px; box-shadow: 0 18px 44px -14px color-mix(in srgb, var(--c) 75%, transparent); border-color: color-mix(in srgb, var(--c) 70%, transparent); }
		.card:hover::after { opacity: 1; }
		.card:hover .emoji { animation: wiggle 0.6s var(--spring); }
	}
	.card:active { --press: 0.97; transition-duration: 0.08s; }
	@keyframes wiggle { 0% { transform: none; } 30% { transform: rotate(-14deg) scale(1.2); } 60% { transform: rotate(10deg) scale(1.15); } 100% { transform: none; } }
	/* Locked games: greyed picture, but the text stays readable. */
	.card.locked { background: rgba(255, 255, 255, 0.03); border-color: var(--border); }
	.card.locked .emoji { filter: grayscale(0.8); opacity: 0.6; }
	.emoji { font-size: 2.2rem; line-height: 1; display: inline-block; }
	.fav { position: absolute; top: 0.3rem; right: 0.3rem; width: 44px; height: 44px; background: none; border: none; color: var(--warn); font-size: 1.3rem; cursor: pointer; padding: 0; border-radius: 50%; transition: transform 0.3s var(--spring); z-index: 1; }
	.fav:active { transform: scale(1.5) rotate(20deg); }
	h3 { margin: 0.25rem 0 0; font-size: 1.08rem; }
	p { margin: 0; flex: 1; }
	.meta { gap: 0.3rem; margin-top: 0.4rem; }
	.vers { color: #ddd6fe; background: rgba(167, 139, 250, 0.2); }
	.lock { color: var(--warn); margin-top: 0.2rem; }
	/* Phones: two compact cards per row. */
	@media (max-width: 640px) {
		.card { padding: 0.8rem; min-height: 150px; }
		.emoji { font-size: 1.9rem; }
		h3 { font-size: 1rem; }
		p { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; flex: none; }
		.meta { margin-top: auto; padding-top: 0.4rem; }
		.kind { display: none; }
	}
</style>
