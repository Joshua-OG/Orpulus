<script>
	// Lobby panel: add more players who will share this device (pass-and-play).
	import { room } from '#lib/client/room.svelte.js';
	import { fly, slide } from 'svelte/transition';
	import { backOut, cubicOut } from 'svelte/easing';

	let { adult = false } = $props();
	const AVATARS = ['🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐯', '🐵', '🐧', '🐨', '🦖', '🐝'];
	const d = $derived(room.data);
	const mine = $derived(room.seats.slice(1).map((id) => d.players.find((p) => p.id === id)).filter(Boolean));
	let open = $state(false);
	let name = $state('');
	let avatar = $state(AVATARS[0]);
	let ageOk = $state(false);
	let err = $state('');

	async function add(e) {
		e.preventDefault();
		err = '';
		const n = name.trim();
		if (!n) return (err = 'Enter a name');
		const r = await room.addLocal(n, avatar, ageOk);
		if (!r.ok) return (err = r.error);
		name = '';
		ageOk = false;
		avatar = AVATARS[(AVATARS.indexOf(avatar) + 1) % AVATARS.length];
	}
</script>

<div class="local">
	<div class="row between">
		<div>
			<h3 style="margin:0">📱 Playing on one device?</h3>
			<div class="small muted">Add everyone here and pass the {#if typeof navigator !== 'undefined' && /Mobi/.test(navigator.userAgent)}phone{:else}device{/if} round. Secret screens are hidden between turns.</div>
		</div>
		<button class="btn small" class:primary={!open} onclick={() => (open = !open)} aria-expanded={open}>{open ? 'Done' : '➕ Add player'}</button>
	</div>

	{#if mine.length}
		<div class="mine">
			{#each mine as p (p.id)}
				<span class="seat" in:fly={{ y: 10, duration: 350, easing: backOut }}>
					<span>{p.avatar}</span>{p.name}
					<button class="x" title="Remove {p.name}" onclick={() => room.removeLocal(p.id)}>✕</button>
				</span>
			{/each}
		</div>
	{/if}

	{#if open}
		<form class="form" onsubmit={add} transition:slide={{ duration: 260, easing: cubicOut }}>
			<input class="input" placeholder="Player name" maxlength="24" bind:value={name} autocomplete="off" />
			<div class="avs">
				{#each AVATARS as a}
					<button type="button" class="av" class:on={a === avatar} onclick={() => (avatar = a)} aria-label="Avatar {a}">{a}</button>
				{/each}
			</div>
			{#if adult}<label class="small row"><input type="checkbox" bind:checked={ageOk} /> This player is 18 or older</label>{/if}
			<button class="btn primary" type="submit">Add {name.trim() || 'player'}</button>
			{#if err}<div class="alert small">{err}</div>{/if}
		</form>
	{/if}
</div>

<style>
	.mine { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-top: 0.6rem; }
	.seat { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.2rem 0.3rem 0.2rem 0.6rem; border-radius: 999px; background: var(--panel-2); border: 1px solid var(--border); font-weight: 600; font-size: 0.85rem; }
	.x { border: 0; background: transparent; color: var(--muted); cursor: pointer; padding: 0.1rem 0.3rem; border-radius: 50%; font: inherit; }
	.x:hover { color: var(--bad, #f87171); }
	.form { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.7rem; }
	.avs { display: flex; flex-wrap: wrap; gap: 0.3rem; }
	.av { width: 2.4rem; height: 2.4rem; border-radius: 50%; border: 2px solid transparent; background: var(--panel-2); font-size: 1.3rem; cursor: pointer; transition: transform 0.2s var(--spring), border-color 0.2s; }
	.av.on { border-color: var(--accent); transform: scale(1.12); }
</style>
