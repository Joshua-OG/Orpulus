<script>
	import { BASE } from '#lib/base.js';
	import { goto } from '$app/navigation';
	import { aiGenerate } from '#lib/client/api.js';

	let { data } = $props();
	let kind = $state('deck');
	let prompt = $state('');
	let count = $state(20);
	let rating = $state('family');
	let heat = $state('medium');
	let busy = $state(false);
	let err = $state('');
	let draft = $state(null);

	const IDEAS = {
		deck: ['Icebreaker questions for a work team offsite', 'Never-have-I-ever about travel mishaps', 'Deep questions for best friends of 10+ years', 'Truth or dare for a 12-year-old\'s sleepover'],
		quiz: ['90s cartoons', 'The solar system for 8-year-olds', 'Famous paintings', 'Football World Cup history']
	};

	async function go(e) {
		e.preventDefault();
		busy = true;
		err = '';
		draft = null;
		try {
			const res = await aiGenerate(kind, { prompt, count, rating, heat });
			draft = { ...res.data, rating: res.rating };
		} catch (e) {
			err = e.code === 'AI_UNAVAILABLE' ? 'AI is offline on this server. The admin needs to set ANTHROPIC_API_KEY.' : e.message;
		} finally {
			busy = false;
		}
	}
	function edit() {
		sessionStorage.setItem(`gjl:aidraft:${kind}`, JSON.stringify(draft));
		goto(`${BASE}/create/${kind}`);
	}
</script>

<svelte:head><title>AI Pack Generator · orpulus.com/games</title></svelte:head>

<div class="container narrow" style="max-width:820px">
	<h1>🤖 AI Pack Generator</h1>
	<p class="muted">Describe a theme and Claude drafts a deck or quiz. You review and edit everything before saving.</p>
	{#if !data.aiEnabled}<div class="alert warn mb">AI is offline on this server — the admin needs to set <span class="kbd">ANTHROPIC_API_KEY</span>.</div>{/if}
	<form class="panel stack" onsubmit={go}>
		<div class="row">
			<button type="button" class="chip" class:active={kind === 'deck'} onclick={() => (kind = 'deck')}>🃏 Card deck</button>
			<button type="button" class="chip" class:active={kind === 'quiz'} onclick={() => (kind = 'quiz')}>❓ Trivia quiz</button>
		</div>
		<textarea bind:value={prompt} rows="3" placeholder="e.g. {IDEAS[kind][0]}" required></textarea>
		<div class="row small">{#each IDEAS[kind] as idea}<button type="button" class="chip" onclick={() => (prompt = idea)}>{idea}</button>{/each}</div>
		<div class="grid two">
			<div><label for="n">How many</label><input id="n" type="number" min="4" max="40" bind:value={count} /></div>
			<div>
				<label for="r">Rating</label>
				<select id="r" bind:value={rating}>
					<option value="family">🟢 Family</option><option value="teen">🟡 Party 13+</option>
					{#if data.user?.adultOk}<option value="adult">🔴 Adults 18+</option>{/if}
					{#if data.user?.pinUnlocked}<option value="intimate">🔥 Intimate</option>{/if}
				</select>
			</div>
			{#if kind === 'deck'}
				<div><label for="h">Heat</label><select id="h" bind:value={heat}><option value="mild">Mild</option><option value="medium">Medium</option><option value="hot">Hot</option></select></div>
			{/if}
		</div>
		<button class="btn primary large" disabled={busy || !prompt.trim()}>{busy ? '✨ Claude is writing…' : '✨ Generate'}</button>
		{#if err}<div class="alert">{err}</div>{/if}
	</form>

	{#if draft}
		<div class="panel mt stack pop">
			<div class="row between"><h2 style="margin:0">{draft.title}</h2><button class="btn primary" onclick={edit}>Edit & save →</button></div>
			{#if kind === 'deck'}
				<ol>{#each draft.cards as c}<li>{c.text} <span class="dim tiny">{c.heat}</span></li>{/each}</ol>
			{:else}
				<ol>{#each draft.questions as q}<li><b>{q.q}</b><div class="small muted">{#each q.choices as c, i}<span class:good={i === q.answer}>{c}{i < q.choices.length - 1 ? ' · ' : ''}</span>{/each}</div></li>{/each}</ol>
			{/if}
		</div>
	{/if}
</div>

<style>
	.good { color: var(--good); font-weight: 700; }
	li { margin-bottom: 0.4rem; }
</style>
