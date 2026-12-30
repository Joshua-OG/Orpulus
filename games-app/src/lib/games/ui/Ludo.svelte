<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Die from './common/Die.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';
	let { tv = false } = $props();
	const v = $derived(room.view);

	// 52-square main track on a 15x15 grid, clockwise from red's start.
	const TRACK = [];
	const seg = (r0, c0, dr, dc, n) => { for (let k = 0; k < n; k++) TRACK.push([r0 + dr * k, c0 + dc * k]); };
	seg(6, 1, 0, 1, 5); seg(5, 6, -1, 0, 6); seg(0, 7, 0, 1, 2); seg(1, 8, 1, 0, 5); seg(6, 9, 0, 1, 6); seg(7, 14, 1, 0, 2);
	seg(8, 13, 0, -1, 5); seg(9, 8, 1, 0, 6); seg(14, 7, 0, -1, 2); seg(13, 6, -1, 0, 5); seg(8, 5, 0, -1, 6); seg(7, 0, -1, 0, 2);
	const HOMECOL = [
		(k) => [7, 1 + k], (k) => [1 + k, 7], (k) => [7, 13 - k], (k) => [13 - k, 7]
	];
	const YARD = [[1, 1], [1, 10], [10, 10], [10, 1]];
	const HEX = { red: '#ef4444', green: '#22c55e', yellow: '#eab308', blue: '#3b82f6' };
	const CORNER_C = ['red', 'green', 'yellow', 'blue'];

	function cellOf(c, prog, t) {
		if (prog === -1) { const [r0, c0] = YARD[c]; return [r0 + 1 + (t >> 1) * 2, c0 + 1 + (t & 1) * 2]; }
		if (prog >= 56) return [7, 7];
		if (prog >= 51) return HOMECOL[c](prog - 51);
		return TRACK[(c * 13 + prog) % 52];
	}
	const tokens = $derived.by(() => {
		const out = [];
		const stack = {};
		v.seats.forEach((s, si) => v.tokens[si].forEach((prog, t) => {
			const [r, c] = cellOf(s.c, prog, t);
			const key = r + ',' + c;
			const k = (stack[key] = (stack[key] ?? -1) + 1);
			out.push({ si, t, r, c, k, color: s.color, prog, can: v.phase === 'move' && v.turn === si && v.movable.includes(t) });
		}));
		return out;
	});
	const cur = $derived(v.seats[v.turn]);
	const myTurn = $derived(!v.over && (cur.id === room.me || (room.isHost && !room.player(cur.id))));
	const safeCells = $derived(new Set(v.safe.map((i) => TRACK[i].join(','))));
	const startCells = new Set([0, 13, 26, 39].map((i) => TRACK[i].join(',')));
	const homeCells = new Map();
	for (let c = 0; c < 4; c++) for (let k = 0; k < 5; k++) homeCells.set(HOMECOL[c](k).join(','), CORNER_C[c]);
	const startColor = (key) => CORNER_C[[0, 13, 26, 39].findIndex((i) => TRACK[i].join(',') === key)];
	const trackSet = new Set(TRACK.map((x) => x.join(',')));
</script>

