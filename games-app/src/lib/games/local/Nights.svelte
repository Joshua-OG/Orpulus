<script>
	import { onMount } from 'svelte';
	import { load, save, today } from './_store.js';
	let { user } = $props();

	const WEEKS = {
		romance: { name: '🌹 Romance', nights: [
			'Recreate your first date as closely as you can — same food, same music, same questions.',
			'Candlelit dinner at home. Each of you cooks one course in secret.',
			'Write each other a love letter, then read them aloud by candlelight.',
			'Slow dance to five songs that matter to you. Tell the story behind each one.',
			'Stargazing (or a starry playlist in the dark). Share three dreams for your future together.',
			'An unhurried massage night: 20 minutes each, scented oil, no phones.',
			'Plan your dream trip together in detail, then pick one small part to actually do this month.'
		] },
		playful: { name: '🎲 Playful', nights: [
			'Blindfolded taste test: feed each other five mystery bites and guess.',
			'Build a blanket fort and watch the movie you watched when you first met.',
			'Truth or dare night — use the Couples Truth or Dare deck on this server.',
			'Swap: each of you plans the other\'s perfect evening, top to bottom.',
			'Photo shoot: dress up, take silly and sweet portraits of each other.',
			'Compliment duel: take turns giving compliments. First to blush loses.',
			'Plan a surprise date for your partner — they don\'t know anything until you leave.'
		] },
		closer: { name: '🔥 Closer', nights: [
			'Talk about what makes you feel desired. Listen without fixing anything.',
			'Use the Slow Burn guided session on this server, then decide where the night goes.',
			'Each share one fantasy-level date (anything goes, PG-13 out loud). Pick one to plan for real.',
			'Shower or bath together with candles and music.',
			'Play the Desire Match game on this server — only mutual yeses get revealed.',
			'Recreate a favourite memory of a night together. Details matter.',
			'Your night, your rules. Start with a long kiss and see where it takes you. 💜'
		] }
	};
	let d = $state(null); // { week, start, done: [] }
	let open = $state(null);
	onMount(async () => { d = await load(user, 'nights', null); });
	const dayIndex = $derived(d ? Math.floor((Date.parse(today()) - Date.parse(d.start)) / 86400000) : 0);
	function begin(w) { d = { week: w, start: today(), done: [] }; save(user, 'nights', d); }
	function markDone(n) { if (!d.done.includes(n)) d.done = [...d.done, n]; save(user, 'nights', d); open = null; }
</script>

<div class="narrow">
	{#if !d}
		<div class="panel pad-lg center stack">
			<div class="huge">🌹</div>
			<h2>Seven Nights</h2>
			<p class="muted">Seven sealed envelopes. One opens each night. Choose your week:</p>
			{#each Object.entries(WEEKS) as [k, w]}<button class="btn large" onclick={() => begin(k)}>{w.name}</button>{/each}
		</div>
	{:else}
		<div class="row between"><h2>{WEEKS[d.week].name} week</h2><span class="chip">{d.done.length}/7 done</span></div>
		<div class="env-grid mt">
			{#each WEEKS[d.week].nights as task, n}
				{@const unlocked = n <= dayIndex}
				<button class="env" class:locked={!unlocked} class:done={d.done.includes(n)} disabled={!unlocked} onclick={() => (open = n)}>
					<span class="seal">{d.done.includes(n) ? '💖' : unlocked ? '💌' : '🔒'}</span>
					<b>Night {n + 1}</b>
					<span class="tiny">{d.done.includes(n) ? 'Done' : unlocked ? 'Open me' : `Unlocks in ${n - dayIndex} day${n - dayIndex > 1 ? 's' : ''}`}</span>
				</button>
			{/each}
		</div>
		{#if open !== null}
			<div class="panel pad-lg mt letter pop">
				<div class="small muted">Night {open + 1}</div>
				<p class="big">{WEEKS[d.week].nights[open]}</p>
				<div class="row"><button class="btn primary" onclick={() => markDone(open)}>💖 We did it</button><button class="btn ghost" onclick={() => (open = null)}>Close</button></div>
			</div>
		{/if}
		{#if d.done.length === 7}<div class="panel center mt pop"><h3>🎉 Seven nights complete!</h3></div>{/if}
		<button class="btn small ghost mt" onclick={() => { if (confirm('Start a new week?')) { d = null; save(user, 'nights', null); } }}>Start a new week</button>
	{/if}
</div>

<style>
	.env-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 0.7rem; }
	.env { display: flex; flex-direction: column; align-items: center; gap: 0.3rem; padding: 1rem 0.5rem; border-radius: 14px; border: 2px solid #be185d; background: linear-gradient(160deg, #fdf2f8, #fbcfe8); color: #831843; cursor: pointer; }
	.env.locked { filter: grayscale(0.9); opacity: 0.5; cursor: default; }
	.env.done { border-color: #16a34a; }
	.seal { font-size: 2.2rem; }
	.letter { background: #fdf2f8; color: #500724; font-family: Georgia, serif; }
</style>
