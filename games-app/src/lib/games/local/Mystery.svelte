<script>
	import { onMount } from 'svelte';
	import { aiGenerate, reportPlay } from '#lib/client/api.js';
	import { load, save } from './_store.js';
	let { game, user, aiEnabled } = $props();

	const CASES = [
		{
			title: 'The Gala Necklace', intro: 'At the Rosewood Museum\'s midnight gala, the famous Sapphire Star necklace vanished from its glass case during a 3-minute power cut. The case was unlocked, not broken. Four people were near the exhibit hall.', victim: 'The Rosewood Museum',
			suspects: [
				{ name: 'Dr. Ada Finch', emoji: '👩‍🔬', role: 'Curator', alibi: 'Says she was in her office answering emails.', interview: ['"I have the only key to that case — it\'s on my keyring right here." She shows it.', '"Our new guard asked me all sorts of questions about the alarm system last week."', '"I sent three emails during the blackout. Check my outbox!"'] },
				{ name: 'Marco Ruiz', emoji: '💂', role: 'Night guard (new)', alibi: 'Says he was at the fuse box restoring power.', interview: ['"The fuse box is in the basement. Took me two minutes to fix."', '"I\'ve only worked here a month. Great job. Nice people."', '"I never touched the curator\'s keys. Never."'] },
				{ name: 'Lady Vivian Hale', emoji: '👒', role: 'Wealthy donor', alibi: 'Says she was at the champagne table.', interview: ['"I\'ve donated millions to this museum. Why would I steal from it?"', '"I did notice someone hurrying from the staff corridor when the lights came back."', '"Darling, that necklace isn\'t even my colour."'] },
				{ name: 'Teddy Banks', emoji: '🎩', role: 'Caterer', alibi: 'Says he was refilling the canapés.', interview: ['"I was in the kitchen, ask anyone."', '"The guard borrowed a bar of soap from my kit earlier. Weird thing to want."', '"Lady Hale has been staring at that necklace all night."'] }
			],
			evidence: [
				{ name: 'Fuse box log', emoji: '📋', detail: 'The basement fuse was switched OFF manually at 11:58 pm — not tripped. Someone wanted darkness.' },
				{ name: 'Soap with an imprint', emoji: '🧼', detail: 'Found in the staff locker room trash: a bar of soap with the clear impression of a key pressed into it.' },
				{ name: 'Champagne flute', emoji: '🥂', detail: 'Lady Hale\'s lipstick-marked glass, half full, on the champagne table — the bartender confirms she never left it.' },
				{ name: 'Email timestamps', emoji: '📧', detail: 'Dr. Finch\'s emails were sent at 11:59 and 12:00 from her office computer.' },
				{ name: 'Copied key', emoji: '🔑', detail: 'A rough brass key, freshly cut, found in a jacket in the guard\'s locker. It opens the exhibit case.' }
			],
			culprit: 'Marco Ruiz',
			solution: 'Marco borrowed soap from the caterer to take an impression of the curator\'s key, had a copy cut, then switched off the fuse himself to create the blackout. Dr. Finch\'s emails and Lady Hale\'s glass clear them; the soap and copied key point straight at the new guard.'
		},
		{
			title: 'Poison Pen at Willow Lane', intro: 'The Willow Lane Book Club has been rocked by anonymous letters revealing members\' embarrassing secrets. The latest arrived this morning, typed and slipped under the club president\'s door before 8 am.', victim: 'President June Ashby',
			suspects: [
				{ name: 'Harold Pike', emoji: '👴', role: 'Retired postman', alibi: 'Says he walks his dog at 7 am every day.', interview: ['"Typed? I don\'t even own a typewriter. I write everything by hand."', '"I saw a red bicycle outside June\'s house this morning."', '"Those letters are cruel. I hope you catch them."'] },
				{ name: 'Clara Moss', emoji: '👩‍🎨', role: 'Artist', alibi: 'Says she was asleep until 9.', interview: ['"June rejected my book pick three months in a row. Doesn\'t mean I\'d do this."', '"I ride a blue bicycle, everyone knows that."', '"Someone borrowed the club\'s old typewriter from the library basement."'] },
				{ name: 'Sam Ortega', emoji: '🧑‍🍳', role: 'Bakery owner', alibi: 'Says he was baking from 5 am.', interview: ['"I bake from five. My oven timer logs prove it."', '"Kevin was asking which secrets June had shared with the club."', '"Clara and June had a big argument last week."'] },
				{ name: 'Kevin Doyle', emoji: '🧑‍💼', role: 'Club treasurer', alibi: 'Says he was jogging.', interview: ['"I jog every morning on my red bike — I mean, I cycle, then jog."', '"June suspects me of taking club money. Ridiculous."', '"I haven\'t been to the library in months."'] }
			],
			evidence: [
				{ name: 'Typed letter', emoji: '✉️', detail: 'The letter\'s letter "e" is always raised — the quirk of the library\'s old club typewriter.' },
				{ name: 'Library sign-out sheet', emoji: '📚', detail: 'The basement key was signed out two days ago by "K.D."' },
				{ name: 'Bakery oven log', emoji: '🥖', detail: 'Oven opened and closed every 20 minutes from 5:02 am to 8:40 am.' },
				{ name: 'Tyre tracks', emoji: '🚲', detail: 'Narrow bicycle tracks with red paint flakes outside June\'s gate.' },
				{ name: 'Club ledger', emoji: '📒', detail: 'Two withdrawals of $200 with no receipts — both approved by the treasurer.' }
			],
			culprit: 'Kevin Doyle',
			solution: 'Kevin, worried June would expose missing club money, borrowed the typewriter ("K.D." on the sign-out sheet), and delivered the letters on his red bicycle. The letters were meant to discredit June before she could speak up.'
		}
	];
	let stats = $state({ solved: 0, tried: 0 });
	let c = $state(null);
	let seen = $state({}); // key -> true
	let notes = $state('');
	let accused = $state(null);
	let busy = $state(false);
	let theme = $state('');
	let err = $state('');

	onMount(async () => { stats = await load(user, 'mystery:stats', stats); });
	function open(cs) { c = cs; seen = {}; notes = ''; accused = null; }
	async function generate() {
		busy = true; err = '';
		try { const r = await aiGenerate('mystery', { prompt: theme || 'a cosy mystery at a mountain ski lodge' }); open(r.data); }
		catch (e) { err = e.message; }
		busy = false;
	}
	function accuse(name) {
		if (!confirm(`Accuse ${name}? You only get one shot.`)) return;
		accused = name;
		stats.tried++;
		const right = name.trim().toLowerCase() === c.culprit.trim().toLowerCase();
		if (right) stats.solved++;
		save(user, 'mystery:stats', stats);
		reportPlay(game.id, right ? Math.max(10, 100 - Object.keys(seen).length * 3) : 0, right);
	}
	const clues = $derived(Object.keys(seen).length);
