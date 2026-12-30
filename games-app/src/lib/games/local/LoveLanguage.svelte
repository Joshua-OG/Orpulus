<script>
	import { onMount } from 'svelte';
	import { load, save } from './_store.js';
	let { user } = $props();

	const L = {
		words: { emoji: '💬', name: 'Words of Affirmation', blurb: 'Compliments, encouragement and hearing "I love you" mean the world.' },
		time: { emoji: '⏳', name: 'Quality Time', blurb: 'Undivided attention and shared moments fill your cup.' },
		gifts: { emoji: '🎁', name: 'Thoughtful Gifts', blurb: 'Small tokens that say "I was thinking of you".' },
		acts: { emoji: '🧺', name: 'Acts of Service', blurb: 'Help with the load — actions speak louder than words.' },
		touch: { emoji: '🤗', name: 'Physical Touch', blurb: 'Hugs, hand-holding and closeness make you feel safe.' }
	};
	const Q = [
		['words', 'A note saying how much they appreciate you', 'time', 'A whole evening together, phones away'],
		['acts', 'They do a chore you were dreading', 'gifts', 'They bring home your favourite snack'],
		['touch', 'A long hug after a hard day', 'words', 'Hearing "I\'m proud of you"'],
		['time', 'A walk where you just talk', 'acts', 'They handle an errand for you'],
		['gifts', 'A surprise souvenir from their trip', 'touch', 'Cuddling on the couch'],
		['words', 'A sweet text in the middle of the day', 'acts', 'Breakfast made for you'],
		['time', 'Trying a new hobby together', 'gifts', 'A book they picked just for you'],
		['touch', 'Holding hands in public', 'time', 'A spontaneous day trip'],
		['acts', 'They fix something that\'s been broken for ages', 'words', 'A heartfelt toast about you'],
		['gifts', 'Flowers for no reason', 'words', 'A list of things they love about you'],
		['touch', 'A shoulder rub', 'acts', 'They plan the whole weekend'],
		['time', 'Cooking dinner together', 'touch', 'Falling asleep close'],
		['words', 'Being praised in front of friends', 'gifts', 'A playlist made for you'],
		['acts', 'They take over when you\'re sick', 'time', 'A weekly date night ritual'],
		['gifts', 'A framed photo of a special memory', 'touch', 'A kiss on the forehead']
	];
	const CHALLENGES = {
		words: ['Leave a sticky note with a compliment', 'Text three things you love about them', 'Tell them what you admire about how they handle stress', 'Praise them in front of someone', 'Write a short love letter', 'Say thank you for something they always do', 'Tell them a memory that makes you smile'],
		time: ['20 minutes of talk, no phones', 'Cook a meal together', 'Take a walk after dinner', 'Play a board game', 'Plan a mini date at home', 'Watch the sunset together', 'Ask them about their dreams and just listen'],
		gifts: ['Bring home their favourite treat', 'Make a small handmade gift', 'Send a song that reminds you of them', 'Pick a flower on your walk', 'Order their favourite coffee', 'Print a photo of you two', 'Hide a tiny surprise in their bag'],
		acts: ['Do a chore they usually do', 'Make them breakfast', 'Run an errand for them', 'Fill up their car / charge their devices', 'Plan the next date fully', 'Tidy a shared space', 'Ask "What can I take off your plate this week?"'],
		touch: ['A 20-second hug', 'Hold hands on a walk', 'A gentle shoulder rub', 'Sit close while watching something', 'A goodbye kiss every time', 'Slow dance in the kitchen', 'Fall asleep holding hands']
	};
	let i = $state(0);
	let tally = $state({ words: 0, time: 0, gifts: 0, acts: 0, touch: 0 });
	let result = $state(null);
	let prev = $state(null);
	let planFor = $state(null);
	let checks = $state({});
	let taking = $state(false);

	onMount(async () => { prev = await load(user, 'lovelang', null); if (prev?.checks) checks = prev.checks; });
	function choose(k) {
		tally[k]++;
		if (++i >= Q.length) {
			result = Object.entries(tally).sort((a, b) => b[1] - a[1]);
			taking = false;
			prev = { result, at: new Date().toLocaleDateString(), checks };
			save(user, 'lovelang', prev);
		}
	}
	function restart() { taking = true; i = 0; tally = { words: 0, time: 0, gifts: 0, acts: 0, touch: 0 }; result = null; }
	function check(k) { checks = { ...checks, [k]: !checks[k] }; save(user, 'lovelang', { ...prev, checks }); }
	const r = $derived(result ?? prev?.result);
