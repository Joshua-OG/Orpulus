<script>
	import { onMount } from 'svelte';
	import { aiChat } from '#lib/client/api.js';
	import { load, save, today } from './_store.js';
	let { user, aiEnabled } = $props();

	const CHAPTERS = [
		{ name: 'The Ordinary World', emoji: '🏡', prompts: ['Describe an ordinary day in your life right now. What feels comfortable? What feels stuck?', 'What are three things you take for granted that you would miss if they vanished?', 'Who are the people who make up your world today?'] },
		{ name: 'The Call to Adventure', emoji: '📯', prompts: ['What is something you keep thinking about doing but haven\'t started?', 'If you knew you couldn\'t fail, what would you try this year?', 'What change is life nudging you toward?'] },
		{ name: 'Refusing the Call', emoji: '🚪', prompts: ['What fear has held you back most often? Where did it come from?', 'Write about a time you said "not yet". Was it wisdom or fear?', 'What is the story you tell yourself about why you can\'t?'] },
		{ name: 'Meeting the Mentor', emoji: '🧙', prompts: ['Who taught you something that changed you? What did they see in you?', 'What advice would your 80-year-old self give you today?', 'Which book, song or person feels like a guide right now?'] },
		{ name: 'Crossing the Threshold', emoji: '🌉', prompts: ['Describe a moment you stepped into the unknown. How did it feel afterward?', 'What is one small brave step you can take this week?', 'What would you need to let go of to move forward?'] },
		{ name: 'Tests, Allies & Enemies', emoji: '⚔️', prompts: ['What is currently testing you? What is it teaching you?', 'Who is in your corner? Write them a thank-you you may never send.', 'What habit works against you like a quiet enemy?'] },
		{ name: 'The Ordeal', emoji: '🌋', prompts: ['Write about the hardest thing you\'ve been through and what you found inside yourself.', 'When have you surprised yourself with your own strength?', 'What are you avoiding feeling right now?'] },
		{ name: 'The Reward', emoji: '💎', prompts: ['What are you proud of that nobody gave you credit for?', 'List ten things that went right this month — big or tiny.', 'What do you know now that you didn\'t a year ago?'] },
		{ name: 'The Road Back', emoji: '🛤️', prompts: ['How do you want to show up for the people you love?', 'What would you like to bring back from your adventures into everyday life?', 'What promise do you want to make to yourself?'] },
		{ name: 'Return with the Elixir', emoji: '🌅', prompts: ['Write a letter to someone who is where you were a year ago.', 'What is your personal motto, in one sentence?', 'Describe the person you are becoming.'] }
	];
	let data = $state({ entries: [], streak: 0, last: null }); // entries: {date, ch, p, text, reply}
	let ch = $state(0);
	let pi = $state(0);
	let text = $state('');
	let reply = $state('');
	let busy = $state(false);
	let view = $state('write');
	let mood = $state('');
	const MOODS = ['😄', '🙂', '😐', '😔', '😤', '😴', '🥰'];

	onMount(async () => {
		data = await load(user, 'journal', data);
		const done = new Set(data.entries.map((e) => `${e.ch}:${e.p}`));
		// next unanswered prompt
		outer: for (let c = 0; c < CHAPTERS.length; c++) for (let p = 0; p < CHAPTERS[c].prompts.length; p++) if (!done.has(`${c}:${p}`)) { ch = c; pi = p; break outer; }
	});
	const xp = $derived(data.entries.length);
	const level = $derived(Math.floor(xp / 3) + 1);
	function saveEntry() {
		if (!text.trim()) return;
		const d = today();
		const y = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
		if (data.last !== d) data.streak = data.last === y ? data.streak + 1 : 1;
		data.last = d;
		data.entries = [{ date: d, ch, p: pi, text: text.trim(), mood, reply }, ...data.entries];
		save(user, 'journal', data);
		text = ''; reply = ''; mood = '';
		if (pi < CHAPTERS[ch].prompts.length - 1) pi++;
		else if (ch < CHAPTERS.length - 1) { ch++; pi = 0; }
	}
	async function reflect() {
		busy = true; reply = '';
		try {
			reply = await aiChat({ mode: 'journal', context: `Chapter: ${CHAPTERS[ch].name}. Prompt: ${CHAPTERS[ch].prompts[pi]}`, messages: [{ role: 'user', content: text }], onText: (_, f) => (reply = f) });
		} catch (e) { reply = '⚠️ ' + e.message; }
		busy = false;
	}
	function exportAll() {
		const md = data.entries.map((e) => `## ${e.date} — ${CHAPTERS[e.ch].name} ${e.mood || ''}\n_${CHAPTERS[e.ch].prompts[e.p]}_\n\n${e.text}\n${e.reply ? `\n> ${e.reply.replace(/\n/g, '\n> ')}\n` : ''}`).join('\n');
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([`# Journal Odyssey\n\n${md}`], { type: 'text/markdown' }));
		a.download = 'journal-odyssey.md';
		a.click();
	}
