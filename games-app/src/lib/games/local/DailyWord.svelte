<script>
	import { onMount } from 'svelte';
	import { ANSWERS } from '#lib/games/content/words.js';
	import { load, save, dayNumber, seeded } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	let { game, user } = $props();

	const day = dayNumber();
	const answer = ANSWERS[Math.floor(seeded(day * 2654435761 % 2147483647)() * ANSWERS.length)].toUpperCase();
	let guesses = $state([]);
	let cur = $state('');
	let shake = $state(false);
	let stats = $state({ played: 0, won: 0, streak: 0, best: 0, last: null, dist: [0, 0, 0, 0, 0, 0] });
	let practice = $state(false);
	let target = $state(answer);
	const done = $derived(guesses.includes(target) || guesses.length >= 6);
	const won = $derived(guesses.includes(target));

	onMount(async () => {
		stats = await load(user, 'word:stats', stats);
		const g = await load(user, 'word:today', null);
		if (g?.day === day) guesses = g.guesses;
	});
	function score(g, t = target) {
		const res = Array(5).fill('miss');
		const left = t.split('');
		for (let i = 0; i < 5; i++) if (g[i] === t[i]) { res[i] = 'hit'; left[i] = null; }
		for (let i = 0; i < 5; i++) if (res[i] !== 'hit') { const k = left.indexOf(g[i]); if (k >= 0) { res[i] = 'near'; left[k] = null; } }
		return res;
	}
	function submit() {
		if (done) return;
		if (cur.length !== 5) { shake = true; setTimeout(() => (shake = false), 350); return; }
		guesses = [...guesses, cur];
		cur = '';
		if (practice) return;
		save(user, 'word:today', { day, guesses });
		if (guesses.includes(target) || guesses.length >= 6) {
			const w = guesses.includes(target);
			stats.played++;
			if (w) { stats.won++; stats.dist[guesses.length - 1]++; stats.streak = stats.last === day - 1 ? stats.streak + 1 : 1; stats.best = Math.max(stats.best, stats.streak); }
			else stats.streak = 0;
			stats.last = day;
			save(user, 'word:stats', stats);
			reportPlay(game.id, w ? 7 - guesses.length : 0, w);
		}
	}
	function press(k) {
		if (done) return;
		if (k === 'ENTER') submit();
		else if (k === '⌫') cur = cur.slice(0, -1);
		else if (cur.length < 5 && /^[A-Z]$/.test(k)) cur += k;
	}
	function key(e) {
		if (e.ctrlKey || e.metaKey) return;
		if (e.key === 'Enter') press('ENTER');
		else if (e.key === 'Backspace') press('⌫');
		else press(e.key.toUpperCase());
	}
	const RANK = { miss: 1, near: 2, hit: 3 };
	const keyState = $derived.by(() => {
		const m = {};
		for (const g of guesses) score(g).forEach((st, i) => { if (!m[g[i]] || RANK[st] > RANK[m[g[i]]]) m[g[i]] = st; });
		return m;
	});
	function share() {
		const em = { hit: '🟩', near: '🟨', miss: '⬛' };
		const txt = `Daily Word #${day % 10000} ${won ? guesses.length : 'X'}/6\n` + guesses.map((g) => score(g).map((s) => em[s]).join('')).join('\n');
		navigator.clipboard?.writeText(txt);
		alert('Copied!\n\n' + txt);
	}
	function startPractice() {
		practice = true;
		target = ANSWERS[Math.floor(Math.random() * ANSWERS.length)].toUpperCase();
		guesses = []; cur = '';
	}
	const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
</script>

<svelte:window onkeydown={key} />

<div class="narrow center">
	<div class="row" style="justify-content:center">
		<span class="chip">{practice ? '🎯 Practice' : `📅 Day ${day % 10000}`}</span>
		<span class="chip">🔥 Streak {stats.streak}</span><span class="chip">🏆 {stats.won}/{stats.played}</span>
	</div>
	<div class="grid6">
		{#each Array(6) as _, r}
			{@const g = guesses[r] ?? (r === guesses.length ? cur.padEnd(5) : '     ')}
			{@const sc = guesses[r] ? score(guesses[r]) : null}
			<div class="wrow" class:shake={shake && r === guesses.length}>
				{#each g.split('') as L, i}<span class="tile {sc?.[i] ?? ''}" class:filled={L.trim()} style="animation-delay:{i * 0.12}s">{L}</span>{/each}
			</div>
		{/each}
	</div>
	{#if done}
		<div class="panel pop">
			<h2>{won ? ['🤯 Genius!', '🔥 Magnificent!', '✨ Impressive!', '👏 Splendid!', '🙂 Great!', '😅 Phew!'][guesses.length - 1] : `The word was ${target}`}</h2>
			{#if !practice}
				<div class="dist">{#each stats.dist as n, i}<div class="bar"><span>{i + 1}</span><b style="width:{Math.max(8, (n / Math.max(1, ...stats.dist)) * 100)}%" class:me={won && guesses.length === i + 1}>{n}</b></div>{/each}</div>
				<button class="btn primary" onclick={share}>📋 Share result</button>
			{/if}
			<button class="btn" onclick={startPractice}>🎯 Practice word</button>
			{#if !practice}<p class="small dim">New word at midnight.</p>{/if}
		</div>
	{/if}
	<div class="kb">
		{#each ROWS as row, ri}
			<div class="krow">
				{#if ri === 2}<button class="k wide" onclick={() => press('ENTER')}>Enter</button>{/if}
				{#each row.split('') as L}<button class="k {keyState[L] ?? ''}" onclick={() => press(L)}>{L}</button>{/each}
				{#if ri === 2}<button class="k wide" onclick={() => press('⌫')}>⌫</button>{/if}
			</div>
		{/each}
	</div>
</div>

<style>
	.grid6 { display: grid; gap: 6px; justify-content: center; margin: 1rem 0; }
	.wrow { display: grid; grid-template-columns: repeat(5, min(15vw, 3.6rem)); gap: 6px; }
	.tile { aspect-ratio: 1; display: grid; place-items: center; border: 2px solid #334155; border-radius: 6px; font-size: 1.8rem; font-weight: 800; text-transform: uppercase; }
	.tile.filled { border-color: #64748b; }
	.tile.hit, .tile.near, .tile.miss { animation: flip 0.5s both; border-color: transparent; }
	.hit { background: #16a34a !important; color: #fff; }
	.near { background: #ca8a04 !important; color: #fff; }
	.miss { background: #374151 !important; color: #cbd5e1; }
	@keyframes flip { 0% { transform: rotateX(90deg); } 100% { transform: none; } }
	.shake { animation: shake 0.35s; }
	.kb { margin-top: 1rem; display: grid; gap: 6px; }
	.krow { display: flex; gap: 4px; justify-content: center; }
	.k { flex: 1; max-width: 2.6rem; padding: 0.9rem 0; border-radius: 6px; border: none; background: #475569; color: #fff; font-weight: 700; cursor: pointer; }
	.k.wide { max-width: 4.2rem; flex: 1.6; font-size: 0.8rem; }
	.dist { max-width: 260px; margin: 0.6rem auto; text-align: left; }
	.bar { display: flex; gap: 0.4rem; align-items: center; margin: 2px 0; font-size: 0.85rem; }
	.bar b { background: #475569; padding: 0 0.4rem; text-align: right; border-radius: 3px; }
	.bar b.me { background: #16a34a; }
</style>