</script>

<div class="narrow">
	{#if !result && (!prev || taking)}
		<div class="panel pad-lg center">
			<div class="small muted">Question {i + 1} of {Q.length} — which would mean more to you?</div>
			<div class="prog"><div style="width:{(i / Q.length) * 100}%"></div></div>
			{#key i}
				<div class="pair pop">
					<button class="choice-btn big" onclick={() => choose(Q[i][0])}>{Q[i][1]}</button>
					<span class="or">or</span>
					<button class="choice-btn big" onclick={() => choose(Q[i][2])}>{Q[i][3]}</button>
				</div>
			{/key}
		</div>
	{:else if r}
		<div class="panel pad-lg">
			<h2>💌 Your love-language mix</h2>
			{#each r as [k, n], idx}
				<div class="lrow" class:top={idx === 0}><span class="em">{L[k].emoji}</span><div class="grow"><b>{L[k].name}</b> <span class="small muted">{n}/{Q.length}</span><div class="bar"><div style="width:{(n / 9) * 100}%"></div></div>{#if idx === 0}<div class="small">{L[k].blurb}</div>{/if}</div></div>
			{/each}
			<p class="small dim">{prev?.at ? `Taken ${prev.at}. ` : ''}Share this with your partner — and ask them to take it too!</p>
			<button class="btn ghost small" onclick={restart}>Retake quiz</button>
		</div>
		<div class="panel mt">
			<h3>📅 7-day challenge</h3>
			<p class="small muted">Pick whose love language to speak this week:</p>
			<div class="row">{#each Object.entries(L) as [k, l]}<button class="chip" class:active={(planFor ?? r[0][0]) === k} onclick={() => (planFor = k)}>{l.emoji} {l.name}</button>{/each}</div>
			<div class="stack mt">
				{#each CHALLENGES[planFor ?? r[0][0]] as c, d}
					{@const k = `${planFor ?? r[0][0]}:${d}`}
					<button class="day" class:ok={checks[k]} onclick={() => check(k)}><span>{checks[k] ? '✅' : `Day ${d + 1}`}</span> {c}</button>
				{/each}
			</div>
		</div>
	{/if}
</div>

<style>
	.prog { height: 0.4rem; background: #1e293b; border-radius: 999px; overflow: hidden; margin: 0.6rem 0 1.2rem; }
	.prog div { height: 100%; background: var(--grad); transition: width 0.3s; }
	.pair { display: grid; gap: 0.6rem; }
	.or { color: var(--muted); font-style: italic; }
	.lrow { display: flex; gap: 0.8rem; align-items: center; margin: 0.6rem 0; opacity: 0.8; }
	.lrow.top { opacity: 1; }
	.em { font-size: 2rem; }
	.grow { flex: 1; }
	.bar { height: 0.5rem; background: #1e293b; border-radius: 999px; overflow: hidden; margin-top: 0.2rem; }
	.bar div { height: 100%; background: #ec4899; }
	.day { display: flex; gap: 0.8rem; text-align: left; padding: 0.6rem 0.8rem; border-radius: 10px; border: 1px solid var(--border); background: var(--panel-2); color: var(--text); cursor: pointer; }
	.day span { min-width: 3.5rem; color: var(--muted); }
	.day.ok { border-color: #16a34a; }
</style>
