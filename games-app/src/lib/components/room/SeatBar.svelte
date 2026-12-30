<script>
	// Pass-and-play: shows who is on this device, whose turn it is, and puts up a curtain
	// while the device changes hands so nobody sees the next player's secret screen.
	import { room } from '#lib/client/room.svelte.js';
	import { fade, scale } from 'svelte/transition';
	import { backOut } from 'svelte/easing';
	import { turnOf, doneOf } from '#lib/client/turn.js';

	const d = $derived(room.data);
	const seats = $derived(room.seats);
	const holder = $derived(room.active ?? room.ownId);
	const v = $derived(room.view);
	const P = (id) => d?.players.find((p) => p.id === id);

	const turnId = $derived(turnOf(v, d?.players));
	const doneSet = $derived(doneOf(v));

	let curtainFor = $state(null);
	// When the turn moves to another player on this device, cover the screen and ask to pass it.
	let lastTurn = null;
	$effect(() => {
		const t = turnId;
		if (t === lastTurn) return;
		lastTurn = t;
		if (t && seats.includes(t) && t !== holder) curtainFor = t;
	});
	function pass(id) {
		if (id === holder) return;
		curtainFor = id;
	}
	function take() {
		room.setActive(curtainFor);
		curtainFor = null;
		window.scrollTo({ top: 0, behavior: 'instant' });
	}
	const nextSeat = $derived(seats.length > 1 ? seats[(seats.indexOf(holder) + 1) % seats.length] : null);
</script>

{#if seats.length > 1}
	<div class="seatbar" in:fade>
		<span class="lbl small muted">📱 On this device</span>
		<div class="chips">
			{#each seats as id (id)}
				{@const p = P(id)}
				<button class="seat" class:on={id === holder} class:turn={id === turnId} onclick={() => pass(id)} title={id === holder ? 'Holding the device' : `Pass to ${p?.name}`}>
					<span class="av" style="border-color:{p?.color}">{p?.avatar}</span>
					<span class="nm">{p?.name}</span>
					{#if id === turnId}<span class="tag">turn</span>{:else if doneSet.has(id)}<span class="tick">✓</span>{/if}
				</button>
			{/each}
		</div>
		{#if nextSeat}<button class="btn small primary" onclick={() => pass(nextSeat)}>Pass to {P(nextSeat)?.name} ➜</button>{/if}
	</div>
{/if}

{#if curtainFor}
	{@const p = P(curtainFor)}
	<div class="curtain" transition:fade={{ duration: 200 }} role="dialog" aria-modal="true" aria-label="Pass the device">
		<div class="inner" in:scale={{ start: 0.7, duration: 450, easing: backOut }}>
			<div class="phone">📱</div>
			<p class="muted">{turnId === curtainFor ? "It's their turn. Pass the device to" : 'Pass the device to'}</p>
			<div class="who"><span class="big-av" style="background:{p?.color}33;border-color:{p?.color}">{p?.avatar}</span><h1>{p?.name}</h1></div>
			<button class="btn primary xl glow-pulse" onclick={take}>I'm {p?.name} — show me</button>
			<button class="btn ghost small" onclick={() => (curtainFor = null)}>Not yet</button>
		</div>
	</div>
{/if}

<style>
	.seatbar { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; padding: 0.5rem 0.7rem; margin-bottom: 0.8rem; border-radius: 16px; background: var(--panel); border: 1px solid var(--border); }
	.lbl { white-space: nowrap; }
	.chips { display: flex; gap: 0.35rem; flex-wrap: wrap; flex: 1; }
	.seat { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.25rem 0.6rem 0.25rem 0.25rem; border-radius: 999px; border: 2px solid transparent; background: var(--panel-2); color: var(--text); font: inherit; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: transform 0.25s var(--spring), border-color 0.2s, background 0.2s; }
	.seat:active { transform: scale(0.93); }
	.seat.on { border-color: var(--accent); background: rgba(167, 139, 250, 0.2); }
	.seat.turn { animation: glow-pulse 1.8s ease-out infinite; }
	.av { display: grid; place-items: center; width: 1.7rem; height: 1.7rem; border-radius: 50%; border: 2px solid; background: var(--bg-2); }
	.tag { font-size: 0.7rem; padding: 0 0.4rem; border-radius: 999px; background: var(--accent); color: #140f22; }
	.tick { color: var(--good); }
	.curtain { position: fixed; inset: 0; z-index: 200; display: grid; place-items: center; padding: 1.5rem; background: radial-gradient(circle at 50% 30%, #2a1f4a, #0b0a14 70%); }
	.inner { display: flex; flex-direction: column; align-items: center; gap: 0.6rem; text-align: center; max-width: 420px; }
	.phone { font-size: 4rem; animation: pass 1.6s ease-in-out infinite; }
	@keyframes pass { 0%, 100% { transform: translateX(-30px) rotate(-12deg); } 50% { transform: translateX(30px) rotate(12deg); } }
	.who { display: flex; flex-direction: column; align-items: center; gap: 0.3rem; margin-bottom: 0.6rem; }
	.who h1 { margin: 0; }
	.big-av { display: grid; place-items: center; width: 5rem; height: 5rem; border-radius: 50%; border: 3px solid; font-size: 2.8rem; animation: pop 0.6s var(--spring); }
</style>
