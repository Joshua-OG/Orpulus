<script>
	import { onMount } from 'svelte';
	import { aiGenerate } from '#lib/client/api.js';
	import { load, save, today } from './_store.js';
	let { user, aiEnabled } = $props();

	const TEMPLATES = {
		'🏃 Get fit': ['Walk 15 minutes', 'Do 10 squats', 'Drink 8 glasses of water', 'Stretch for 10 minutes', 'Walk 20 minutes', 'Try a beginner workout video', 'Take the stairs everywhere'],
		'📖 Read more': ['Read 10 pages', 'Pick your next three books', 'Read before bed instead of scrolling', 'Read 15 pages', 'Write one sentence about what you read', 'Visit a library or bookshop', 'Read for 20 minutes'],
		'🧘 Calmer mind': ['2 minutes of slow breathing', 'Write three things you\'re grateful for', 'Phone-free first hour', 'A 10-minute walk outside, no headphones', 'Tidy one small space', 'Go to bed 30 minutes early', 'Do one thing slowly and mindfully'],
		'💰 Save money': ['Write down every purchase today', 'Cancel one unused subscription', 'Cook at home', 'Set up an automatic transfer to savings', 'No-spend day', 'Sell one thing you don\'t use', 'Review last month\'s spending']
	};
	let d = $state({ board: [], challenge: null }); // board: {id, emoji, text, done}; challenge: {title, days[], checks{}, start}
	let emoji = $state('🌟');
	let text = $state('');
	let busy = $state(false);
	let err = $state('');
	const EMOJIS = ['🌟', '🏡', '✈️', '💼', '❤️', '🎓', '🎨', '💪', '🌱', '🎸', '📚', '💰'];

	onMount(async () => { d = await load(user, 'dreams', d); });
	const persist = () => save(user, 'dreams', d);
	function addDream() {
		if (!text.trim()) return;
		d.board = [...d.board, { id: Date.now(), emoji, text: text.trim(), done: false }];
		text = ''; persist();
	}
	function startTemplate(name) {
		const t = TEMPLATES[name];
		start(name, Array.from({ length: 30 }, (_, i) => t[i % t.length] + (i >= t.length ? (i >= t.length * 2 ? ' — level 3' : ' — level 2') : '')));
	}
	function start(title, days) {
		if (d.challenge && !confirm('Replace your current challenge?')) return;
		d.challenge = { title, days, checks: {}, start: today() };
		persist();
	}
	async function aiPlan(dream) {
		busy = true; err = '';
		try { const r = await aiGenerate('dreams', { prompt: dream.text }); start(r.data.title, r.data.days.slice(0, 30)); }
		catch (e) { err = e.message; }
		busy = false;
	}
	const dayIdx = $derived(d.challenge ? Math.min(29, Math.floor((Date.parse(today()) - Date.parse(d.challenge.start)) / 86400000)) : 0);
	const doneCount = $derived(d.challenge ? Object.values(d.challenge.checks).filter(Boolean).length : 0);
	function toggle(i) { d.challenge.checks[i] = !d.challenge.checks[i]; persist(); if (d.challenge.checks[i]) navigator.vibrate?.(30); }
</script>

<div class="narrow">
	<h2>🌈 Vision board</h2>
	<div class="board">
		{#each d.board as b (b.id)}
			<div class="dream panel" class:done={b.done}>
				<span class="em">{b.emoji}</span><span class="txt">{b.text}</span>
				<div class="row">
					<button class="btn small ghost" onclick={() => { b.done = !b.done; persist(); }}>{b.done ? '↩️' : '✅'}</button>
					{#if aiEnabled && user}<button class="btn small" disabled={busy} onclick={() => aiPlan(b)}>✨ 30-day plan</button>{/if}
					<button class="btn small ghost" onclick={() => { d.board = d.board.filter((x) => x !== b); persist(); }}>🗑️</button>
				</div>
			</div>
		{/each}
		<form class="dream panel add" onsubmit={(e) => { e.preventDefault(); addDream(); }}>
			<div class="row">{#each EMOJIS as e}<button type="button" class="e" class:sel={emoji === e} onclick={() => (emoji = e)}>{e}</button>{/each}</div>
			<input bind:value={text} placeholder="A dream… (e.g. run a 5k, visit Japan)" maxlength="120" />
			<button class="btn primary">+ Add to board</button>
		</form>
	</div>
	{#if busy}<p class="pulse muted">✨ Claude is designing your 30 days…</p>{/if}
	{#if err}<div class="alert">{err}</div>{/if}

	<h2 class="mt2">📅 30-day challenge</h2>
	{#if d.challenge}
		<div class="panel">
			<div class="row between"><h3>{d.challenge.title}</h3><span class="chip">{doneCount}/30 ✅</span></div>
			<div class="prog"><div style="width:{(doneCount / 30) * 100}%"></div></div>
			<div class="today panel mt"><span class="small muted">Today · day {dayIdx + 1}</span><p class="big">{d.challenge.days[dayIdx]}</p>
				<button class="btn" class:primary={!d.challenge.checks[dayIdx]} onclick={() => toggle(dayIdx)}>{d.challenge.checks[dayIdx] ? '✅ Done!' : 'Mark done'}</button></div>
			<div class="cal mt">
				{#each d.challenge.days as task, i}<button class="day" class:ok={d.challenge.checks[i]} class:now={i === dayIdx} class:future={i > dayIdx} title={task} onclick={() => i <= dayIdx && toggle(i)}>{d.challenge.checks[i] ? '✓' : i + 1}</button>{/each}
			</div>
			<button class="btn small ghost mt" onclick={() => { if (confirm('Abandon this challenge?')) { d.challenge = null; persist(); } }}>Abandon</button>
		</div>
	{:else}
		<p class="muted">Pick a ready-made challenge{aiEnabled && user ? ', or tap ✨ on a dream for a custom plan' : ''}:</p>
		<div class="row">{#each Object.keys(TEMPLATES) as t}<button class="btn" onclick={() => startTemplate(t)}>{t}</button>{/each}</div>
	{/if}
</div>

<style>
	.board { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 0.7rem; }
	.dream { display: flex; flex-direction: column; gap: 0.5rem; background: linear-gradient(135deg, #a855f722, #ec489922); }
	.dream.done { opacity: 0.6; }
	.dream.done .txt { text-decoration: line-through; }
	.dream .em { font-size: 2.2rem; }
	.add { background: var(--panel); border-style: dashed; }
	.e { background: none; border: 1px solid transparent; border-radius: 6px; font-size: 1.1rem; cursor: pointer; padding: 0.1rem; }
	.e.sel { border-color: var(--accent); }
	.prog { height: 0.6rem; background: #1e293b; border-radius: 999px; overflow: hidden; }
	.prog div { height: 100%; background: var(--grad); transition: width 0.4s; }
	.cal { display: grid; grid-template-columns: repeat(10, 1fr); gap: 4px; }
	.day { aspect-ratio: 1; border-radius: 6px; border: 1px solid var(--border); background: var(--panel-2); color: var(--text); font-size: 0.8rem; cursor: pointer; }
	.day.ok { background: #16a34a; }
	.day.now { outline: 2px solid var(--accent); }
	.day.future { opacity: 0.4; cursor: default; }
</style>
