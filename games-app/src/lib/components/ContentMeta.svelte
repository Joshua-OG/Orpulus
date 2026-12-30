<script>
	import { BASE } from '#lib/base.js';
	// Title / rating / sharing + save & delete for creator tools.
	import { goto } from '$app/navigation';
	import { api } from '#lib/client/api.js';
	let { kind, id = $bindable(null), title = $bindable(''), rating = $bindable('family'), shared = $bindable(true), getData, user } = $props();
	let msg = $state('');
	let err = $state('');
	async function save() {
		msg = err = '';
		try {
			const body = { kind, title, rating, shared, data: getData() };
			if (id) await api(`/api/content/${id}`, { method: 'PUT', body });
			else {
				id = (await api('/api/content', { method: 'POST', body })).id;
				history.replaceState(null, '', `?id=${id}`);
			}
			msg = 'Saved ✅ — pick it in any matching game lobby.';
		} catch (e) {
			err = e.message;
		}
	}
	async function del() {
		if (!confirm('Delete this for everyone?')) return;
		await api(`/api/content/${id}`, { method: 'DELETE' });
		goto(BASE + '/create');
	}
</script>

<div class="panel stack">
	<div class="grid two">
		<div><label for="t">Title</label><input id="t" bind:value={title} maxlength="80" placeholder="My amazing pack" /></div>
		<div>
			<label for="r">Rating</label>
			<select id="r" bind:value={rating}>
				<option value="family">🟢 Family</option><option value="teen">🟡 Party 13+</option>
				{#if user?.adultOk}<option value="adult">🔴 Adults 18+</option><option value="intimate">🔥 Intimate 18+</option>{/if}
			</select>
		</div>
	</div>
	<label class="inline"><input type="checkbox" bind:checked={shared} /> Share with the household (otherwise only you can use it)</label>
	<div class="row">
		<button class="btn primary" onclick={save} disabled={!title.trim()}>💾 Save</button>
		{#if id}<button class="btn ghost" onclick={del}>Delete</button>{/if}
	</div>
	{#if msg}<div class="alert good small">{msg}</div>{/if}
	{#if err}<div class="alert small">{err}</div>{/if}
</div>
