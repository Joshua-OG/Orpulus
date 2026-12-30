<script>
	import { loadData, saveData } from '#lib/client/api.js';
	import Partner from './_Partner.svelte';
	let { user } = $props();

	const IDEAS = ['☕ Breakfast in bed', '🧽 I do the dishes for a week', '💆 A 20-minute massage', '🎬 You pick the movie — no complaints', '🍝 Dinner cooked by me', '🛌 Sleep in, I handle the morning', '🚗 Chauffeur for a day', '🎁 One surprise of my choice', '🍦 Late-night dessert run', '🫂 Unlimited hugs today', '📵 A phone-free evening together', '🧺 Picnic of your dreams'];
	const COLORS = ['#ec4899', '#a855f7', '#f59e0b', '#22c55e', '#3b82f6', '#ef4444'];
	let pair = $state(null);
	let list = $state([]); // {id, from, to, text, color, note, status: 'new'|'requested'|'redeemed', at}
	let text = $state('');
	let note = $state('');
	let color = $state(COLORS[0]);
	let tab = $state('mine');
	const key = () => `${pair.prefix}coupons`;

	async function onpick(p) { pair = p; await refresh(); }
	async function refresh() { list = (await loadData(key(), [], 'shared')) || []; }
	async function mutate(fn) {
		const cur = (await loadData(key(), [], 'shared')) || [];
		fn(cur);
		await saveData(key(), cur, 'shared');
		list = cur;
	}
	function gift() {
		if (!text.trim()) return;
		const c = { id: Date.now(), from: user.id, to: pair.partner.id, text: text.trim(), note: note.trim(), color, status: 'new', at: new Date().toLocaleDateString() };
		mutate((cur) => cur.unshift(c));
		text = ''; note = '';
		tab = 'given';
	}
	const setStatus = (c, status) => mutate((cur) => { const x = cur.find((y) => y.id === c.id); if (x) { x.status = status; x[status + 'At'] = new Date().toLocaleDateString(); } });
	const mine = $derived(list.filter((c) => c.to === user?.id));
	const given = $derived(list.filter((c) => c.from === user?.id));
	const pending = $derived(given.filter((c) => c.status === 'requested').length);
</script>

<div class="narrow">
	<Partner {user} store="coupons:partner" {onpick} />
	{#if pair}
		<div class="row">
			<button class="chip" class:active={tab === 'mine'} onclick={() => (tab = 'mine')}>🎟️ My coupons ({mine.filter((c) => c.status !== 'redeemed').length})</button>
			<button class="chip" class:active={tab === 'given'} onclick={() => (tab = 'given')}>💝 Given{pending ? ` · ${pending} to honour!` : ''}</button>
			<button class="chip" class:active={tab === 'new'} onclick={() => (tab = 'new')}>✏️ Create</button>
			<button class="btn small ghost" onclick={refresh}>🔄</button>
		</div>
		{#if tab === 'new'}
			<div class="panel stack mt">
				<h3>Design a coupon for {pair.partner.displayName}</h3>
				<div class="row">{#each IDEAS as i}<button class="chip small" onclick={() => (text = i)}>{i}</button>{/each}</div>
				<input bind:value={text} placeholder="Good for one…" maxlength="80" />
				<input bind:value={note} placeholder="A little note (optional)" maxlength="140" />
				<div class="row">{#each COLORS as c}<button class="sw" class:sel={color === c} style="background:{c}" onclick={() => (color = c)} aria-label="colour"></button>{/each}</div>
				<div class="coupon" style="--c:{color}"><small>LOVE COUPON</small><b>{text || 'Good for one…'}</b>{#if note}<i>{note}</i>{/if}<small>from {user.displayName}</small></div>
				<button class="btn primary" disabled={!text.trim()} onclick={gift}>🎁 Gift it</button>
			</div>
		{:else}
			<div class="wall mt">
				{#each tab === 'mine' ? mine : given as c (c.id)}
					<div class="coupon" class:used={c.status === 'redeemed'} style="--c:{c.color}">
						<small>{tab === 'mine' ? `from ${pair.partner.displayName}` : `for ${pair.partner.displayName}`} · {c.at}</small>
						<b>{c.text}</b>{#if c.note}<i>{c.note}</i>{/if}
						{#if c.status === 'redeemed'}<span class="stamp">REDEEMED</span>
						{:else if tab === 'mine'}
							{#if c.status === 'new'}<button class="btn small" onclick={() => setStatus(c, 'requested')}>✨ Redeem now</button>{:else}<span class="small">⏳ Requested — waiting for {pair.partner.displayName}</span>{/if}
						{:else if c.status === 'requested'}<button class="btn small primary" onclick={() => setStatus(c, 'redeemed')}>✅ Mark honoured</button>
						{:else}<span class="small dim">Not used yet</span>{/if}
					</div>
				{:else}<p class="muted">{tab === 'mine' ? 'No coupons yet. Drop a hint 😉' : 'Create your first coupon!'}</p>{/each}
			</div>
		{/if}
	{/if}
</div>

<style>
	.wall { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0.8rem; }
	.coupon { position: relative; display: flex; flex-direction: column; gap: 0.35rem; padding: 1rem 1.2rem; border-radius: 14px; background: linear-gradient(135deg, var(--c), color-mix(in srgb, var(--c) 50%, #000)); border: 2px dashed #fff8; color: #fff; overflow: hidden; }
	.coupon b { font-size: 1.2rem; }
	.coupon small { opacity: 0.8; letter-spacing: 0.08em; font-size: 0.7rem; }
	.coupon.used { filter: grayscale(0.7); opacity: 0.7; }
	.stamp { position: absolute; right: 0.5rem; bottom: 0.6rem; border: 3px solid #fff; padding: 0 0.4rem; font-weight: 900; transform: rotate(-12deg); }
	.sw { width: 2rem; height: 2rem; border-radius: 50%; border: 3px solid transparent; cursor: pointer; }
	.sw.sel { border-color: #fff; }
</style>
