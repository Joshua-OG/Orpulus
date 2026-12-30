<script>
	// Host's "Change game" panel: search every game, see at a glance which ones fit the people in the
	// room, switch now or line games up to play next.
	import { room } from '#lib/client/room.svelte.js';
	import { CATALOG, CATEGORIES } from '#lib/games/catalog.js';
	import { canPlay } from '#lib/components/access.js';
	import { preloadRoomUi } from './GameView.svelte';

	let { user, onpick } = $props();
	const d = $derived(room.data);
	const crowd = $derived(d.players.filter((p) => !p.spectator).length);
	const mine = $derived(CATALOG.filter((g) => g.kind === 'room' && canPlay(g, user)));
	const cats = $derived(CATEGORIES.filter((c) => mine.some((g) => g.category === c.id)));
	let cat = $state('party');
	let search = $state('');
	const fits = (g) => crowd >= g.players[0] && crowd <= g.players[1];
	const games = $derived.by(() => {
		const words = search.toLowerCase().split(/\s+/).filter(Boolean);
		const list = words.length
			? mine.filter((g) => words.every((w) => `${g.name} ${g.tagline} ${g.category}`.toLowerCase().includes(w)))
			: mine.filter((g) => g.category === cat);
		return [...list].sort((a, b) => fits(b) - fits(a));
	});
	const queued = (id) => d.playlist.includes(id);
	const queue = (id) => room.host('playlist', { playlist: queued(id) ? d.playlist.filter((x) => x !== id) : [...d.playlist, id] });
</script>

<input type="search" placeholder="Search all games…" aria-label="Search games to play" bind:value={search} />
{#if !search.trim()}
	<div class="row scroll-x cats">
		{#each cats as c (c.id)}
			<button class="chip" class:active={cat === c.id} aria-pressed={cat === c.id} onclick={() => (cat = c.id)}>{c.emoji} {c.name}</button>
		{/each}
	</div>
{/if}
<div class="picks">
	{#each games as g (g.id)}
		<div class="pick" class:cur={g.id === d.gameId} class:nofit={!fits(g)}>
			<button class="pickbtn" onclick={() => onpick(g.id)} onpointerenter={() => preloadRoomUi(g.engine)}>
				<span class="pe">{g.emoji}</span><b>{g.name}</b>
				<span class="tiny muted">{g.players[0]}–{g.players[1]} players{fits(g) ? '' : crowd < g.players[0] ? ` · need ${g.players[0] - crowd} more` : ' · too many of you'}</span>
			</button>
			<button class="q" aria-pressed={queued(g.id)} aria-label="{queued(g.id) ? 'Remove' : 'Add'} {g.name} {queued(g.id) ? 'from' : 'to'} up next" title={queued(g.id) ? 'Remove from up next' : 'Play next'} onclick={() => queue(g.id)}>{queued(g.id) ? '✓' : '+'}</button>
		</div>
	{:else}
		<p class="muted small">{search.trim() ? `No game you can host matches "${search}".` : 'No multiplayer games you can host in this category.'}</p>
	{/each}
</div>

<style>
	.cats { flex-wrap: nowrap; margin-top: 0.7rem; }
	.picks { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.4rem; max-height: 340px; overflow-y: auto; overscroll-behavior: contain; margin-top: 0.7rem; }
	.pick { position: relative; display: grid; }
	.pickbtn { display: flex; flex-direction: column; align-items: flex-start; gap: 0.1rem; padding: 0.6rem; border-radius: 12px; background: var(--panel); border: 1px solid var(--border); color: var(--text); cursor: pointer; text-align: left; font: inherit; transition: transform 0.25s var(--spring), border-color 0.2s, background 0.2s; }
	@media (hover: hover) { .pickbtn:hover { border-color: var(--accent); transform: translateY(-2px); background: var(--panel-2); } }
	.pickbtn:active { transform: scale(0.95); }
	.pe { font-size: 1.4rem; }
	.cur .pickbtn { border-color: var(--accent); background: rgba(167, 139, 250, 0.15); }
	.nofit .pe { opacity: 0.45; filter: grayscale(0.7); }
	.nofit b { color: var(--muted); }
	.q { position: absolute; top: 0.3rem; right: 0.3rem; width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--border); background: var(--bg-2); color: var(--text); font: inherit; font-weight: 700; cursor: pointer; transition: transform 0.25s var(--spring), background 0.2s; }
	.q[aria-pressed='true'] { background: var(--good); color: #052e1f; }
	.q:active { transform: scale(0.85); }
</style>
