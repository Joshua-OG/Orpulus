<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';
	let { tv = false } = $props();
	const v = $derived(room.view);
	const COLORS = { bottom: '#22d3ee', top: '#f472b6', left: '#a3e635', right: '#facc15' };
	const me = $derived(v.paddles.find((p) => p.id === room.me));
	// Rotate the field so *your* paddle is always at the bottom
	const ROT = { bottom: 0, top: 180, left: -90, right: 90 };
	const rot = $derived(tv || !v.mySide ? 0 : ROT[v.mySide]);
	let field = $state();
	let lastSent = 0;
	function move(e) {
		if (!me || !me.alive || v.over || tv) return;
		const r = field.getBoundingClientRect();
		const pt = e.touches ? e.touches[0] : e;
		const x = (pt.clientX - r.left) / r.width;
		// Screen position -> position along my side in field coordinates
		let along = x;
		if (v.mySide === 'top') along = 1 - x;
		if (v.mySide === 'right') along = 1 - x;
		const now = performance.now();
		if (now - lastSent < 30) return;
		lastSent = now;
		room.act('paddle', { pos: Math.max(0, Math.min(1, along)) });
	}
	const paddleStyle = (p) => {
		const len = v.paddleLen * 100;
		const a = (p.pos - v.paddleLen / 2) * 100;
		if (p.side === 'bottom') return `left:${a}%;bottom:0;width:${len}%;height:2.2%`;
		if (p.side === 'top') return `left:${a}%;top:0;width:${len}%;height:2.2%`;
		if (p.side === 'left') return `top:${a}%;left:0;height:${len}%;width:2.2%`;
		return `top:${a}%;right:0;height:${len}%;width:2.2%`;
	};
	const wallStyle = (side) => ({ bottom: 'left:0;right:0;bottom:0;height:1%', top: 'left:0;right:0;top:0;height:1%', left: 'top:0;bottom:0;left:0;width:1%', right: 'top:0;bottom:0;right:0;width:1%' })[side];
	const sides = ['bottom', 'top', 'left', 'right'];
</script>

<div class="pong">
	<div class="row center-row">
		{#each v.paddles as p}
			<span class="pl" class:out={!p.alive} style="--c:{COLORS[p.side]}"><PlayerChip id={p.id} size="sm" /> {'❤️'.repeat(Math.max(0, p.lives))}{p.alive ? '' : ' 💀'}</span>
		{/each}
	</div>
	<div class="field" bind:this={field} style="transform:rotate({rot}deg)" onpointermove={move} ontouchmove={(e) => { e.preventDefault(); move(e); }} role="application">
		{#each sides as s}
			{@const p = v.paddles.find((x) => x.side === s)}
			{#if !p || !p.alive}<div class="wall" style={wallStyle(s)}></div>{/if}
		{/each}
		{#each v.paddles.filter((p) => p.alive) as p (p.side)}
			<div class="paddle" class:mine={p.id === room.me} style="{paddleStyle(p)};--c:{COLORS[p.side]}"></div>
		{/each}
		{#if v.ball}<div class="ball" class:wait={v.ball.waiting} style="left:{v.ball.x * 100}%;top:{v.ball.y * 100}%"></div>{/if}
		<div class="mid"></div>
	</div>
	<div class="center mt">
		{#if v.over}
			<h2 class="pop">{v.winner ? (v.winner === room.me ? '🏆 You win!' : '🏓 Winner: ' + (room.player(v.winner)?.name ?? v.winner.split(':')[1])) : '🏁 Game over'}</h2>
			<p class="muted">Longest rally: {v.bestRally}</p>
		{:else}
			<p class="muted small">Rally: <strong>{v.rally}</strong> · best {v.bestRally} {me ? '· drag anywhere on the field to move your paddle' : ''}</p>
		{/if}
	</div>
	<HostBar />
	<Err />
</div>

<style>
	.center-row { justify-content: center; gap: 0.6rem; flex-wrap: wrap; margin-bottom: 0.6rem; }
	.pl { padding: 0.25rem 0.6rem; border-radius: 999px; border: 2px solid var(--c); background: var(--panel-2); }
	.pl.out { opacity: 0.4; }
	.field { position: relative; width: min(100%, var(--board)); aspect-ratio: 1; margin: 0 auto; background: radial-gradient(circle, #111827, #030712); border: 2px solid #334155; border-radius: 10px; touch-action: none; overflow: hidden; box-shadow: 0 0 40px #22d3ee22 inset; }
	.paddle { position: absolute; background: var(--c); border-radius: 6px; box-shadow: 0 0 14px var(--c); transition: left 0.06s linear, top 0.06s linear; }
	.paddle.mine { outline: 2px solid #fff; }
	.wall { position: absolute; background: repeating-linear-gradient(45deg, #475569 0 6px, #1e293b 6px 12px); }
	.ball { position: absolute; width: 3.2%; height: 3.2%; margin: -1.6% 0 0 -1.6%; border-radius: 50%; background: #fff; box-shadow: 0 0 14px #fff, 0 0 30px #22d3ee; transition: left 0.033s linear, top 0.033s linear; }
	.ball.wait { animation: blink 0.5s infinite; }
	@keyframes blink { 50% { opacity: 0.2; } }
	.mid { position: absolute; left: 0; right: 0; top: 50%; border-top: 2px dashed #ffffff18; pointer-events: none; }
</style>
