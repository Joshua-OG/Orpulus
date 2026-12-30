<script>
	import { BASE } from '#lib/base.js';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import ContentMeta from '#lib/components/ContentMeta.svelte';
	import { loadItem } from '../load.js';

	let { data } = $props();
	let id = $state(null);
	let title = $state('');
	let rating = $state('family');
	let shared = $state(true);
	const blank = () => ({ q: '', choices: ['', '', '', ''], answer: 0 });
	let questions = $state([blank()]);

	onMount(async () => {
		const draft = sessionStorage.getItem('gjl:aidraft:quiz');
		const it = await loadItem(page.url);
		const src = it ? it.data.questions : draft ? JSON.parse(draft).questions : null;
		if (it) {
			({ id, title, rating } = it);
			shared = !!it.shared;
		} else if (draft) {
			const d = JSON.parse(draft);
			title = d.title;
			rating = d.rating || 'family';
			sessionStorage.removeItem('gjl:aidraft:quiz');
		}
		if (src) questions = src.map((q) => ({ q: q.q, choices: [...q.choices, '', '', '', ''].slice(0, 4), answer: q.answer }));
	});
	const getData = () => ({ questions: questions.filter((q) => q.q.trim()).map((q) => ({ q: q.q, choices: q.choices.filter((c) => c.trim()), answer: q.answer })) });
</script>

<svelte:head><title>Quiz Builder · orpulus.com/games</title></svelte:head>

<div class="container">
	<h1>❓ Quiz Builder</h1>
	<p class="muted">Make a quiz about anything — your family, your friend group, your favorite show. Play it in <a href="{BASE}/play/quiz-night">Quiz Night</a> (pick it under "Use a saved quiz").</p>
	<ContentMeta kind="quiz" bind:id bind:title bind:rating bind:shared {getData} user={data.user} />
	{#each questions as q, i}
		<div class="panel mt stack">
			<div class="row between"><b>Question {i + 1}</b><button class="btn small ghost" onclick={() => (questions = questions.filter((_, j) => j !== i))}>✕</button></div>
			<input bind:value={q.q} placeholder="What's the question?" />
			<div class="grid two">
				{#each q.choices as _, c}
					<label class="inline"><input type="radio" name="a{i}" checked={q.answer === c} onchange={() => (q.answer = c)} /> <input bind:value={q.choices[c]} placeholder="Choice {c + 1}{c === q.answer ? ' (correct)' : ''}" /></label>
				{/each}
			</div>
		</div>
	{/each}
	<button class="btn mt" onclick={() => (questions = [...questions, blank()])}>+ Add question</button>
</div>
