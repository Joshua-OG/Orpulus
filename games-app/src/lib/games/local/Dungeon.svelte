<script>
	import { onMount, tick } from 'svelte';
	import { aiChat } from '#lib/client/api.js';
	import { load, save } from './_store.js';
	import AiOff from './_AiOff.svelte';
	let { user, aiEnabled } = $props();

	const WORLDS = [
		{ id: 'fantasy', emoji: '🏰', name: 'Shattered Kingdom', blurb: 'Dragons, ruins and a cursed crown.' },
		{ id: 'scifi', emoji: '🛸', name: 'Derelict Starship', blurb: 'A ghost ship drifting near a black hole.' },
		{ id: 'pirate', emoji: '🏴‍☠️', name: 'Isles of Salt', blurb: 'Treasure maps, sea monsters and mutiny.' },
		{ id: 'mystic', emoji: '🌲', name: 'Whispering Woods', blurb: 'A forest where the trees remember.' },
		{ id: 'cyber', emoji: '🌃', name: 'Neon City 2099', blurb: 'Hackers, megacorps and rogue AIs.' }
	];
	const CLASSES = [
		{ id: 'warrior', emoji: '⚔️', name: 'Warrior', items: ['sword', 'shield', 'rations'] },
		{ id: 'rogue', emoji: '🗡️', name: 'Rogue', items: ['daggers', 'lockpicks', 'smoke bomb'] },
		{ id: 'mage', emoji: '🔮', name: 'Mage', items: ['staff', 'spellbook', 'healing potion'] },
		{ id: 'bard', emoji: '🎻', name: 'Bard', items: ['lute', 'charming smile', 'forged papers'] },
		{ id: 'ranger', emoji: '🏹', name: 'Ranger', items: ['bow', 'rope', 'map'] }
	];
	let save0 = $state(null);
	let hero = $state({ name: '', world: 'fantasy', cls: 'warrior' });
	let char = $state(null); // { name, world, cls, hp, gold, inv }
	let log = $state([]); // { role, content, roll? }
	let input = $state('');
	let busy = $state(false);
	let err = $state('');
	let risky = $state(false);
	let scroller = $state();

	onMount(async () => { save0 = await load(user, 'dungeon:save', null); });
	const persist = () => save(user, 'dungeon:save', { char, log: log.slice(-60) });
	function startNew() {
		const c = CLASSES.find((x) => x.id === hero.cls);
		char = { name: hero.name.trim() || 'Wanderer', world: hero.world, cls: hero.cls, hp: 20, gold: 10, inv: [...c.items] };
		log = [];
		send(`Begin the adventure. My character is ${char.name}, a ${c.name}, in the world "${WORLDS.find((w) => w.id === hero.world).name}". Set the opening scene.`, true);
	}
	function resume() { ({ char, log } = save0); }
	const context = () => `World: ${WORLDS.find((w) => w.id === char.world)?.name}. Character: ${char.name} the ${char.cls}. HP ${char.hp}/20. Gold ${char.gold}. Inventory: ${char.inv.join(', ') || 'nothing'}.`;
	function parseState(text) {
		const m = text.match(/\n?STATE:\s*(\{.*\})\s*$/m);
		if (!m) return text;
		try {
			const st = JSON.parse(m[1]);
			if (typeof st.hp === 'number') char.hp = Math.max(0, Math.min(20, st.hp));
			if (typeof st.gold === 'number') char.gold = Math.max(0, char.gold + st.gold);
			for (const a of st.add || []) if (!char.inv.includes(a)) char.inv.push(a);
			for (const r of st.remove || []) char.inv = char.inv.filter((x) => x !== r);
		} catch {}
		return text.replace(m[0], '').trim();
	}
	async function send(text, hidden = false) {
		if (busy || !text.trim()) return;
		err = '';
		let content = text.trim();
		let roll = null;
		if (risky) { roll = 1 + Math.floor(Math.random() * 20); content += ` [ROLL: ${roll}]`; }
		log = [...log, { role: 'user', content, shown: text.trim(), roll, hidden }];
		input = ''; risky = false; busy = true;
		const msg = { role: 'assistant', content: '' };
		log = [...log, msg];
		const idx = log.length - 1;
		await tick(); scroll();
		try {
			const full = await aiChat({ mode: 'dungeon', context: context(), messages: log.slice(0, -1).map((m) => ({ role: m.role, content: m.content })), onText: (_, f) => { log[idx].content = f.replace(/\n?STATE:.*$/s, ''); scroll(); } });
			log[idx].content = parseState(full);
			log[idx].raw = full;
			persist();
		} catch (e) {
			err = e.message;
			log = log.slice(0, -2);
		}
		busy = false;
	}
	function scroll() { scroller && (scroller.scrollTop = scroller.scrollHeight); }
	const suggestions = $derived.by(() => {
		const last = log.findLast((m) => m.role === 'assistant')?.content || '';
		return [...last.matchAll(/^\s*[-•*]\s+(.{3,80})$/gm)].map((m) => m[1].replace(/\*\*/g, '')).slice(0, 4);
	});
	const md = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/\n/g, '<br>');