</script>

<div class="narrow">
	{#if !c}
		<div class="row between"><h2>🔎 Case files</h2><span class="chip">🕵️ Solved {stats.solved}/{stats.tried}</span></div>
		<div class="stack">
			{#each CASES as cs}<button class="panel pick" onclick={() => open(cs)}><b>📁 {cs.title}</b><span class="small muted">{cs.intro.slice(0, 110)}…</span></button>{/each}
		</div>
		{#if aiEnabled && user}
			<div class="panel stack mt">
				<h3>✨ Generate a fresh case with Claude</h3>
				<input bind:value={theme} placeholder="Setting or theme (e.g. a 1920s train, a school science fair)" maxlength="200" />
				<button class="btn primary" disabled={busy} onclick={generate}>{busy ? '🕵️ Writing the case… (~30s)' : '🎲 New mystery'}</button>
				{#if err}<div class="alert">{err}</div>{/if}
			</div>
		{/if}
	{:else}
		<div class="row between mb"><button class="btn small ghost" onclick={() => (c = null)}>← Cases</button><span class="chip">🔍 {clues} clues examined</span></div>
		<div class="panel pad-lg file">
			<div class="stamp">CASE FILE</div>
			<h2>{c.title}</h2>
			<p>{c.intro}</p>
			<p class="small muted">Victim: {c.victim}</p>
		</div>
		<h3 class="mt">🧾 Evidence</h3>
		<div class="grid ev">
			{#each c.evidence as e, i}
				<button class="panel card" class:open={seen['e' + i]} onclick={() => (seen = { ...seen, ['e' + i]: true })}>
					<span class="em">{e.emoji}</span><b>{e.name}</b>
					{#if seen['e' + i]}<span class="small">{e.detail}</span>{:else}<span class="tiny dim">Tap to examine</span>{/if}
				</button>
			{/each}
		</div>
		<h3 class="mt">🗣️ Suspects</h3>
		<div class="stack">
			{#each c.suspects as s, i}
				<div class="panel">
					<div class="row between"><span><span class="em">{s.emoji}</span> <b>{s.name}</b> <span class="muted small">· {s.role}</span></span>
						{#if !accused}<button class="btn small" onclick={() => accuse(s.name)}>👉 Accuse</button>{/if}</div>
					<p class="small muted">Alibi: {s.alibi}</p>
					{#each s.interview as line, k}
						{#if seen[`s${i}-${k}`]}<p class="quote">{line}</p>
						{:else if k === 0 || seen[`s${i}-${k - 1}`]}<button class="btn small ghost" onclick={() => (seen = { ...seen, [`s${i}-${k}`]: true })}>❓ Ask question {k + 1}</button>{/if}
					{/each}
				</div>
			{/each}
		</div>
		<h3 class="mt">📝 Detective notes</h3>
		<textarea rows="3" bind:value={notes} placeholder="Scribble your theory…"></textarea>
		{#if accused}
			{@const right = accused.toLowerCase() === c.culprit.toLowerCase()}
			<div class="panel pad-lg mt pop verdict" class:right>
				<h2>{right ? '🎉 Case closed!' : '❌ Wrong suspect…'}</h2>
				<p>{right ? `${accused} did it.` : `It wasn't ${accused}. The culprit was ${c.culprit}.`}</p>
				<p class="small">{c.solution}</p>
				<button class="btn primary" onclick={() => (c = null)}>Next case</button>
			</div>
		{/if}
	{/if}
</div>

<style>
	.pick { display: flex; flex-direction: column; gap: 0.3rem; text-align: left; color: var(--text); cursor: pointer; }
	.file { position: relative; background: linear-gradient(#3f3a2e, #2b271f); border-color: #a16207; font-family: Georgia, serif; }
	.stamp { position: absolute; top: 1rem; right: 1rem; border: 3px solid #dc2626; color: #dc2626; padding: 0.1rem 0.5rem; font-weight: 900; transform: rotate(8deg); opacity: 0.8; }
	.ev { grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); }
	.card { display: flex; flex-direction: column; gap: 0.3rem; text-align: left; color: var(--text); cursor: pointer; }
	.card.open { border-color: #ca8a04; }
	.em { font-size: 1.6rem; }
	.quote { font-style: italic; border-left: 3px solid var(--border); padding-left: 0.6rem; margin: 0.4rem 0; }
	.verdict { border-color: #dc2626; }
	.verdict.right { border-color: #16a34a; }
</style>