</script>

<div class="narrow">
	<div class="row between">
		<div class="row"><span class="chip">📓 Level {level}</span><span class="chip">🔥 {data.streak}-day streak</span><span class="chip">✍️ {xp} entries</span></div>
		<div class="row"><button class="chip" class:active={view === 'write'} onclick={() => (view = 'write')}>Write</button><button class="chip" class:active={view === 'map'} onclick={() => (view = 'map')}>Journey map</button><button class="chip" class:active={view === 'past'} onclick={() => (view = 'past')}>Past entries</button></div>
	</div>
	{#if !user}<p class="small dim mt">Guest mode: entries are stored only in this browser.</p>{/if}

	{#if view === 'write'}
		<div class="panel pad-lg mt stack">
			<div class="small muted">{CHAPTERS[ch].emoji} Chapter {ch + 1}: {CHAPTERS[ch].name} · prompt {pi + 1}/{CHAPTERS[ch].prompts.length}</div>
			<h2 class="prompt">{CHAPTERS[ch].prompts[pi]}</h2>
			<div class="row">{#each MOODS as m}<button class="chip" class:active={mood === m} onclick={() => (mood = mood === m ? '' : m)}>{m}</button>{/each}</div>
			<textarea rows="10" bind:value={text} placeholder="Write freely. Nobody else can see this."></textarea>
			<div class="row between"><span class="tiny dim">{text.trim().split(/\s+/).filter(Boolean).length} words</span>
				<div class="row">
					<button class="btn small ghost" onclick={() => { pi = (pi + 1) % CHAPTERS[ch].prompts.length; }}>🔀 Different prompt</button>
					{#if aiEnabled && user}<button class="btn" disabled={busy || text.trim().length < 20} onclick={reflect}>{busy ? '…' : '🪞 Gentle reflection'}</button>{/if}
					<button class="btn primary" disabled={!text.trim()} onclick={saveEntry}>💾 Save entry</button>
				</div>
			</div>
			{#if reply}<blockquote class="reply">{reply}</blockquote>{/if}
		</div>
	{:else if view === 'map'}
		<div class="map mt">
			{#each CHAPTERS as c, i}
				{@const n = data.entries.filter((e) => e.ch === i).length}
				<button class="stop panel" class:done={n >= c.prompts.length} class:cur={i === ch} onclick={() => { ch = i; pi = 0; view = 'write'; }}>
					<span class="em">{c.emoji}</span><span><b>{i + 1}. {c.name}</b><br /><span class="tiny muted">{n}/{c.prompts.length} prompts</span></span>
				</button>
			{/each}
		</div>
	{:else}
		<div class="stack mt">
			{#if data.entries.length}<button class="btn small" onclick={exportAll}>⬇️ Export as Markdown</button>{/if}
			{#each data.entries as e, i}
				<details class="panel">
					<summary><b>{e.date}</b> {e.mood} — {CHAPTERS[e.ch].emoji} {CHAPTERS[e.ch].prompts[e.p]}</summary>
					<p class="pre">{e.text}</p>
					{#if e.reply}<blockquote class="reply">{e.reply}</blockquote>{/if}
					<button class="btn small ghost" onclick={() => { if (confirm('Delete this entry?')) { data.entries.splice(i, 1); save(user, 'journal', data); } }}>🗑️ Delete</button>
				</details>
			{:else}<p class="muted">No entries yet. Your journey starts with one sentence.</p>{/each}
		</div>
	{/if}
</div>

<style>
	.prompt { font-family: Georgia, serif; font-weight: 500; line-height: 1.4; }
	textarea { font-family: Georgia, serif; font-size: 1.05rem; line-height: 1.6; }
	.reply { margin: 0; border-left: 3px solid var(--accent); padding: 0.6rem 1rem; background: #a855f714; border-radius: 0 10px 10px 0; white-space: pre-wrap; }
	.map { display: grid; gap: 0.6rem; }
	.stop { display: flex; gap: 0.8rem; align-items: center; text-align: left; color: var(--text); cursor: pointer; opacity: 0.75; }
	.stop.done { opacity: 1; border-color: #16a34a; }
	.stop.cur { border-color: var(--accent); opacity: 1; }
	.em { font-size: 2rem; }
	summary { cursor: pointer; }
</style>
