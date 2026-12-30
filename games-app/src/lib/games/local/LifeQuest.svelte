<script>
	import { onMount } from 'svelte';
	import { aiGenerate } from '#lib/client/api.js';
	import { load, save, today } from './_store.js';
	let { user, aiEnabled } = $props();

	const SKILLS = { strength: '💪', mind: '🧠', heart: '❤️', craft: '🛠️', spirit: '✨', wealth: '💰' };
	const TYPES = { daily: { emoji: '🔁', xp: 15 }, side: { emoji: '🗺️', xp: 50 }, epic: { emoji: '🐉', xp: 250 } };
	const AVATARS = ['🧙', '🧝', '🦸', '🥷', '🧚', '🤴', '👸', '🧛', '🦊', '🐉'];
	const TITLES = ['Novice', 'Apprentice', 'Adventurer', 'Hero', 'Champion', 'Legend', 'Mythic'];
	const STARTERS = [
		{ name: 'Drink a glass of water first thing', type: 'daily', skill: 'strength' },
		{ name: '10-minute walk', type: 'daily', skill: 'strength' },
		{ name: 'Read 10 pages', type: 'daily', skill: 'mind' },
		{ name: 'Message someone you care about', type: 'daily', skill: 'heart' },
		{ name: 'Tidy one drawer', type: 'side', skill: 'craft' }
	];
	let d = $state(null); // { name, avatar, xp, skills, quests[], log[] }
	let form = $state({ name: '', avatar: '🧙' });
	let q = $state({ name: '', type: 'daily', skill: 'mind', detail: '' });
	let goal = $state('');
	let busy = $state(false);
	let err = $state('');
	let toast = $state('');
	let filter = $state('all');

	onMount(async () => { d = await load(user, 'lifequest', null); });
	const persist = () => save(user, 'lifequest', d);
	function create() {
		d = { name: form.name.trim() || 'Hero', avatar: form.avatar, xp: 0, skills: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 0])), quests: STARTERS.map((s, i) => ({ id: Date.now() + i, ...s, xp: TYPES[s.type].xp, detail: '', doneOn: null, done: false, streak: 0 })), log: [] };
		persist();
	}
	const levelOf = (xp) => Math.floor(Math.sqrt(xp / 40)) + 1;
	const xpFor = (lvl) => (lvl - 1) ** 2 * 40;
	const level = $derived(d ? levelOf(d.xp) : 1);
	const pct = $derived(d ? ((d.xp - xpFor(level)) / (xpFor(level + 1) - xpFor(level))) * 100 : 0);
	const isDone = (qq) => (qq.type === 'daily' ? qq.doneOn === today() : qq.done);
	function complete(qq) {
		if (isDone(qq)) return;
		const before = level;
		const y = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
		if (qq.type === 'daily') { qq.streak = qq.doneOn === y ? qq.streak + 1 : 1; qq.doneOn = today(); }
		else qq.done = true;
		const bonus = qq.type === 'daily' ? Math.min(10, qq.streak) : 0;
		d.xp += qq.xp + bonus;
		d.skills[qq.skill] += qq.xp + bonus;
		d.log = [{ at: today(), text: `${TYPES[qq.type].emoji} ${qq.name} (+${qq.xp + bonus} XP)` }, ...d.log].slice(0, 50);
		persist();
		navigator.vibrate?.(40);
		show(levelOf(d.xp) > before ? `🎉 LEVEL UP! You are now level ${levelOf(d.xp)}!` : `+${qq.xp + bonus} XP${bonus ? ` (🔥 ${qq.streak}-day streak bonus)` : ''}`);
	}
	function show(t) { toast = t; setTimeout(() => (toast = ''), 2500); }
	function add() {
		if (!q.name.trim()) return;
		d.quests = [...d.quests, { id: Date.now(), ...q, name: q.name.trim(), xp: TYPES[q.type].xp, doneOn: null, done: false, streak: 0 }];
		q = { name: '', type: 'daily', skill: q.skill, detail: '' };
		persist();
	}
	async function aiQuests() {
		busy = true; err = '';
		try {
			const r = await aiGenerate('lifequest', { prompt: goal });
			d.quests = [...d.quests, ...r.data.quests.map((x, i) => ({ id: Date.now() + i, name: x.name, detail: x.detail, type: x.type, skill: x.skill, xp: Math.max(5, Math.min(500, x.xp)), doneOn: null, done: false, streak: 0, line: r.data.title }))];
			d.log = [{ at: today(), text: `📜 New quest line: ${r.data.title} — ${r.data.story}` }, ...d.log];
			goal = ''; persist(); show('📜 New quest line added!');
		} catch (e) { err = e.message; }
		busy = false;
	}
	const shown = $derived(d ? d.quests.filter((x) => filter === 'all' || x.type === filter).sort((a, b) => isDone(a) - isDone(b)) : []);
</script>

