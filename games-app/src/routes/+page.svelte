<script>
	import { BASE } from '#lib/base.js';
	import OpenRooms from '#lib/components/OpenRooms.svelte';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { CATALOG, CATEGORIES, CATALOG_BY_ID } from '#lib/games/catalog.js';
	import GameCard from '#lib/components/GameCard.svelte';
	import CodeInput from '#lib/components/CodeInput.svelte';
	import { visible, canPlay } from '#lib/components/access.js';
	import { localStore, localSave } from '#lib/client/api.js';
	import { lastRoom, forgetRoom } from '#lib/client/lastRoom.js';
	import { lib } from '#lib/client/library.svelte.js';
	import { collapse, familyOf } from '#lib/games/families.js';
	import SurpriseMe from '#lib/components/SurpriseMe.svelte';
	import { flip } from 'svelte/animate';

	let { data } = $props();
	const user = $derived(data.user);

	let code = $state('');
	let favs = $state([]);
	let recent = $state([]);
	let popular = $state([]);

	// Tonight's picks
	let vibe = $state('party');
	let crowd = $state(4);
	function setCrowd(n) {
		crowd = Math.min(40, Math.max(1, n));
		localSave('crowd', crowd);
	}

	// "Back to your game": the room this device was last in, if it's still open.
	let back = $state(null);
	onMount(async () => {
		const last = lastRoom();
		if (last) {
			fetch(`${BASE}/api/rooms/${last.code}`)
				.then((r) => r.json())
				.then((r) => {
					if (r.open && CATALOG_BY_ID[r.gameId]) back = { code: last.code, game: CATALOG_BY_ID[r.gameId], status: r.status, players: r.players };
					else forgetRoom();
				})
				.catch(() => {});
		}
		favs = localStore('favs', []);
		crowd = Math.min(40, Math.max(1, Number(localStore('crowd', 4)) || 4));
		try {
			const s = await (await fetch(BASE + '/api/stats')).json();
			recent = (s.me?.recent || []).map((r) => CATALOG_BY_ID[r.game_id]).filter(Boolean);
			popular = (s.popular || []).map((r) => CATALOG_BY_ID[r.game_id]).filter(Boolean);
		} catch {}
	});

	function toggleFav(id) {
		favs = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id];
		localSave('favs', favs);
	}

	const shown = $derived(CATALOG.filter((g) => visible(g, user)));
	const filtered = $derived(
		shown.filter((g) => {
			if (lib.category === 'favs' && !favs.includes(g.id)) return false;
			if (lib.category !== 'all' && lib.category !== 'favs' && g.category !== lib.category) return false;
			if (lib.players && (g.kind === 'tool' || lib.players < g.players[0] || lib.players > g.players[1])) return false;
			if (lib.kind === 'multi' && g.kind !== 'room') return false;
			if (lib.kind === 'solo' && g.kind !== 'local') return false;
			if (lib.search) {
				// Every word must appear somewhere in the name, tagline, category or rules.
				const hay = haystack(g);
				return lib.search.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
			}
			return true;
		})
	);
	const hayCache = new Map();
	function haystack(g) {
		if (!hayCache.has(g.id)) {
			const c = CATEGORIES.find((x) => x.id === g.category);
			hayCache.set(g.id, [g.name, g.tagline, g.category, c?.name, ...(g.howTo || [])].join(' ').toLowerCase());
		}
		return hayCache.get(g.id);
	}
	const filtering = $derived(lib.category !== 'all' || !!lib.search.trim() || !!lib.players || lib.kind !== 'all');
	function clearFilters() {
		Object.assign(lib, { category: 'all', search: '', players: 0, kind: 'all' });
	}
	// One card per game family; searching or listing favorites shows every version by name.
	const playable = (g) => canPlay(g, user);
	const versionsOf = (g) => { const f = familyOf(g.id); return f ? shown.filter((x) => familyOf(x.id) === f).length : 1; };
	const cards = (list) => (lib.search.trim() || lib.category === 'favs' ? list : collapse(list, playable).map((x) => x.game));
	const total = $derived(shown.filter((g) => g.kind !== 'tool').length);
	const SHORT = 10; // cards per category before "Show all" (phones: 6, see .short)
	// "/" jumps to search from anywhere on the page (unless you're already typing).
	let searchEl = $state();
	function onKey(e) {
		if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
		const t = e.target;
		if (t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
		e.preventDefault();
		searchEl?.focus();
		searchEl?.scrollIntoView({ block: 'center', behavior: 'smooth' });
	}
	const cats = $derived(CATEGORIES.filter((c) => shown.some((g) => g.category === c.id)));

	const VIBES = [
		{ id: 'party', label: '🎉 Loud party', cats: ['party', 'social'] },
		{ id: 'drinks', label: '🍻 Drinks out', cats: ['drinking'] },
		{ id: 'date', label: '💑 Date night', cats: ['couples', 'intimate'] },
		{ id: 'family', label: '👨‍👩‍👧 With family', cats: ['family'] },
		{ id: 'chill', label: '🛋️ Chill', cats: ['social', 'adventure', 'arcade'] },
		{ id: 'brainy', label: '🧠 Brainy', cats: ['party', 'family'], ids: ['quiz-night', 'spectrum', 'clue-grid', 'chess', 'bluff-words', 'category-clash', 'geography'] }
	];
	// Everything unlocked that fits the vibe and the group (one version per family).
	const matches = $derived.by(() => {
		const v = VIBES.find((x) => x.id === vibe);
		let list = shown.filter((g) => g.kind !== 'tool' && canPlay(g, user) && crowd >= g.players[0] && crowd <= g.players[1]);
		list = v.ids ? list.filter((g) => v.ids.includes(g.id)) : list.filter((g) => v.cats.includes(g.category));
		return collapse(list).map((x) => x.game);
	});
	// Six of them, different every day; with a crowd, games everyone can play come first.
	const picks = $derived.by(() => {
		const day = Math.floor(Date.now() / 86400000);
		const rank = (g) => (crowd > 1 && g.kind !== 'room' ? 1 : 0);
		return matches.map((g, i) => ({ g, k: ((i + 1) * 9301 + day * 49297) % 233280 })).sort((a, b) => rank(a.g) - rank(b.g) || a.k - b.k).slice(0, 6).map((x) => x.g);
	});

	function join(e) {
		e.preventDefault();
		if (code.trim().length === 4) goto(`${BASE}/r/${code.trim().toUpperCase()}`);
	}
</script>

<svelte:head><title>orpulus.com/games — game night, sorted</title></svelte:head>
<svelte:window onkeydown={onKey} />

<div class="container">
	{#if data.setupNeeded}
		<div class="alert info mb">
			Hosting starts after the site owner <a href="{BASE}/register">finishes setup</a>.
		</div>
	{/if}

	{#if back}
		<a class="panel glow backroom row between" href="{BASE}/r/{back.code}">
			<span class="row"><span class="bge">{back.game.emoji}</span><span><b>Back to your game</b><br /><span class="small muted">{back.game.name} · room {back.code} · {back.players} player{back.players === 1 ? '' : 's'} · {back.status === 'playing' ? 'in progress' : back.status === 'finished' ? 'results' : 'in the lobby'}</span></span></span>
			<span class="btn primary">Rejoin →</span>
		</a>
	{/if}

	<section class="hero">
		<div>
			<h1>Game night, <span class="gradient-text">sorted.</span></h1>
			<p class="muted big">
				{total} games for parties, couples, families and solo adventures. Join an open game below or use a room code. Play on your phone, with an optional TV board.
			</p>
			{#if !user}
				<div class="row"><a class="btn primary large" href="{BASE}/login">Sign in to host</a><a class="btn large hide-sm" href="{BASE}/join">Join a game</a></div>
			{/if}
		</div>
		<form class="panel glow join" onsubmit={join}>
			<label for="code">Got a room code?</label>
			<CodeInput bind:value={code} oncomplete={() => goto(`${BASE}/r/${code}`)} />
			<button class="btn primary block large" disabled={code.length !== 4}>Join game →</button>
		</form>
	</section>
	<OpenRooms />

	<section class="panel picks">
		<div class="row between">
			<h2>✨ Tonight's picks</h2>
			<div class="row">
				<div class="stepper" role="group" aria-label="How many of you are playing?">
					<button aria-label="One fewer" onclick={() => setCrowd(crowd - 1)} disabled={crowd <= 1}>−</button>
					<span aria-live="polite">{#key crowd}<b>{crowd}</b>{/key} {crowd === 1 ? 'person' : 'people'}</span>
					<button aria-label="One more" onclick={() => setCrowd(crowd + 1)} disabled={crowd >= 40}>+</button>
				</div>
			</div>
		</div>
		<div class="row scroll-x mb vibes">
			{#each VIBES as v}
				<button class="chip" class:active={vibe === v.id} aria-pressed={vibe === v.id} onclick={() => (vibe = v.id)}>{v.label}</button>
			{/each}
		</div>
		{#if picks.length}
			<SurpriseMe pool={matches} />
			<div class="grid cards">
				{#each picks as g, i (g.id)}<div class="cellwrap" animate:flip={{ duration: 300 }}><GameCard game={g} {user} index={i} versions={versionsOf(g)} /></div>{/each}
			</div>
		{:else}
			<p class="muted">No unlocked games match that crowd + vibe. Try another vibe or check your profile's content settings.</p>
		{/if}
	</section>

	{#if recent.length}
		<section class="mt2">
			<h2>🕘 Jump back in</h2>
			<div class="row scroll-x strip">
				{#each recent as g (g.id)}<a class="mini" href="{BASE}/play/{g.id}"><span>{g.emoji}</span>{g.name}</a>{/each}
			</div>
		</section>
	{/if}
	{#if popular.length}
		<section class="mt">
			<h2>🔥 Popular here</h2>
			<div class="row scroll-x strip">
				{#each popular as g (g.id)}<a class="mini" href="{BASE}/play/{g.id}"><span>{g.emoji}</span>{g.name}</a>{/each}
			</div>
		</section>
	{/if}

	<section class="mt2" id="library">
		<h2>📚 The library <span class="dim small">({filtered.length}{filtering ? ` of ${shown.length}` : ''})</span></h2>
		<!-- Sticks under the header while you scroll the library. -->
		<div class="toolbar">
			<div class="row nowrap-row">
				<div class="searchbox">
					<span class="si" aria-hidden="true">🔎</span>
					<input bind:this={searchEl} class="search" type="search" placeholder="Search games…" aria-label="Search games" bind:value={lib.search} onkeydown={(e) => e.key === 'Escape' && (lib.search = '')} />
					{#if lib.search}<button class="sx" aria-label="Clear search" onclick={() => { lib.search = ''; searchEl.focus(); }}>✕</button>{:else}<kbd class="kbd hide-sm">/</kbd>{/if}
				</div>
				<select bind:value={lib.players} aria-label="Player count" class:set={lib.players}>
					<option value={0}>👥 Any</option>
					{#each [1, 2, 3, 4, 5, 6, 8, 10, 12, 16] as n}<option value={n}>👥 {n}</option>{/each}
				</select>
				<select bind:value={lib.kind} aria-label="How you play" class:set={lib.kind !== 'all'}>
					<option value="all">📱🧍 All</option>
					<option value="multi">📱 Rooms</option>
					<option value="solo">🧍 Solo</option>
				</select>
			</div>
			<div class="row scroll-x filters">
				<button class="chip" class:active={lib.category === 'all'} aria-pressed={lib.category === 'all'} onclick={() => (lib.category = 'all')}>All</button>
				<button class="chip" class:active={lib.category === 'favs'} aria-pressed={lib.category === 'favs'} onclick={() => (lib.category = 'favs')}>★ Favorites{favs.length ? ` (${favs.length})` : ''}</button>
				{#each cats as c}
					<button class="chip" class:active={lib.category === c.id} aria-pressed={lib.category === c.id} onclick={() => (lib.category = c.id)}>{c.emoji} {c.name}</button>
				{/each}
			</div>
			{#if filtering}
				<div class="row small active-f">
					<span class="muted">{filtered.length} match{filtered.length === 1 ? '' : 'es'}</span>
					<button class="btn small ghost" onclick={clearFilters}>✕ Clear filters</button>
				</div>
			{/if}
		</div>

		{#if !filtering}
			{#each cats as c (c.id)}
				{@const list = cards(filtered.filter((g) => g.category === c.id))}
				{@const open = !!lib.open[c.id]}
				<div class="cat-head">
					<h3>{c.emoji} {c.name}</h3>
					<span class="muted small">{c.blurb}</span>
				</div>
				<div class="grid cards" class:short={!open}>
					{#each open ? list : list.slice(0, SHORT) as g, i (g.id)}
						<GameCard game={g} {user} fav={favs.includes(g.id)} onfav={toggleFav} index={i < SHORT ? i : i - SHORT} versions={versionsOf(g)} />
					{/each}
				</div>
				{#if list.length > 6}
					<button class="btn small more" class:only-sm={list.length <= SHORT} aria-expanded={open} onclick={() => (lib.open[c.id] = !open)}>{open ? 'Show fewer' : `Show all ${list.length} ${c.name.toLowerCase()} games`} <span class="chev" class:up={open} aria-hidden="true">⌄</span></button>
				{/if}
			{/each}
		{:else}
			<div class="grid cards">
				{#each cards(filtered) as g, i (g.id)}
					<GameCard game={g} {user} fav={favs.includes(g.id)} onfav={toggleFav} index={i} versions={lib.search.trim() || lib.category === 'favs' ? 1 : versionsOf(g)} />
				{:else}
					<div class="empty panel center">
						<div class="huge">{lib.category === 'favs' && !favs.length ? '☆' : '🔍'}</div>
						{#if lib.category === 'favs' && !favs.length}
							<p class="muted">No favorites yet. Tap the ☆ on any game to keep it here.</p>
						{:else}
							<p class="muted">Nothing matches{lib.search ? ` "${lib.search}"` : ''}.</p>
						{/if}
						<button class="btn" onclick={clearFilters}>Show all games</button>
					</div>
				{/each}
			</div>
		{/if}
	</section>
</div>

<style>
	.hero { display: grid; grid-template-columns: 1.4fr 1fr; gap: 2rem; align-items: center; margin: 1rem 0 2rem; }
	.backroom { margin-top: 1rem; text-decoration: none; color: inherit; animation: rise 0.5s var(--ease-out) backwards; flex-wrap: nowrap; }
	.backroom .bge { font-size: 2.2rem; }
	.hero > * { animation: rise 0.6s var(--ease-out) backwards; }
	.hero > :nth-child(2) { animation-delay: 0.12s; }
	.hero h1 .gradient-text { background-size: 200% 200%; animation: grad-shift 5s ease-in-out infinite; }
	.join { display: flex; flex-direction: column; gap: 0.75rem; }
	.mini { transition: transform 0.3s var(--spring), border-color 0.2s; }
	@media (hover: hover) { .mini:hover { transform: translateY(-2px); border-color: var(--accent); text-decoration: none; } }
	.mini:active { transform: scale(0.95); }
	.picks { margin-top: 1rem; }
	.vibes { margin-top: 0.8rem; }
	.cellwrap { display: grid; min-width: 0; }
	/* Six picks: always full rows. */
	@media (min-width: 641px) { .picks .cards { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
	.stepper { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.2rem; border-radius: 999px; background: var(--panel-2); border: 1px solid var(--border); font-weight: 600; }
	.stepper span { min-width: 5.6rem; text-align: center; }
	.stepper b { display: inline-block; animation: tick 0.25s var(--ease-out); }
	.stepper button { width: 40px; height: 40px; border-radius: 50%; border: 0; background: var(--panel-2); color: var(--text); font: inherit; font-size: 1.3rem; line-height: 1; cursor: pointer; transition: transform 0.2s var(--spring), background 0.2s; }
	.stepper button:active:not(:disabled) { transform: scale(0.88); }
	.stepper button:disabled { opacity: 0.35; cursor: default; }
	.more { margin-top: 0.8rem; min-height: 44px; }
	.more.only-sm { display: none; }
	.chev { display: inline-block; transition: transform 0.3s var(--spring); }
	.chev.up { transform: rotate(180deg); }
	@media (max-width: 640px) {
		.short > :global(:nth-child(n + 7)) { display: none; }
		.more, .more.only-sm { display: flex; width: 100%; }
		.hero .big { font-size: 1.05rem; }
	}
	.toolbar {
		position: sticky;
		top: 52px; /* height of the sticky site header */
		z-index: 30;
		margin: 0 -1rem;
		padding: 0.6rem 1rem 0.5rem;
		background: linear-gradient(rgba(11, 10, 20, 0.94) 80%, rgba(11, 10, 20, 0));
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
	}
	.nowrap-row { flex-wrap: nowrap; }
	.searchbox { position: relative; flex: 1; min-width: 0; }
	.searchbox .si { position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); pointer-events: none; opacity: 0.7; }
	.search { padding-left: 2.4rem; padding-right: 2.6rem; border-radius: 999px; }
	.search::-webkit-search-cancel-button { display: none; }
	.sx, .searchbox .kbd { position: absolute; right: 0.6rem; top: 50%; transform: translateY(-50%); }
	.sx { background: var(--panel-2); border: 0; color: var(--text); border-radius: 50%; width: 28px; height: 28px; cursor: pointer; font-size: 0.8rem; }
	.searchbox .kbd { color: var(--dim); pointer-events: none; }
	.toolbar select { width: auto; border-radius: 999px; padding-right: 0.6rem; }
	.toolbar select.set { border-color: var(--accent); background: rgba(167, 139, 250, 0.15); }
	.filters { margin: 0.5rem 0 0.2rem; flex-wrap: nowrap; padding-bottom: 0.2rem; }
	.active-f { justify-content: space-between; }
	.empty { grid-column: 1 / -1; padding: 2rem 1rem; }
	.empty .huge { opacity: 0.6; }
	.cat-head { display: flex; align-items: baseline; gap: 0.8rem; margin: 1.8rem 0 0.7rem; flex-wrap: wrap; }
	.cat-head h3 { margin: 0; font-size: 1.35rem; }
	.strip { flex-wrap: nowrap; padding-bottom: 0.3rem; }
	.mini { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.55rem 0.9rem; border-radius: 999px; background: var(--panel-2); border: 1px solid var(--border); color: var(--text); white-space: nowrap; font-weight: 600; }
	.mini span { font-size: 1.3rem; }
	@media (max-width: 760px) {
		.hero { grid-template-columns: 1fr; gap: 1rem; }
		.toolbar select { max-width: 6.2rem; padding-left: 0.6rem; }
	}
	/* Landscape phones: the header scrolls away, so the toolbar sticks to the very top. */
	@media (orientation: landscape) and (max-height: 500px) { .toolbar { top: 0; } }
</style>

