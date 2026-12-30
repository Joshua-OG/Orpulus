<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Waiting from './common/Waiting.svelte';

	let { tv = false, game } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	const myTurn = $derived(!v.turns || v.currentPlayer === room.me || room.isHost);
	const isMyTurn = $derived(v.currentPlayer === room.me);
	let showMenu = $state(false);
	let limitWord = $state('');
	let err = $state('');

	// Spin animation gate: hide the card until the wheel/bottle stops.
	let revealAt = $state(0);
	let now = $state(Date.now());
	$effect(() => {
		if (v.spin?.at) revealAt = Date.now() + 2600;
	});
	$effect(() => {
		if (!revealAt) return;
		const t = setInterval(() => (now = Date.now()), 100);
		return () => clearInterval(t);
	});
	const spinning = $derived(v.phase === 'spun' && now < revealAt);

	async function act(type, payload) {
		err = '';
		const r = await room.act(type, payload);
		if (!r.ok) err = r.error;
	}
	function addLimit(e) {
		e.preventDefault();
		if (limitWord.trim()) act('addLimit', { word: limitWord.trim() });
		limitWord = '';
	}

	const bottleAngle = $derived.by(() => {
		if (!v.spin) return 0;
		if (!v.spin.target) return v.spin.turns * 360 + 137;
		const idx = players.findIndex((p) => p.id === v.spin.target);
		return v.spin.turns * 360 + (idx / Math.max(1, players.length)) * 360;
	});
	const scoreLabel = $derived(v.drink ? '🍺' : v.mode === 'who' ? '🏆' : 'pts');
	const hasScores = $derived(Object.keys(v.sips || {}).length > 0);
	const WHEEL = ['#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];
</script>

<div class="deck">
	<div class="row between top">
		<div class="row">
			{#if v.turns && v.currentPlayer}
				<PlayerChip id={v.currentPlayer} size={tv ? 'lg' : 'md'} extra="'s turn" />
			{/if}
			<span class="dim small">Card {v.count}</span>
		</div>
		<div class="row">
			{#if v.deadline && v.phase !== 'checkin'}<Countdown deadline={v.deadline} total={game.config?.timer} />{/if}
			{#if !tv}
				<button class="btn small" onclick={() => act('pause')} title="Pause the game for everyone">{v.paused ? '▶️ Resume' : '⏸️ Pause'}</button>
				<button class="btn small ghost" onclick={() => (showMenu = !showMenu)}>☰</button>
			{/if}
		</div>
	</div>

	{#if showMenu && !tv}
		<div class="panel stack mb">
			<form class="row" onsubmit={addLimit}>
				<input bind:value={limitWord} placeholder="Hard limit: a word to never see (e.g. 'kiss')" style="flex:1" />
				<button class="btn small">Add limit</button>
			</form>
			{#if v.limits.length}<div class="small muted">Active limits: {#each v.limits as l}<span class="chip">🚫 {l}</span> {/each}
					{#if room.isHost}<button class="btn small ghost" onclick={() => act('clearLimits')}>Clear</button>{/if}</div>{/if}
			{#if hasScores}<Scoreboard scores={v.sips} label={scoreLabel} compact />{/if}
			<div class="row">
				<span class="dim small">{v.left} cards left in the pile</span>
				<span class="spacer"></span>
				{#if room.isHost}<button class="btn small bad" onclick={() => act('end')}>🏁 End & show results</button>{/if}
			</div>
		</div>
	{/if}

	{#if v.water}
		<div class="alert info small mb">💧 Water break! Everyone grab a glass of water.</div>
	{/if}

	{#if v.paused}
		<div class="game-card paused">
			<div class="huge">💜</div>
			<div>Paused{#if v.pausedBy} by {room.nameOf(v.pausedBy)}{/if}</div>
			<div class="small muted" style="font-family:var(--font)">Take a breath. Talk it through. Resume when everyone's ready.</div>
			{#if !tv}<button class="btn primary mt" onclick={() => act('pause')}>▶️ Resume</button>{/if}
		</div>
	{:else if v.phase === 'checkin'}
		<div class="game-card">
			<div>Quick check-in 💬</div>
			<div class="small muted" style="font-family:var(--font)">How are you feeling? Answers stay private — a yellow cools the heat, a red pauses the game.</div>
			{#if !tv && !v.myCheckin}
				<div class="row center mt">
					<button class="btn good large" onclick={() => act('checkin', { value: 'green' })}>💚 All good</button>
					<button class="btn warn large" onclick={() => act('checkin', { value: 'yellow' })}>💛 Slow down</button>
					<button class="btn bad large" onclick={() => act('checkin', { value: 'red' })}>❤️ Stop</button>
				</div>
			{:else if v.myCheckin}
				<div class="small mt" style="font-family:var(--font)">Thanks! Waiting for your partner…</div>
			{/if}
			<Waiting done={v.checkins || []} />
		</div>
	{:else if v.phase === 'choose'}
		<div class="game-card">
			{#if isMyTurn || (room.isHost && !tv)}
				<div>Truth or dare?</div>
				{#if !tv}
					<div class="row center mt">
						<button class="btn large" onclick={() => act('choose', { kind: 'truth' })}>🗣️ Truth</button>
						<button class="btn primary large" onclick={() => act('choose', { kind: 'dare' })}>🔥 Dare</button>
						<button class="btn large" onclick={() => act('choose', { kind: 'random' })}>🎲 Random</button>
					</div>
				{/if}
			{:else}
				<div>{room.nameOf(v.currentPlayer)} is choosing…</div>
				<div class="huge pulse">🤔</div>
			{/if}
		</div>
	{:else if v.phase === 'spin' || spinning}
		<div class="spin-area">
			{#if v.display === 'bottle'}
				<div class="circle">
					{#each players as p, i (p.id)}
						<div class="seat" style="transform: rotate({(i / players.length) * 360}deg) translateY(var(--r, -140px)) rotate({-(i / players.length) * 360}deg)">
							<PlayerChip id={p.id} size="sm" />
						</div>
					{/each}
					<div class="bottle" style="transform: rotate({v.phase === 'spin' ? 0 : bottleAngle}deg)">🍾</div>
				</div>
			{:else}
				<div class="wheel-wrap">
					<div class="pointer">▼</div>
					<div class="wheel" style="transform: rotate({v.phase === 'spin' ? 0 : -(v.spin?.turns ?? 0) * 360 - 200}deg); background: conic-gradient({WHEEL.map((c, i) => `${c} ${i * 45}deg ${(i + 1) * 45}deg`).join(',')})">
						<span>🎡</span>
					</div>
				</div>
			{/if}
			{#if v.phase === 'spin' && !tv}
				{#if myTurn}
					<button class="btn primary xl mt" onclick={() => act('spin')}>🌀 Spin!</button>
				{:else}
					<p class="muted mt">Waiting for {room.nameOf(v.currentPlayer)} to spin…</p>
				{/if}
			{/if}
		</div>
	{:else if v.current}
		<!-- Re-created for every card, so each one is dealt off the pile. -->
		{#key `${v.count}|${v.current.text ?? v.current.a}`}
		<div class="pile" class:low={v.left < 2}>
		<div class="game-card" class:td-dare={v.current.type === 'dare'} class:slim={v.mode === 'choice'}>
			{#if v.current.type}<div class="tag">{v.current.type === 'dare' ? '🔥 DARE' : '🗣️ TRUTH'}</div>{/if}
			{#if v.current.heat && v.current.heat !== 'mild'}<div class="heat" class:xxx={v.current.heat === 'xxx'}>{v.current.heat === 'xxx' ? '🔥 XXX' : v.current.heat === 'hot' ? '🌶️🌶️🌶️' : '🌶️🌶️'}</div>{/if}
			{#if v.mode === 'choice'}
				<div class="wyr">Would you rather…</div>
			{:else}
				<div>{v.current.text}</div>
			{/if}
			{#if v.spin?.target && v.display === 'bottle'}
				<div class="small mt" style="font-family:var(--font)">🍾 The bottle picked <b>{room.nameOf(v.spin.target)}</b></div>
			{/if}
			{#if v.drink && v.current.forfeit && v.mode !== 'choice'}
				<div class="forfeit small">Not drinking? Forfeit instead: <i>{v.current.forfeit}</i></div>
			{/if}
		</div>
		</div>
		{/key}

		{#if v.mode === 'tally'}
			<div class="actions">
				{#if !v.revealed}
					{#if !tv}
						<div class="row center">
							<button class="btn xl" class:selected={v.myVote === true} onclick={() => act('vote', { value: true })}>🙋 I have</button>
							<button class="btn xl" class:selected={v.myVote === false} onclick={() => act('vote', { value: false })}>🙅 Never</button>
						</div>
					{/if}
					<Waiting done={v.voted} />
				{:else}
					<div class="reveal pop">
						{#if v.result.guilty.length}
							<div class="muted small">Guilty! {v.drink ? 'Take a sip 🍺' : ''}</div>
							<div class="row center">{#each v.result.guilty as id (id)}<PlayerChip {id} size={tv ? 'lg' : 'md'} />{/each}</div>
						{:else}
							<div class="big">😇 Nobody! A room full of angels.</div>
						{/if}
					</div>
				{/if}
			</div>
		{:else if v.mode === 'choice'}
			<div class="ab">
				{#each ['a', 'b'] as side}
					{@const count = v.revealed ? v.result[side] : 0}
					{@const total = v.revealed ? v.result.a + v.result.b : 0}
					<button class="choice-btn opt" class:picked={v.myVote === side} style="--p:{total ? (count / total) * 100 : 0}%" disabled={tv || v.revealed} onclick={() => act('vote', { value: side })}>
						<span class="lbl">{side.toUpperCase()}</span>
						<span class="txt">{v.current[side]}</span>
						{#if v.revealed}
							<span class="pct">{total ? Math.round((count / total) * 100) : 0}%</span>
						{/if}
					</button>
					{#if side === 'a'}<div class="or">or</div>{/if}
				{/each}
			</div>
			{#if v.revealed && game.config?.match}
				<div class="center big pop">{v.result.matched ? '💞 You matched!' : '🤔 Different picks — talk about it!'} <span class="dim small">({v.matches} matches so far)</span></div>
			{:else if v.revealed && v.drink && v.result.minority}
				<div class="center pop">🍺 The minority ({v.result.minority.toUpperCase()}) drinks!</div>
			{/if}
			{#if !v.revealed}<Waiting done={v.voted} />{/if}
		{:else if v.mode === 'who'}
			{#if !v.revealed}
				{#if !tv}
					<div class="who">
						{#each players as p (p.id)}
							<button class="choice-btn" class:picked={v.myVote === p.id} onclick={() => act('vote', { value: p.id })}><PlayerChip id={p.id} /></button>
						{/each}
					</div>
				{/if}
				<Waiting done={v.voted} />
			{:else}
				<div class="reveal pop">
					<div class="muted small">{v.drink ? 'Drink one sip per vote 🍺' : 'And the award goes to…'}</div>
					<div class="row center">
						{#each v.result.winners as id (id)}<PlayerChip {id} size="lg" extra="× {v.result.counts[id]}" />{/each}
					</div>
					<div class="row center small mt">
						{#each Object.entries(v.result.counts).filter(([id]) => !v.result.winners.includes(id)) as [id, n]}<PlayerChip {id} size="sm" extra="× {n}" />{/each}
					</div>
				</div>
			{/if}
		{/if}

		{#if !tv}
			<div class="row center mt">
				{#if v.mode === 'prompt' || v.mode === 'truthdare' || v.revealed}
					<button class="btn primary large" onclick={() => act('next')} disabled={!myTurn}>{v.display === 'card' ? 'Next card →' : 'Next spin →'}</button>
				{:else if room.isHost && v.voted.length}
					<button class="btn" onclick={() => act('reveal')}>Reveal now</button>
				{/if}
				{#if (v.mode === 'prompt' || v.mode === 'truthdare') && myTurn}
					<button class="btn ghost" onclick={() => act('skip')}>🙅 Pass (no penalty)</button>
				{/if}
			</div>
			{#if v.turns && !myTurn}<p class="center dim small">Waiting for {room.nameOf(v.currentPlayer)} to continue…</p>{/if}
		{/if}
	{/if}

	{#if err}<div class="alert small mt">{err}</div>{/if}

	{#if tv && hasScores}
		<div class="panel mt tvscores"><Scoreboard scores={v.sips} label={scoreLabel} compact /></div>
	{/if}
</div>

<style>
	.deck { max-width: 820px; margin: 0 auto; }
	.top { margin-bottom: 1rem; }
	.game-card { position: relative; gap: 0.6rem; }
	.game-card.paused { background: linear-gradient(160deg, rgba(167, 139, 250, 0.25), rgba(255, 255, 255, 0.03)); }
	.td-dare { background: linear-gradient(160deg, rgba(244, 114, 182, 0.25), rgba(255, 255, 255, 0.04)); }
	.tag { position: absolute; top: 1rem; left: 1.2rem; font-size: 0.85rem; letter-spacing: 0.1em; color: var(--muted); font-family: var(--font); font-weight: 700; }
	.heat { position: absolute; top: 1rem; right: 1.2rem; font-size: 0.9rem; }
	.heat.xxx { font-weight: 900; letter-spacing: 0.08em; color: #fff; background: linear-gradient(90deg, #dc2626, #be185d); padding: 0.15rem 0.55rem; border-radius: 999px; box-shadow: 0 0 14px rgba(220, 38, 38, 0.6); }
	.forfeit { color: var(--muted); font-family: var(--font); margin-top: 0.5rem; }
	.wyr { font-size: 0.8em; color: var(--muted); }
	.actions { margin-top: 1.2rem; }
	.reveal { text-align: center; margin-top: 1rem; display: flex; flex-direction: column; gap: 0.6rem; align-items: center; }
	.ab { display: grid; grid-template-columns: 1fr auto 1fr; gap: 0.8rem; align-items: stretch; margin-top: 1.2rem; }
	.or { align-self: center; color: var(--muted); font-family: var(--display); font-size: 1.2rem; }
	.opt { display: flex; flex-direction: column; gap: 0.4rem; align-items: center; justify-content: center; position: relative; overflow: hidden; min-height: 130px; font-size: 1.15rem; }
	.lbl { font-family: var(--display); font-size: 1.6rem; color: var(--accent); }
	.pct { font-family: var(--display); font-size: 1.8rem; position: relative; z-index: 1; }
	.opt:has(.pct)::after { content: ''; position: absolute; left: 0; bottom: 0; height: 8px; width: var(--p, 0); background: var(--grad); transform-origin: left; animation: fill 0.8s var(--ease-out) backwards; }
	@keyframes fill { from { transform: scaleX(0); } }
	/* The rest of the pile peeks out underneath. */
	.pile { position: relative; perspective: 1200px; }
	.pile::before, .pile::after { content: ''; position: absolute; inset: 0; border-radius: 28px; border: 1px solid rgba(255, 255, 255, 0.1); background: rgba(255, 255, 255, 0.035); }
	.pile::before { transform: rotate(1.6deg) translateY(5px); }
	.pile::after { transform: rotate(-1.3deg) translateY(9px); z-index: -1; }
	.pile.low::before, .pile.low::after { display: none; }
	.pile > .game-card { background-color: var(--bg-2); animation: dealt 0.5s var(--ease-out) backwards; }
	/* The two answers below are the content: keep the "Would you rather" card short. */
	.pile > .slim { min-height: 0; padding-top: 1.6rem; padding-bottom: 1.6rem; }
	.pile > .td-dare { animation-name: flipped; }
	@keyframes dealt { from { opacity: 0; transform: translate(45px, -38px) rotate(7deg) scale(0.94); } }
	@keyframes flipped { from { opacity: 0; transform: rotateY(-85deg) scale(0.94); } }
	.who { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 0.5rem; margin-top: 1rem; }
	.spin-area { display: flex; flex-direction: column; align-items: center; padding: 1rem 0; }
	.circle { position: relative; width: min(340px, 86vw); height: min(340px, 86vw); display: grid; place-items: center; }
	.seat { position: absolute; top: 50%; left: 50%; translate: -50% -50%; }
	.bottle { font-size: 5rem; transition: transform 2.5s cubic-bezier(0.15, 0.85, 0.25, 1); }
	.wheel-wrap { position: relative; display: grid; place-items: center; }
	.pointer { position: absolute; top: -14px; z-index: 2; font-size: 2rem; color: white; }
	.wheel { width: min(300px, 78vw); height: min(300px, 78vw); border-radius: 50%; border: 6px solid white; display: grid; place-items: center; transition: transform 2.5s cubic-bezier(0.15, 0.85, 0.25, 1); box-shadow: var(--shadow); }
	.wheel span { font-size: 3rem; background: var(--bg); border-radius: 50%; width: 80px; height: 80px; display: grid; place-items: center; }
	.tvscores { max-width: 420px; margin-left: auto; margin-right: auto; }
	@media (max-width: 600px) {
		.ab { grid-template-columns: 1fr; }
		.or { justify-self: center; }
		.circle { width: min(280px, 86vw); height: min(280px, 86vw); }
		.seat { --r: -115px; }
	}
</style>
