<script>
	// Living-room TV: who's playing, whose turn it is, who's done, scores, and a small join QR.
	import { onMount } from 'svelte';
	import QRCode from 'qrcode';
	import { roomQrUrl } from '#lib/client/roomQrUrl.js';
	import { room } from '#lib/client/room.svelte.js';
	import { turnOf, doneOf, scoresOf } from '#lib/client/turn.js';
	import Num from '#lib/games/ui/common/Num.svelte';
	import TeamTotals from '#lib/games/ui/common/TeamTotals.svelte';
	import { flip } from 'svelte/animate';
	import { scale } from 'svelte/transition';
	import { backOut } from 'svelte/easing';

	let { game } = $props();
	const d = $derived(room.data);
	const v = $derived(room.view);
	const players = $derived(d.players.filter((p) => !p.spectator));
	const turn = $derived(turnOf(v, d.players));
	const done = $derived(doneOf(v));
	const scores = $derived(scoresOf(v));
	const sorted = $derived(scores ? [...players].sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0)) : players);
	const turnP = $derived(players.find((p) => p.id === turn));
	const phase = $derived(typeof v?.phase === 'string' && v.phase !== 'over' ? v.phase : null);
	const round = $derived(v?.round && v?.totalRounds ? `Round ${v.round} / ${v.totalRounds}` : v?.round ? `Round ${v.round}` : null);

	let qr = $state('');
	onMount(async () => {
		qr = await QRCode.toDataURL(roomQrUrl(d.code), { margin: 1, width: 160, color: { dark: '#140f22', light: '#ffffff' } });
	});
</script>

{#if scores && d.teamCount}<TeamTotals {scores} big />{/if}
<div class="strip">
	<div class="title">
		<span class="ge">{game.emoji}</span>
		<div>
			<b>{game.name}</b>
			<div class="small muted">{[round, phase && phase[0].toUpperCase() + phase.slice(1)].filter(Boolean).join(' · ')}</div>
		</div>
	</div>

	{#key turn}
		{#if turnP}
			<div class="turn" in:scale={{ start: 0.6, duration: 500, easing: backOut }}>
				<span class="tav" style="border-color:{turnP.color}">{turnP.avatar}</span>
				<span><span class="small muted">Up now</span><br /><b>{turnP.name}</b></span>
			</div>
		{/if}
	{/key}

	<div class="ppl">
		{#each sorted as p (p.id)}
			<div class="p" class:up={p.id === turn} class:away={!p.connected} animate:flip={{ duration: 450 }}>
				<span class="av" style="border-color:{p.color}">{p.avatar}{#if done.has(p.id)}<span class="ok">✓</span>{/if}</span>
				<span class="nm">{p.name}</span>
				{#if scores}<span class="sc"><Num value={scores[p.id] ?? 0} /></span>{/if}
			</div>
		{/each}
	</div>

	<div class="join">
		{#if qr}<img src={qr} alt="Scan to join" />{/if}
		<div class="small"><span class="muted">Join</span><br /><b class="code">{d.code}</b></div>
	</div>
</div>

<style>
	.strip { display: flex; align-items: center; gap: clamp(0.8rem, 2vw, 2rem); padding: 0.7rem 1rem; margin-bottom: 1rem; border-radius: 20px; background: var(--panel); border: 1px solid var(--border); flex-wrap: wrap; }
	.title { display: flex; align-items: center; gap: 0.6rem; }
	.ge { font-size: 2.4rem; }
	.turn { display: flex; align-items: center; gap: 0.6rem; padding: 0.35rem 1rem 0.35rem 0.35rem; border-radius: 999px; background: rgba(167, 139, 250, 0.18); border: 2px solid var(--accent); animation: glow-pulse 2s ease-out infinite; }
	.tav { display: grid; place-items: center; width: 2.8rem; height: 2.8rem; border-radius: 50%; border: 3px solid; font-size: 1.6rem; background: var(--bg-2); }
	.ppl { display: flex; gap: 0.9rem; flex-wrap: wrap; flex: 1; justify-content: center; }
	.p { display: flex; flex-direction: column; align-items: center; gap: 0.15rem; min-width: 3.6rem; transition: transform 0.3s var(--spring), opacity 0.3s; }
	.p.up { transform: translateY(-4px) scale(1.12); }
	.p.away { opacity: 0.4; }
	.av { position: relative; display: grid; place-items: center; width: 2.6rem; height: 2.6rem; border-radius: 50%; border: 3px solid; font-size: 1.4rem; background: var(--bg-2); }
	.ok { position: absolute; right: -6px; bottom: -4px; width: 1.2rem; height: 1.2rem; border-radius: 50%; display: grid; place-items: center; font-size: 0.75rem; background: var(--good); color: #052e1f; animation: pop 0.4s var(--spring); }
	.nm { font-size: 0.8em; font-weight: 600; max-width: 6rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.sc { font-family: var(--display); font-weight: 700; color: var(--accent); }
	.join { display: flex; align-items: center; gap: 0.5rem; }
	.join img { width: 4.5rem; height: 4.5rem; border-radius: 8px; }
	.code { font-family: var(--display); letter-spacing: 0.12em; font-size: 1.3em; }
</style>