<div class="narrow">
	{#if !d}
		<div class="panel pad-lg stack center">
			<h2>🗡️ Create your character</h2>
			<div class="row" style="justify-content:center">{#each AVATARS as a}<button class="av" class:sel={form.avatar === a} onclick={() => (form.avatar = a)}>{a}</button>{/each}</div>
			<input bind:value={form.name} placeholder="Hero name" maxlength="24" />
			<button class="btn primary large" onclick={create}>Begin your quest</button>
		</div>
	{:else}
		<div class="panel char">
			<span class="big-av">{d.avatar}</span>
			<div class="grow">
				<h2>{d.name} <span class="small muted">the {TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 3))]}</span></h2>
				<div class="small">Level {level} · {d.xp} XP</div>
				<div class="xpbar"><div style="width:{pct}%"></div></div>
				<div class="row mt-s">{#each Object.entries(SKILLS) as [k, e]}<span class="chip small" title={k}>{e} {levelOf(d.skills[k])}</span>{/each}</div>
			</div>
		</div>
		{#if toast}<div class="toast pop">{toast}</div>{/if}

		<div class="row mt">{#each ['all', 'daily', 'side', 'epic'] as f}<button class="chip" class:active={filter === f} onclick={() => (filter = f)}>{f === 'all' ? '📋 All' : `${TYPES[f].emoji} ${f}`}</button>{/each}</div>
		<div class="stack mt">
			{#each shown as qq (qq.id)}
				<div class="quest panel" class:done={isDone(qq)}>
					<button class="check" onclick={() => complete(qq)} disabled={isDone(qq)}>{isDone(qq) ? '✅' : '⬜'}</button>
					<div class="grow">
						<b>{qq.name}</b>{#if qq.line}<span class="tiny dim"> · {qq.line}</span>{/if}
						{#if qq.detail}<div class="small muted">{qq.detail}</div>{/if}
						<div class="tiny dim">{TYPES[qq.type].emoji} {qq.type} · {SKILLS[qq.skill]} {qq.skill} · {qq.xp} XP{qq.type === 'daily' && qq.streak ? ` · 🔥 ${qq.streak}` : ''}</div>
					</div>
					<button class="btn small ghost" onclick={() => { d.quests = d.quests.filter((x) => x !== qq); persist(); }}>✕</button>
				</div>
			{/each}
		</div>
		<form class="panel stack mt" onsubmit={(e) => { e.preventDefault(); add(); }}>
			<h3>➕ New quest</h3>
			<input bind:value={q.name} placeholder="e.g. Cook dinner from scratch" maxlength="80" />
			<div class="row">
				<select bind:value={q.type} style="width:auto">{#each Object.keys(TYPES) as t}<option value={t}>{TYPES[t].emoji} {t} ({TYPES[t].xp} XP)</option>{/each}</select>
				<select bind:value={q.skill} style="width:auto">{#each Object.entries(SKILLS) as [k, e]}<option value={k}>{e} {k}</option>{/each}</select>
				<button class="btn primary">Add</button>
			</div>
		</form>
		{#if aiEnabled && user}
			<div class="panel stack mt">
				<h3>✨ Turn a big goal into a quest line</h3>
				<input bind:value={goal} placeholder="e.g. Learn Spanish well enough to travel" maxlength="300" />
				<button class="btn" disabled={busy || !goal.trim()} onclick={aiQuests}>{busy ? 'Designing quests…' : 'Ask Claude'}</button>
				{#if err}<div class="alert">{err}</div>{/if}
			</div>
		{/if}
		{#if d.log.length}
			<details class="panel mt"><summary>📜 Adventure log</summary>{#each d.log as l}<p class="small"><span class="dim">{l.at}</span> {l.text}</p>{/each}</details>
		{/if}
	{/if}
</div>

<style>
	.av { font-size: 2rem; background: var(--panel-2); border: 2px solid transparent; border-radius: 12px; padding: 0.3rem; cursor: pointer; }
	.av.sel { border-color: var(--accent); }
	.char { display: flex; gap: 1rem; align-items: center; }
	.big-av { font-size: 4rem; }
	.grow { flex: 1; min-width: 0; }
	.char h2 { margin: 0; }
	.xpbar { height: 0.7rem; background: #1e293b; border-radius: 999px; overflow: hidden; margin-top: 0.3rem; }
	.xpbar div { height: 100%; background: var(--grad); transition: width 0.5s; }
	.mt-s { margin-top: 0.4rem; }
	.quest { display: flex; gap: 0.7rem; align-items: center; padding: 0.6rem 0.8rem; }
	.quest.done { opacity: 0.55; }
	.check { font-size: 1.5rem; background: none; border: none; cursor: pointer; }
	.toast { position: fixed; bottom: 1.5rem; left: 50%; transform: translateX(-50%); background: var(--grad); padding: 0.7rem 1.2rem; border-radius: 999px; font-weight: 700; z-index: 40; box-shadow: 0 8px 20px #0008; }
</style>
