<script>
	import { onMount } from 'svelte';
	import { load, save } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	let { game, user } = $props();

	const DAYS = 20;
	const ACTIONS = [
		{ id: 'fish', emoji: '🎣', name: 'Fish', desc: 'Food +, energy −', run: (s, r) => { const c = r() < 0.65 + s.tools.spear * 0.2; s.food += c ? 3 + Math.floor(r() * 3) : 0; s.energy -= 2; return c ? 'You catch a few fish. 🐟' : 'The fish win today.'; } },
		{ id: 'forage', emoji: '🥥', name: 'Forage', desc: 'Food + water, safe', run: (s, r) => { s.food += 1 + Math.floor(r() * 2); s.water += 1; s.energy -= 1; return 'Coconuts and berries. Not a feast, but something.'; } },
		{ id: 'water', emoji: '💧', name: 'Collect water', desc: 'Water ++', run: (s, r) => { s.water += 3 + s.tools.still * 2 + Math.floor(r() * 2); s.energy -= 1; return s.tools.still ? 'Your still drips clean water steadily.' : 'You fill shells with rainwater from leaves.'; } },
		{ id: 'rest', emoji: '😴', name: 'Rest', desc: 'Energy ++', run: (s) => { s.energy += 4 + s.tools.shelter * 2; s.morale += 1; return s.tools.shelter ? 'You sleep soundly in your shelter.' : 'You nap in the shade.'; } },
		{ id: 'build', emoji: '🔨', name: 'Build', desc: 'Make a tool (energy −−)', run: (s) => { const next = ['shelter', 'spear', 'still', 'signal'].find((t) => !s.tools[t]); if (!next) { s.morale += 1; return 'Nothing left to build. You carve a little statue for fun.'; } s.tools[next] = 1; s.energy -= 3; return { shelter: '🛖 You build a sturdy shelter!', spear: '🔱 You craft a fishing spear!', still: '⚗️ You build a solar water still!', signal: '🔥 You build a signal fire on the hill!' }[next]; } },
		{ id: 'explore', emoji: '🧭', name: 'Explore', desc: 'Risky — might find something', run: (s, r) => { s.energy -= 2; const x = r(); if (x < 0.25) { s.health -= 2; return '🦀 A crab gets you. Ouch.'; } if (x < 0.5) { s.food += 4; return '🍌 A grove of bananas!'; } if (x < 0.7) { s.morale += 3; return '🌅 A breathtaking view lifts your spirits.'; } if (x < 0.85 && !s.found.radio) { s.found.radio = true; return '📻 A broken radio washed ashore! Maybe you can signal with it…'; } s.water += 2; return '🏞️ A freshwater spring.'; } },
		{ id: 'signal', emoji: '🆘', name: 'Signal', desc: 'Try to get rescued', run: (s, r) => { s.energy -= 1; const chance = 0.04 + s.tools.signal * 0.12 + (s.found.radio ? 0.12 : 0) + s.day * 0.004; if (r() < chance) { s.rescued = true; return '🚁 A helicopter spots you! RESCUED!'; } return 'You wave and shout. Nothing but gulls.'; } }
	];
	const EVENTS = [
		(s) => { s.food = Math.max(0, s.food - 3); return '🐒 Monkeys raid your food stash!'; },
		(s) => { s.water += 3; return '🌧️ A rainstorm fills your containers.'; },
		(s) => { if (!s.tools.shelter) { s.health -= 2; return '⛈️ A storm batters you all night with no shelter.'; } return '⛈️ A storm rages, but your shelter holds.'; },
		(s) => { s.morale += 2; return '🐬 Dolphins play in the lagoon. You smile for the first time in days.'; },
		(s) => { s.food += 3; return '📦 A crate of supplies washes ashore!'; },
		(s) => { s.health -= 1; s.morale -= 1; return '🤒 You feel feverish.'; },
		(s) => { s.morale -= 2; return '🌑 Loneliness creeps in tonight.'; }
	];
	let s = $state(null);
	let log = $state([]);
	let best = $state({ days: 0, rescues: 0 });

	onMount(async () => { best = await load(user, 'survival:best', best); });
	function start() {
		s = { day: 1, food: 6, water: 6, energy: 8, health: 10, morale: 6, tools: { shelter: 0, spear: 0, still: 0, signal: 0 }, found: {}, over: false, rescued: false };
		log = ['🏝️ Day 1. You wake on a white beach, the wreck of your boat smouldering offshore.'];
	}
	const clamp = () => { for (const k of ['food', 'water', 'energy', 'health', 'morale']) s[k] = Math.max(0, Math.min(k === 'health' ? 10 : 15, s[k])); };
	function act(a) {
		if (s.over) return;
		if (s.energy <= 0 && a.id !== 'rest') { log = ['😩 Too exhausted. You must rest.', ...log]; return; }
		const lines = [a.run(s, Math.random)];
		if (!s.rescued) {
			// nightly upkeep
			s.food -= 2; s.water -= 2;
			if (s.food < 0) { s.health -= 2; lines.push('🍽️ Hunger gnaws at you.'); }
			if (s.water < 0) { s.health -= 3; lines.push('🥵 Dehydration hits hard.'); }
			if (s.morale <= 1) { s.health -= 1; lines.push('😞 Your spirit is fading.'); }
			if (Math.random() < 0.35) lines.push(EVENTS[Math.floor(Math.random() * EVENTS.length)](s));
			s.day++;
		}
		clamp();
		if (s.health <= 0) { s.over = true; lines.push('💀 You collapse on the sand. Game over.'); }
		else if (s.rescued) { s.over = true; }
		else if (s.day > DAYS) { s.over = true; s.rescued = true; lines.push('🚢 Day 20: a passing ship sees your camp. You survived!'); }
		log = [`Day ${Math.min(s.day, DAYS)}: ${lines.join(' ')}`, ...log].slice(0, 30);
		if (s.over) {
			const d = Math.min(s.day, DAYS);
			best = { days: Math.max(best.days, d), rescues: best.rescues + (s.rescued ? 1 : 0) };
			save(user, 'survival:best', best);
			reportPlay(game.id, d * 10 + (s.rescued ? 100 : 0), s.rescued);
		}
	}
	const BARS = [['health', '❤️', 10, '#ef4444'], ['food', '🍖', 15, '#f97316'], ['water', '💧', 15, '#38bdf8'], ['energy', '⚡', 15, '#facc15'], ['morale', '😊', 15, '#a855f7']];
