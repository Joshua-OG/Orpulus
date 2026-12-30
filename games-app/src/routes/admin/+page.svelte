<script>
	import { BASE } from '#lib/base.js';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { api } from '#lib/client/api.js';

	let { data } = $props();
	let settings = $state(null);
	let users = $state([]);
	let err = $state('');
	const welcome = page.url.searchParams.has('welcome');

	async function load() {
		try {
			settings = await api('/api/admin/settings');
			users = (await api('/api/admin/users')).users;
			qbank = await api('/api/admin/questions').catch(() => null);
		} catch (e) {
			err = e.message;
		}
	}
	onMount(() => {
		// Not signed in: go sign in, then come straight back here.
		if (!data.user) return goto(BASE + '/login?next=/admin');
		if (data.user.role !== 'admin') return;
		load();
	});
	async function userAction(id, action, extra = {}) {
		if (action === 'delete' && !confirm('Delete this account and all its data?')) return;
		if (action === 'password') {
			const pw = prompt('New password (8+ characters)');
			if (!pw) return;
			extra.password = pw;
		}
		try {
			await api('/api/admin/users', { method: 'POST', body: { id, action, ...extra } });
			load();
		} catch (e) {
			alert(e.message);
		}
	}
	async function rotate() {
		if (!confirm('Make a new code now? The current one stops working straight away.')) return;
		settings = { ...settings, ...(await api('/api/admin/settings', { method: 'POST', body: { action: 'rotateCode' } })) };
	}
	const inviteLink = $derived(settings && typeof location !== 'undefined' ? `${location.origin}${BASE}/register?code=${settings.signupCode}` : '');

	// Live countdown to the next code; fetch the new one as soon as it rolls over.
	let nowMs = $state(Date.now());
	let skew = 0;
	$effect(() => {
		if (settings?.now) skew = settings.now - Date.now();
	});
	onMount(() => {
		const t = setInterval(async () => {
			nowMs = Date.now() + skew;
			if (settings?.inviteExpiresAt && nowMs >= settings.inviteExpiresAt) {
				const s = await api('/api/admin/settings', { method: 'POST', body: {} }).catch(() => null);
				if (s) settings = { ...settings, ...s };
			}
		}, 1000);
		return () => clearInterval(t);
	});
	const left = $derived.by(() => {
		if (!settings?.inviteExpiresAt) return '';
		const s = Math.max(0, Math.round((settings.inviteExpiresAt - nowMs) / 1000));
		const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
		return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(sec).padStart(2, '0')}s`;
	});
	const pct = $derived(settings?.inviteExpiresAt ? Math.max(0, Math.min(100, ((settings.inviteExpiresAt - nowMs) / (settings.inviteHours * 3600000)) * 100)) : 0);

	let qr = $state('');
	$effect(() => {
		const link = inviteLink;
		if (!link) return;
		import('qrcode').then((Q) => Q.toDataURL(link, { margin: 1, width: 200, color: { dark: '#140f22', light: '#ffffff' } })).then((d) => (qr = d));
	});
	// AI apps (Claude / ChatGPT) connector key: shown once, right after it's made.
	let newKey = $state('');
	async function makeKey() {
		if (settings.appKey && !confirm('Make a new key? Apps using the old key will need the new one.')) return;
		const r = await api('/api/admin/settings', { method: 'POST', body: { action: 'newAppKey' } });
		newKey = r.key;
		settings = { ...settings, appKey: r.appKey };
	}
	async function revokeKey() {
		if (!confirm('Disconnect all AI apps?')) return;
		const r = await api('/api/admin/settings', { method: 'POST', body: { action: 'revokeAppKey' } });
		newKey = '';
		settings = { ...settings, appKey: r.appKey };
	}
	// Question pools: built-in questions plus ones added by AI apps or the server's AI.
	let qbank = $state(null);
	let qbBusy = $state('');
	let qbMsg = $state('');
	let qbShowAll = $state(false);
	const qbPools = $derived(qbank ? [...qbank.pools].sort((a, b) => a.unseen - b.unseen).slice(0, qbShowAll ? 999 : 8) : []);
	async function qbAction(body, label) {
		qbBusy = label;
		qbMsg = '';
		try {
			const r = await api('/api/admin/questions', { method: 'POST', body });
			qbank = r;
			if (r.result?.added != null) qbMsg = `Added ${r.result.added} new${r.result.skipped ? ` (${r.result.skipped} skipped as repeats or unsuitable)` : ''}.`;
			if (r.result?.removed != null) qbMsg = `Removed ${r.result.removed}.`;
		} catch (e) {
			qbMsg = e.message;
		}
		qbBusy = '';
	}
	const origin = typeof location !== 'undefined' ? location.origin + BASE : 'https://orpulus.com' + BASE;
	const codexToml = $derived(`[mcp_servers.games]\nurl = "${origin}/mcp"\nhttp_headers = { Authorization = "Bearer ${newKey || 'PASTE-YOUR-APP-KEY'}" }`);
	const when = (t) => (t ? new Date(t).toLocaleString() : 'never');
	let copied = $state('');
	async function share() {
		const text = `Join game night at orpulus.com/games. Invite code ${settings.signupCode} (valid for ${left})`;
		if (navigator.share) {
			try {
				return await navigator.share({ title: 'Game night invite', text, url: inviteLink });
			} catch {}
		}
		const ta = Object.assign(document.createElement('textarea'), { value: `${text}\n${inviteLink}` });
		document.body.appendChild(ta);
		ta.select();
		copied = document.execCommand('copy') ? 'Copied!' : 'Copy failed. Select the link above.';
		ta.remove();
		setTimeout(() => (copied = ''), 1800);
	}
</script>

<svelte:head><title>Admin · Games</title></svelte:head>

<div class="container">
	<h1>🛠️ Admin</h1>
	{#if data.user && data.user.role !== 'admin'}
		<div class="alert mb">You're signed in as <b>{data.user.username ?? data.user.displayName}</b>, which isn't the admin account. <a href="{BASE}/login?next=/admin">Sign in as the admin</a>.</div>
	{/if}
	{#if welcome}
		<div class="alert good mb">🎉 You're the admin! Share the invite code below so family and friends can create accounts. Guests can join rooms without an account.</div>
	{/if}
	{#if err}<div class="alert">{err}</div>{/if}
	{#if settings}
		<div class="grid two">
			<div class="panel stack">
				<h3>🎟️ Invite code</h3>
				<div class="invite">
					<div class="stack" style="flex:1;min-width:0">
						{#key settings.signupCode}<div class="huge gradient-text code">{settings.signupCode}</div>{/key}
						{#if !settings.signupFromEnv}
							<div class="small muted">Changes every {settings.inviteHours} hours · new code in <b>{left}</b></div>
							<div class="bar"><span style="width:{pct}%"></span></div>
						{/if}
					</div>
					{#if qr}<img class="qr" src={qr} alt="Scan to sign up" />{/if}
				</div>
				<input readonly aria-label="Invite link" value={inviteLink} onclick={(e) => e.currentTarget.select()} />
				<div class="row">
					<button class="btn primary" onclick={share}>📤 Share invite</button>
					{#if !settings.signupFromEnv}<button class="btn" onclick={rotate}>🔄 New code now</button>{/if}
					{#if copied}<span class="small">{copied}</span>{/if}
				</div>
				{#if settings.signupFromEnv}<p class="small dim">Fixed code set by the SIGNUP_CODE environment variable. Remove it from .env to use rotating codes.</p>
				{:else}<p class="small dim">A code someone got just before it changed still works for 15 more minutes. Guests can join rooms without any code.</p>{/if}
			</div>
			<div class="panel stack">
				<h3>📊 Server</h3>
				<div>👥 {settings.totals.users} accounts · 🎮 {settings.totals.plays} plays · 🛠️ {settings.totals.custom} creations</div>
				<div>🟢 {settings.rooms.rooms} live rooms · {settings.rooms.players} players connected</div>
				<div>
					🤖 Claude AI: {#if settings.ai.enabled}<b class="good">enabled</b> ({settings.ai.model}) · {settings.aiToday} calls today · limit {settings.ai.limit}/user/day{:else}<b class="warn">offline</b> — set <span class="kbd">ANTHROPIC_API_KEY</span> to enable stories, dungeon master & generators. Games fall back to built-in content.{/if}
				</div>
			</div>
		</div>

		<div class="panel mt stack" id="tv">
			<h3 style="margin:0">📺 Living-room TV</h3>
			<p class="small">Open <b>{origin}/tv</b> and enter your room code.</p>
			<div class="row"><a class="btn small" href="{BASE}/tv" target="_blank">Open TV page</a></div>
		</div>

		<div class="panel mt stack" id="ai-apps">
			<div class="row between">
				<h3 style="margin:0">🤖 AI apps (Claude & ChatGPT)</h3>
				{#if settings.appKey}{#if settings.appKey.lastUsed}<span class="badge good">connected · last used {when(settings.appKey.lastUsed)}</span>{:else}<span class="badge">key made {when(settings.appKey.created)} · no app has connected yet</span>{/if}{:else}<span class="badge">off</span>{/if}
			</div>
			<p class="small muted">Let the Claude or ChatGPT app on your PC plan game night: "what can 6 of us play in teams?", "open a Quiz Night room", "who won?". Apps can open rooms and read scores; they can't see secret cards, change accounts or open PIN-locked games.</p>
			<div class="row">
				<button class="btn primary" onclick={makeKey}>🔑 {settings.appKey ? 'Make a new app key' : 'Make an app key'}</button>
				{#if settings.appKey}<button class="btn ghost" onclick={revokeKey}>Disconnect apps</button>{/if}
			</div>
			{#if newKey}
				<div class="alert good">
					<b>Your app key</b> (shown only now; copy it somewhere safe):
					<input readonly aria-label="New app key" value={newKey} onclick={(e) => e.currentTarget.select()} class="mt" />
				</div>
			{/if}
			<div class="grid two">
				<div class="stack">
					<h4 style="margin:0">Claude app</h4>
					<ol class="small steps">
						<li>In Claude, open <b>Settings → Connectors</b> and choose <b>Add custom connector</b>.</li>
						<li>Name it <b>Games</b> and paste this address:
							<input readonly aria-label="Connector address" value="{origin}/mcp" onclick={(e) => e.currentTarget.select()} class="mt" /></li>
						<li>Under <b>Request headers</b>, add a header named <span class="kbd">Authorization</span> with this value:
							<input readonly aria-label="Authorization header value" value="Bearer {newKey || 'PASTE-YOUR-APP-KEY'}" onclick={(e) => e.currentTarget.select()} class="mt" /></li>
						<li>Leave the sign-in (OAuth) boxes empty, then add it and turn it on in a chat.</li>
					</ol>
					{#if !newKey}<p class="small muted">The key is shown only once. If you didn't save it, make a new one and the boxes here fill in.</p>{/if}
				</div>
				<div class="stack">
					<h4 style="margin:0">ChatGPT app (Codex)</h4>
					<ol class="small steps">
						<li>Open <span class="kbd">%USERPROFILE%\.codex\config.toml</span> (create it if it's missing).</li>
						<li>Add these lines and restart the app:</li>
					</ol>
					<textarea readonly aria-label="Codex settings" rows="3" class="mono small" onclick={(e) => e.currentTarget.select()}>{codexToml}</textarea>
				</div>
			</div>
		</div>

		{#if qbank}
			<div class="panel mt stack" id="questions">
				<div class="row between">
					<h3 style="margin:0">🧠 Question pools</h3>
					{#if qbank.ai}<span class="badge good">server AI on</span>{:else}<span class="badge">server AI off</span>{/if}
				</div>
				<p class="small muted">Games always serve questions this group hasn't seen yet first. "Unseen" is how many are left before repeats start.</p>
				<div class="alert small">
					<b>Add new questions from the Claude app:</b> with the Games connector above turned on, say for example
					<i>"Add 30 new science trivia questions to orpulus.com/games"</i> or <i>"Top up whichever game pools are running low"</i>. Claude writes them; this site checks and de-duplicates them.
				</div>
				<label class="row small">
					<input type="checkbox" checked={qbank.auto} disabled={!qbank.ai || !!qbBusy} onchange={(e) => qbAction({ action: 'auto', on: e.currentTarget.checked }, 'auto')} style="width:auto" />
					Auto top-up: every 3 hours the server's AI adds 20 questions to the pools running lowest (under {qbank.lowWater} unseen).
				</label>
				{#if !qbank.ai}<p class="tiny dim">Needs <span class="kbd">ANTHROPIC_API_KEY</span> on the server. Until then, use the Claude app as above.</p>{/if}
				{#if qbank.lastRun}<p class="tiny dim">Last auto top-up {when(qbank.lastRun.at)}: {qbank.lastRun.results.length ? qbank.lastRun.results.map((r) => `${r.pool} +${r.added}${r.error ? ` (${r.error})` : ''}`).join(', ') : 'nothing was low'}</p>{/if}
				{#if qbMsg}<div class="alert small">{qbMsg}</div>{/if}
				<div class="scroll-x">
					<table>
						<thead><tr><th>Pool</th><th>Total</th><th>Added</th><th>Unseen</th><th></th></tr></thead>
						<tbody>
							{#each qbPools as p (p.id)}
								<tr>
									<td>{p.label} <span class="dim tiny">{p.group}{p.adult ? ' · 21+' : ''}</span></td>
									<td>{p.total}</td>
									<td>{p.added || '—'}</td>
									<td class:warn={p.unseen < qbank.lowWater}>{p.unseen}</td>
									<td class="nowrap">
										{#if qbank.ai}<button class="btn small" disabled={!!qbBusy} onclick={() => qbAction({ action: 'generate', pool: p.id, count: 20 }, p.id)}>{qbBusy === p.id ? 'Writing…' : '✨ Add 20'}</button>{/if}
										{#if p.added}<button class="btn small ghost" disabled={!!qbBusy} onclick={() => confirm(`Remove the ${p.added} added questions from ${p.label}? Built-in ones stay.`) && qbAction({ action: 'clear', pool: p.id }, 'clear')}>Remove added</button>{/if}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<div class="row"><button class="btn small ghost" onclick={() => (qbShowAll = !qbShowAll)}>{qbShowAll ? 'Show lowest only' : `Show all ${qbank.pools.length} pools`}</button></div>
			</div>
		{/if}

		<div class="panel mt">
			<h3>Accounts</h3>
			<div class="scroll-x">
				<table>
					<thead><tr><th>User</th><th>Role</th><th>18+</th><th>Plays</th><th></th></tr></thead>
					<tbody>
						{#each users as u (u.id)}
							<tr>
								<td>{u.avatar} {u.displayName} <span class="dim small">@{u.username}</span></td>
								<td>
									<select aria-label="Role" value={u.role} onchange={(e) => userAction(u.id, 'role', { role: e.currentTarget.value })} style="width:auto;min-height:34px;padding:0.2rem 0.5rem">
										<option value="admin">Admin</option><option value="member">Member</option><option value="child">Child (family only)</option>
									</select>
								</td>
								<td>{u.adultOk ? '✅' : '—'}</td>
								<td>{u.plays}</td>
								<td class="nowrap">
									<button class="btn small ghost" onclick={() => userAction(u.id, 'password')}>Reset password</button>
									<button class="btn small ghost" onclick={() => userAction(u.id, 'resetPin')}>Reset PIN</button>
									{#if u.id !== data.user.id}<button class="btn small ghost" onclick={() => userAction(u.id, 'delete')}>Delete</button>{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}
</div>

<style>
	.good { color: var(--good); }
	.warn { color: var(--warn); }
	.steps { padding-left: 1.2rem; margin: 0; display: flex; flex-direction: column; gap: 0.3rem; }
	.mono { font-family: ui-monospace, Consolas, monospace; resize: none; }
	.invite { display: flex; gap: 1rem; align-items: center; }
	.code { letter-spacing: 0.08em; animation: pop 0.5s var(--spring); }
	.qr { width: 120px; height: 120px; border-radius: 10px; flex: none; }
	.bar { height: 6px; border-radius: 99px; background: var(--panel-2); overflow: hidden; }
	.bar span { display: block; height: 100%; background: var(--grad); transition: width 1s linear; }
</style>