<div class="ludo">
	<div class="players">
		{#each v.seats as s, i}
			<div class="pl" class:active={!v.over && v.turn === i} style="--c:{HEX[s.color]}">
				<PlayerChip id={s.id} size="sm" />
				<span class="small">{v.tokens[i].filter((x) => x >= 56).length}/4 home{v.finished.includes(i) ? ` · #${v.finished.indexOf(i) + 1} 🏅` : ''}</span>
			</div>
		{/each}
	</div>

	<div class="wrap">
		<div class="board">
			{#each Array(225) as _, idx}
				{@const r = Math.floor(idx / 15)}
				{@const c = idx % 15}
				{@const key = r + ',' + c}
				{#if trackSet.has(key) || homeCells.has(key)}
					<div class="sq" style="grid-row:{r + 1};grid-column:{c + 1};{homeCells.has(key) ? `background:${HEX[homeCells.get(key)]}aa` : startCells.has(key) ? `background:${HEX[startColor(key)]}cc` : ''}">{#if safeCells.has(key) && !startCells.has(key)}⭐{/if}</div>
				{/if}
			{/each}
			{#each YARD as [r0, c0], ci}
				<div class="yard" style="grid-row:{r0}/span 6;grid-column:{c0}/span 6;--c:{HEX[CORNER_C[ci]]}"><div class="inner"></div></div>
			{/each}
			<div class="hub" style="grid-row:7/span 3;grid-column:7/span 3"></div>
			{#each tokens as tk (tk.si + '-' + tk.t)}
				<button class="tok" class:can={tk.can && myTurn} class:home={tk.prog >= 56} style="--c:{HEX[tk.color]};top:calc({tk.r} * 100% / 15 + {tk.k * 6}%/15);left:calc({tk.c} * 100% / 15 + {tk.k * 10}%/15)" disabled={!(tk.can && myTurn) || tv} onclick={() => act('move', { token: tk.t })} aria-label="token {tk.t + 1}"></button>
			{/each}
		</div>
	</div>

	<div class="controls center">
		{#if v.over}<h2>🏁 Game over</h2>
		{:else}
			<div class="row center-row">
				<Die value={v.die ?? 1} rollKey={v.rolls} color={HEX[cur.color]} />
				<div>
					<PlayerChip id={cur.id} extra={myTurn ? ' — your turn' : "'s turn"} />
					<div class="mt-s">
						{#if myTurn && v.phase === 'roll'}<button class="btn primary large" onclick={() => act('roll')}>🎲 Roll</button>
						{:else if myTurn}<span class="chip">Tap a glowing token to move {v.die}</span>{/if}
					</div>
				</div>
			</div>
		{/if}
		{#each v.log as l, i}<div class="small" class:muted={i > 0}>{l}</div>{/each}
		<p class="dim small mt">Roll a 6 to leave the yard · 6s, captures and reaching home earn another roll · ⭐ squares are safe</p>
	</div>
	<HostBar />
	<Err />
</div>

<style>
	.players { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; margin-bottom: 0.7rem; }
	.pl { display: flex; flex-direction: column; align-items: center; padding: 0.35rem 0.7rem; border-radius: 12px; border: 2px solid var(--c); background: var(--panel-2); opacity: 0.75; }
	.pl.active { opacity: 1; box-shadow: 0 0 16px var(--c); }
	.wrap { width: min(100%, var(--board)); margin: 0 auto; }
	.board { position: relative; display: grid; grid-template-columns: repeat(15, minmax(0, 1fr)); grid-template-rows: repeat(15, minmax(0, 1fr)); aspect-ratio: 1; background: #f8fafc; border-radius: 12px; overflow: hidden; box-shadow: 0 12px 30px #0009; }
	.sq { border: 1px solid #cbd5e1; display: grid; place-items: center; font-size: clamp(0.5rem, 2vw, 0.9rem); }
	.yard { background: var(--c); padding: 12%; }
	.yard .inner { width: 100%; height: 100%; background: #fff; border-radius: 14%; }
	.hub { background: conic-gradient(from 45deg, #22c55e 0 25%, #eab308 0 50%, #3b82f6 0 75%, #ef4444 0); }
	.tok { position: absolute; width: calc(100% / 15 * 0.78); height: calc(100% / 15 * 0.78); margin: calc(100% / 15 * 0.11); border-radius: 50%; border: 2px solid #fff; background: radial-gradient(circle at 35% 30%, #fff9, var(--c) 55%); box-shadow: 0 2px 4px #0008; transition: top 0.35s, left 0.35s; padding: 0; z-index: 2; }
	.tok.can { cursor: pointer; animation: bob 0.8s infinite; box-shadow: 0 0 0 3px #fff, 0 0 14px var(--c); z-index: 3; }
	.tok.home { transform: scale(0.6); }
	@keyframes bob { 50% { transform: translateY(-18%); } }
	.controls { margin-top: 1rem; }
	.center-row { justify-content: center; gap: 1rem; align-items: center; }
	.mt-s { margin-top: 0.4rem; }
</style>