</script>

<div class="narrow">
	{#if !s}
		<div class="panel pad-lg center stack">
			<div class="huge">🏝️</div>
			<h2>Shipwrecked.</h2>
			<p class="muted">Manage food, water, energy and morale. Build tools. Survive 20 days — or get rescued sooner.</p>
			<p class="small dim">Best: {best.days} days · {best.rescues} rescues</p>
			<button class="btn primary large" onclick={start}>Wash ashore</button>
		</div>
	{:else}
		<div class="row between"><h2>Day {Math.min(s.day, DAYS)} / {DAYS}</h2><span class="row">{#each Object.entries(s.tools) as [t, v]}{#if v}<span class="chip">{{ shelter: '🛖', spear: '🔱', still: '⚗️', signal: '🔥' }[t]} {t}</span>{/if}{/each}{#if s.found.radio}<span class="chip">📻 radio</span>{/if}</span></div>
		<div class="bars panel">
			{#each BARS as [k, e, max, col]}
				<div class="bar"><span>{e}</span><div class="track"><div style="width:{(s[k] / max) * 100}%;background:{col}"></div></div><b>{s[k]}</b></div>
			{/each}
		</div>
		{#if s.over}
			<div class="panel pad-lg center pop mt">
				<h2>{s.rescued ? '🚁 Rescued!' : '💀 Lost at sea'}</h2>
				<p>You lasted {Math.min(s.day, DAYS)} days.</p>
				<button class="btn primary" onclick={start}>Try again</button>
			</div>
		{:else}
			<div class="acts mt">
				{#each ACTIONS as a}<button class="choice-btn" onclick={() => act(a)}><span class="em">{a.emoji}</span><b>{a.name}</b><span class="tiny muted">{a.desc}</span></button>{/each}
			</div>
		{/if}
		<div class="log mt">{#each log as l, i}<p class:dim={i > 0} class="small">{l}</p>{/each}</div>
	{/if}
</div>

<style>
	.bars { display: grid; gap: 0.4rem; }
	.bar { display: grid; grid-template-columns: 1.6rem 1fr 2rem; gap: 0.5rem; align-items: center; }
	.track { height: 0.8rem; background: #1e293b; border-radius: 999px; overflow: hidden; }
	.track div { height: 100%; transition: width 0.4s; }
	.acts { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 0.5rem; }
	.acts .choice-btn { display: flex; flex-direction: column; align-items: center; gap: 0.2rem; }
	.em { font-size: 1.8rem; }
	.log p { margin: 0.25rem 0; }
</style>
