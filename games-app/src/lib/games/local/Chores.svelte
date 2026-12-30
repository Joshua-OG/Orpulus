<script>
	import { onMount } from 'svelte';
	import { api, loadData, saveData } from '#lib/client/api.js';
	import { today } from './_store.js';
	let { user } = $props();

	const KEY = 'family:chores';
	const ICONS = ['🧹', '🛏️', '🍽️', '🧺', '🐕', '🪴', '🗑️', '📚', '🦷', '🧸', '🚗', '🍳'];
	let d = $state(null); // { chores: [{id, icon, name, xp, daily, by:{uid:date}}], rewards: [{id, name, cost}], points: {uid: n}, spent: {uid: n}, log: [], approve: bool, pending: [] }
	let users = $state([]);
	let tab = $state('chores');
	let nc = $state({ icon: '🧹', name: '', xp: 10, daily: true });
	let nr = $state({ name: '', cost: 50 });
	const parent = $derived(user && user.role !== 'child');

	onMount(async () => {
		if (!user) return;
		try { users = (await api('/api/users')).users; } catch {}
		await refresh();
	});
	async function refresh() {
		d = (await loadData(KEY, null, 'shared')) || { chores: [{ id: 1, icon: '🛏️', name: 'Make your bed', xp: 5, daily: true, by: {} }, { id: 2, icon: '🍽️', name: 'Clear the table', xp: 10, daily: true, by: {} }, { id: 3, icon: '🧺', name: 'Put away laundry', xp: 20, daily: false, by: {} }], rewards: [{ id: 1, name: '📺 30 min extra screen time', cost: 50 }, { id: 2, name: '🍦 Ice cream trip', cost: 120 }, { id: 3, name: '🎬 Pick the family movie', cost: 80 }], points: {}, spent: {}, log: [], approve: false, pending: [] };
	}
	async function mutate(fn) {
		const cur = (await loadData(KEY, null, 'shared')) || d;
		fn(cur);
		await saveData(KEY, cur, 'shared');
		d = cur;
	}
	const name = (id) => users.find((u) => u.id === Number(id))?.displayName ?? 'Someone';
	const done = (c, uid = user.id) => (c.daily ? c.by?.[uid] === today() : !!c.by?.[uid]);
	const isPending = (c) => d.pending?.some((p) => p.cid === c.id && p.uid === user.id);
	const pts = (uid) => (d.points[uid] || 0) - (d.spent[uid] || 0);
	const level = (uid) => Math.floor((d.points[uid] || 0) / 100) + 1;
	function complete(c) {
		mutate((cur) => {
			const x = cur.chores.find((y) => y.id === c.id);
			if (!x || done(x)) return;
			if (cur.approve && user.role === 'child') { cur.pending = [...(cur.pending || []), { cid: x.id, uid: user.id, at: today() }]; return; }
			x.by = { ...(x.by || {}), [user.id]: today() };
			cur.points[user.id] = (cur.points[user.id] || 0) + x.xp;
			cur.log = [{ at: today(), text: `${name(user.id)} ${x.icon} ${x.name} +${x.xp}` }, ...(cur.log || [])].slice(0, 40);
		});
		navigator.vibrate?.(40);
	}
	function approve(p, ok) {
		mutate((cur) => {
			cur.pending = cur.pending.filter((q) => !(q.cid === p.cid && q.uid === p.uid));
			const x = cur.chores.find((y) => y.id === p.cid);
			if (!ok || !x) return;
			x.by = { ...(x.by || {}), [p.uid]: p.at };
			cur.points[p.uid] = (cur.points[p.uid] || 0) + x.xp;
			cur.log = [{ at: today(), text: `✅ ${name(p.uid)} ${x.icon} ${x.name} +${x.xp}` }, ...(cur.log || [])].slice(0, 40);
		});
	}
	function buy(r) {
		if (pts(user.id) < r.cost || !confirm(`Spend ${r.cost} points on "${r.name}"?`)) return;
		mutate((cur) => { cur.spent[user.id] = (cur.spent[user.id] || 0) + r.cost; cur.log = [{ at: today(), text: `🎁 ${name(user.id)} redeemed ${r.name}` }, ...(cur.log || [])].slice(0, 40); });
	}
	function addChore() { if (!nc.name.trim()) return; mutate((cur) => cur.chores.push({ ...nc, id: Date.now(), name: nc.name.trim(), xp: Number(nc.xp) || 10, by: {} })); nc = { ...nc, name: '' }; }
	function addReward() { if (!nr.name.trim()) return; mutate((cur) => cur.rewards.push({ id: Date.now(), name: nr.name.trim(), cost: Number(nr.cost) || 50 })); nr = { name: '', cost: 50 }; }
	const board = $derived(d ? Object.keys(d.points).map((uid) => ({ uid, total: d.points[uid] })).sort((a, b) => b.total - a.total) : []);
</script>

