<script>
	import { onMount, onDestroy } from 'svelte';
	import { load, save } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	let { game, user } = $props();

	// The Clockmaker's Study: a single-room point-and-click escape.
	const OBJECTS = {
		desk: { emoji: '🗄️', name: 'Desk', x: 12, y: 62 },
		clock: { emoji: '🕰️', name: 'Grandfather clock', x: 78, y: 40 },
		painting: { emoji: '🖼️', name: 'Painting', x: 44, y: 18 },
		bookshelf: { emoji: '📚', name: 'Bookshelf', x: 14, y: 26 },
		rug: { emoji: '🟫', name: 'Rug', x: 46, y: 78 },
		plant: { emoji: '🪴', name: 'Potted plant', x: 88, y: 76 },
		door: { emoji: '🚪', name: 'Door', x: 60, y: 44 }
	};
	const HINTS = [
		'The desk drawer is locked with 3 digits. Is there writing anywhere in the room?',
		'Look behind the painting — and count something in the bookshelf.',
		'The painting says "ROOT of the problem". The plant has roots…',
		'The trowel can dig. The clock needs a key to open its face.',
		'The clock stopped at a time. Hours and minutes make the door code.'
	];
	let s = $state(null);
	let msg = $state('Locked in the Clockmaker\'s study. Find a way out before the hour strikes!');
	let lockFor = $state(null);
	let code = $state('');
	let time = $state(0);
	let best = $state(null);
	let timer;

	onMount(async () => { best = await load(user, 'escape:best', null); reset(); });
	onDestroy(() => clearInterval(timer));
	function reset() {
		s = { inv: [], flags: {}, hints: 0, done: false };
		msg = 'Locked in the Clockmaker\'s study. Find a way out!';
		time = 0;
		clearInterval(timer);
		timer = setInterval(() => !s.done && time++, 1000);
	}
	let selected = $state(null);
	const has = (i) => s.inv.includes(i);
	const give = (i) => { if (!has(i)) s.inv.push(i); };
	function use(obj) {
		const f = s.flags;
		const item = selected;
		selected = null;
		switch (obj) {
			case 'painting':
				if (!f.painting) { f.painting = true; msg = 'You tilt the painting of a forest. Scratched on the back: "Start at the ROOT of the problem." Something falls out — a 🔩 small gear.'; give('🔩 gear'); }
				else msg = 'A forest painting. "Start at the ROOT of the problem."';
				break;
			case 'bookshelf':
				msg = 'Rows of books. Exactly 3 red books, 7 blue books and 2 green ones — arranged red, blue, green. A note: "Colours of the rainbow, in order, open the drawer."';
				f.books = true;
				break;
			case 'plant':
				if (item === '🪛 trowel' || has('🪛 trowel')) {
					if (!f.dug) { f.dug = true; msg = 'You dig around the roots and find a tiny 🗝️ brass key wrapped in cloth!'; give('🗝️ brass key'); }
					else msg = 'Just soil now.';
				} else msg = 'A large potted fern. The soil looks recently disturbed. You\'d need something to dig with.';
				break;
			case 'desk':
				if (f.drawer) {
					if (!has('🪛 trowel')) { give('🪛 trowel'); msg = 'Inside the drawer: a 🪛 garden trowel and a note: "Time is the key."'; }
					else msg = 'The open drawer is empty except for a note: "Time is the key."';
				} else { lockFor = 'drawer'; msg = 'The drawer has a 3-digit lock.'; }
				break;
			case 'rug':
				if (!f.rug) { f.rug = true; msg = 'Under the rug, chalk letters: "Hours then minutes. Four digits."'; }
				else msg = '"Hours then minutes. Four digits."';
				break;
			case 'clock':
				if (f.clockOpen) msg = f.gearIn ? 'The clock face reads 9:45. The pendulum swings again — and a click comes from the door.' : 'The open clock has an empty slot shaped like a small gear.';
				if (!f.clockOpen) {
					if (item === '🗝️ brass key' || has('🗝️ brass key')) { f.clockOpen = true; msg = 'The brass key opens the clock face. Inside: an empty slot shaped like a small gear. The hands are frozen.'; }
					else msg = 'A tall clock, stopped. Its glass face has a tiny keyhole.';
				} else if (!f.gearIn && has('🔩 gear')) {
					f.gearIn = true; s.inv = s.inv.filter((x) => x !== '🔩 gear');
					msg = 'You slot in the gear. The clock whirs, chimes, and the hands settle on 9:45.';
				}
				break;
			case 'door':
				lockFor = 'door';
				msg = 'A heavy door with a 4-digit keypad.';
				break;
		}
	}
	function tryCode() {
		if (lockFor === 'drawer') {
			if (code === '327') { s.flags.drawer = true; lockFor = null; use('desk'); }
			else { msg = '❌ The lock doesn\'t budge.'; navigator.vibrate?.(80); }
		} else if (lockFor === 'door') {
			if (s.flags.gearIn && (code === '0945' || code === '945' || code === '2145')) {
				s.done = true; lockFor = null; clearInterval(timer);
				msg = '🎉 The door swings open. You escaped!';
				const score = time + s.hints * 60;
				if (!best || score < best) { best = score; save(user, 'escape:best', best); }
				reportPlay(game.id, Math.max(1, 1800 - score), true);
			} else { msg = '❌ Beep-boop. Wrong code.'; navigator.vibrate?.(80); }
		}
		code = '';
	}
	function hint() { msg = '💡 ' + HINTS[Math.min(s.hints, HINTS.length - 1)]; s.hints++; }
	const fmt = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