</script>

<div class="narrow">
	{#if !aiEnabled}
		<AiOff message="The Dungeon Master is narrated by Claude, and AI is offline on this server. Try Choose Your Path for hand-written adventures!" />
	{:else if !user}
		<div class="alert info">Sign in to play — your adventure saves to your account.</div>
	{:else if !char}
		{#if save0?.char}
			<div class="panel row between mb"><span>📜 Continue as <strong>{save0.char.name}</strong> ({save0.log.length} turns)</span><button class="btn primary" onclick={resume}>Continue</button></div>
		{/if}
		<div class="panel stack">
			<h2>🐉 New adventure</h2>
			<div><label for="hn">Hero name</label><input id="hn" bind:value={hero.name} placeholder="Wanderer" maxlength="30" /></div>
			<div class="label">World</div>
			<div class="choice-grid">{#each WORLDS as w}<button class="choice-btn" class:selected={hero.world === w.id} onclick={() => (hero.world = w.id)}>{w.emoji} <b>{w.name}</b><br /><span class="small muted">{w.blurb}</span></button>{/each}</div>
			<div class="label">Class</div>
			<div class="row">{#each CLASSES as c}<button class="chip" class:active={hero.cls === c.id} onclick={() => (hero.cls = c.id)}>{c.emoji} {c.name}</button>{/each}</div>
			<button class="btn primary large" onclick={startNew}>⚔️ Begin</button>
		</div>
	{:else}
		<div class="hud panel">
			<span>{CLASSES.find((c) => c.id === char.cls)?.emoji} <b>{char.name}</b></span>
			<span class="hp"><span style="width:{char.hp * 5}%" class:low={char.hp <= 6}></span><em>❤️ {char.hp}/20</em></span>
			<span>🪙 {char.gold}</span>
			<span class="small">🎒 {char.inv.join(', ') || 'empty'}</span>
			<button class="btn small ghost" onclick={() => { persist(); char = null; load(user, 'dungeon:save', null).then((s) => (save0 = s)); }}>💾 Exit</button>
		</div>
		<div class="log" bind:this={scroller}>
			{#each log as m}
				{#if m.role === 'user' && !m.hidden}<div class="you">🧍 {m.shown}{#if m.roll}<span class="roll" class:crit={m.roll === 20} class:fail={m.roll <= 5}>🎲 {m.roll}</span>{/if}</div>
				{:else if m.role === 'assistant'}<div class="dm">{@html md(m.content || '…')}</div>{/if}
			{/each}
			{#if busy}<div class="dim small pulse">The Dungeon Master is weaving the tale…</div>{/if}
		</div>
		{#if err}<div class="alert">{err}</div>{/if}
		{#if suggestions.length && !busy}<div class="row mt">{#each suggestions as s}<button class="chip" onclick={() => send(s)}>{s}</button>{/each}</div>{/if}
		<form class="row mt" onsubmit={(e) => { e.preventDefault(); send(input); }}>
			<input class="grow" bind:value={input} placeholder="What do you do?" maxlength="400" disabled={busy} />
			<button type="button" class="btn" class:primary={risky} onclick={() => (risky = !risky)} title="Roll a d20 for a risky action">🎲{risky ? ' Risky!' : ''}</button>
			<button class="btn primary" disabled={busy || !input.trim()}>➜</button>
		</form>
		<p class="tiny dim">Toggle 🎲 before a risky action — the DM uses your d20 roll to decide what happens.</p>
	{/if}
</div>

<style>
	.hud { display: flex; flex-wrap: wrap; gap: 0.8rem; align-items: center; padding: 0.6rem 0.9rem; }
	.hp { position: relative; width: 140px; height: 1.4rem; background: #1e293b; border-radius: 999px; overflow: hidden; }
	.hp span { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg, #16a34a, #4ade80); transition: width 0.5s; }
	.hp span.low { background: linear-gradient(90deg, #b91c1c, #f87171); }
	.hp em { position: relative; font-style: normal; font-size: 0.8rem; padding-left: 0.5rem; font-weight: 700; }
	.log { max-height: 58vh; overflow-y: auto; margin-top: 0.8rem; display: flex; flex-direction: column; gap: 0.8rem; padding-right: 0.3rem; }
	.dm { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 0.9rem 1rem; line-height: 1.6; font-family: Georgia, serif; font-size: 1.05rem; }
	.you { align-self: flex-end; background: #6d28d955; border-radius: 14px; padding: 0.5rem 0.9rem; max-width: 85%; }
	.roll { margin-left: 0.5rem; background: #0f172a; padding: 0.1rem 0.45rem; border-radius: 6px; font-weight: 800; }
	.roll.crit { background: #ca8a04; }
	.roll.fail { background: #b91c1c; }
	.grow { flex: 1; min-width: 0; }
</style>