<div class="narrow">
	{#if !user}
		<div class="alert info">Sign in so the whole household shares one chore board.</div>
	{:else if d}
		<div class="panel me row between">
			<span>{user.avatar} <b>{user.displayName}</b> · Level {level(user.id)}</span>
			<span class="chip">⭐ {pts(user.id)} points</span>
		</div>
		<div class="row mt">
			{#each [['chores', '🧹 Chores'], ['rewards', '🎁 Rewards'], ['board', '🏆 Leaderboard'], ...(parent ? [['manage', '⚙️ Manage']] : [])] as [k, l]}<button class="chip" class:active={tab === k} onclick={() => (tab = k)}>{l}{k === 'manage' && d.pending?.length ? ` (${d.pending.length})` : ''}</button>{/each}
			<button class="btn small ghost" onclick={refresh}>🔄</button>
		</div>
		{#if tab === 'chores'}
			<div class="stack mt">
				{#each d.chores as c (c.id)}
					<button class="chore panel" class:done={done(c)} disabled={done(c) || isPending(c)} onclick={() => complete(c)}>
						<span class="em">{c.icon}</span><span class="grow"><b>{c.name}</b><br /><span class="tiny muted">{c.daily ? 'Every day' : 'One time'} · +{c.xp} XP</span></span>
						<span>{done(c) ? '✅' : isPending(c) ? '⏳' : '⬜'}</span>
					</button>
				{/each}
			</div>
		{:else if tab === 'rewards'}
			<div class="grid rw mt">
				{#each d.rewards as r}<div class="panel stack"><b>{r.name}</b><span class="chip">⭐ {r.cost}</span><button class="btn small primary" disabled={pts(user.id) < r.cost} onclick={() => buy(r)}>Redeem</button></div>{/each}
			</div>
		{:else if tab === 'board'}
			<div class="stack mt">
				{#each board as b, i}<div class="panel row between"><span>{['🥇', '🥈', '🥉'][i] ?? '•'} {name(b.uid)} · Lv {level(b.uid)}</span><b>{b.total} XP</b></div>{:else}<p class="muted">No points yet — go do a chore!</p>{/each}
				{#if d.log?.length}<details class="panel"><summary>Recent activity</summary>{#each d.log as l}<p class="small"><span class="dim">{l.at}</span> {l.text}</p>{/each}</details>{/if}
			</div>
		{:else}
			<div class="stack mt">
				<label class="inline"><input type="checkbox" checked={d.approve} onchange={(e) => mutate((cur) => (cur.approve = e.currentTarget.checked))} /> Kids' chores need a parent's approval</label>
				{#if d.pending?.length}
					<div class="panel"><h3>⏳ Waiting for approval</h3>{#each d.pending as p}{@const c = d.chores.find((x) => x.id === p.cid)}<div class="row between"><span>{name(p.uid)}: {c?.icon} {c?.name}</span><span class="row"><button class="btn small primary" onclick={() => approve(p, true)}>✅</button><button class="btn small ghost" onclick={() => approve(p, false)}>✕</button></span></div>{/each}</div>
				{/if}
				<form class="panel stack" onsubmit={(e) => { e.preventDefault(); addChore(); }}>
					<h3>New chore</h3>
					<div class="row">{#each ICONS as i}<button type="button" class="chip" class:active={nc.icon === i} onclick={() => (nc.icon = i)}>{i}</button>{/each}</div>
					<input bind:value={nc.name} placeholder="Feed the cat" maxlength="60" />
					<div class="row"><label class="inline">XP <input type="number" min="1" max="500" bind:value={nc.xp} style="width:5rem" /></label><label class="inline"><input type="checkbox" bind:checked={nc.daily} /> Repeats daily</label><button class="btn primary">Add</button></div>
				</form>
				<form class="panel stack" onsubmit={(e) => { e.preventDefault(); addReward(); }}>
					<h3>New reward</h3>
					<input bind:value={nr.name} placeholder="🎮 Choose Saturday's activity" maxlength="60" />
					<div class="row"><label class="inline">Cost <input type="number" min="1" bind:value={nr.cost} style="width:6rem" /></label><button class="btn primary">Add</button></div>
				</form>
				<div class="panel"><h3>Remove</h3>
					{#each d.chores as c}<div class="row between small"><span>{c.icon} {c.name}</span><button class="btn small ghost" onclick={() => mutate((cur) => (cur.chores = cur.chores.filter((x) => x.id !== c.id)))}>🗑️</button></div>{/each}
					{#each d.rewards as r}<div class="row between small"><span>🎁 {r.name}</span><button class="btn small ghost" onclick={() => mutate((cur) => (cur.rewards = cur.rewards.filter((x) => x.id !== r.id)))}>🗑️</button></div>{/each}
				</div>
			</div>
		{/if}
	{/if}
</div>

<style>
	.chore { display: flex; gap: 0.8rem; align-items: center; text-align: left; color: var(--text); cursor: pointer; font-size: 1.05rem; }
	.chore.done { opacity: 0.55; border-color: #16a34a; }
	.em { font-size: 2rem; }
	.grow { flex: 1; }
	.rw { grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); }
</style>