</script>

{#if s}
	<div class="narrow">
		<div class="row between"><span class="chip">⏱️ {fmt(time)}</span><span class="chip">💡 {s.hints} hints (+1 min each)</span>{#if best}<span class="chip">🏆 {fmt(best)}</span>{/if}</div>
		<div class="room mt">
			{#each Object.entries(OBJECTS) as [id, o]}
				<button class="obj" class:opened={(id === 'clock' && s.flags.clockOpen) || (id === 'desk' && s.flags.drawer)} style="left:{o.x}%;top:{o.y}%" onclick={() => use(id)} title={o.name}><span>{o.emoji}</span><small>{o.name}</small></button>
			{/each}
		</div>
		<div class="panel msg">{msg}</div>
		{#if lockFor}
			<form class="panel row mt" onsubmit={(e) => { e.preventDefault(); tryCode(); }}>
				<span>{lockFor === 'door' ? '🔢 Door keypad' : '🔐 Drawer lock'}</span>
				<input class="code" bind:value={code} inputmode="numeric" maxlength={lockFor === 'door' ? 4 : 3} placeholder={lockFor === 'door' ? '____' : '___'} />
				<button class="btn primary">Try</button><button type="button" class="btn ghost" onclick={() => (lockFor = null)}>✕</button>
			</form>
		{/if}
		<div class="panel mt">
			<div class="small muted">🎒 Inventory (tap to select, then tap an object)</div>
			<div class="row mt">{#each s.inv as i}<button class="chip" class:active={selected === i} onclick={() => (selected = selected === i ? null : i)}>{i}</button>{:else}<span class="dim small">Empty</span>{/each}</div>
		</div>
		<div class="row mt">
			{#if !s.done}<button class="btn" onclick={hint}>💡 Hint</button>{/if}
			<button class="btn ghost" onclick={reset}>🔁 Restart</button>
		</div>
		{#if s.done}<div class="panel center pop mt"><h2>🚪 Escaped in {fmt(time)}!</h2><p class="muted">{s.hints ? `with ${s.hints} hint${s.hints > 1 ? 's' : ''}` : 'with no hints — master escapist!'}</p></div>{/if}
	</div>
{/if}

<style>
	.room { position: relative; aspect-ratio: 16 / 10; background: linear-gradient(#3b2f2f 0 62%, #5b4636 62%); border-radius: 14px; border: 3px solid #78350f; overflow: hidden; box-shadow: inset 0 0 80px #000a; }
	.obj { position: absolute; transform: translate(-50%, -50%); background: none; border: none; display: flex; flex-direction: column; align-items: center; cursor: pointer; color: #fde68a; transition: transform 0.15s; }
	.obj span { font-size: clamp(2rem, 8vw, 3.4rem); filter: drop-shadow(0 4px 6px #000); }
	.obj small { font-size: 0.7rem; opacity: 0.7; }
	.obj:hover { transform: translate(-50%, -50%) scale(1.12); }
	.obj.opened span { filter: drop-shadow(0 0 10px #facc15); }
	.msg { margin-top: 0.8rem; min-height: 3.5rem; font-family: Georgia, serif; }
	.code { width: 7rem; font-size: 1.4rem; letter-spacing: 0.3em; text-align: center; }
</style>
