<script>
	import { BASE } from '#lib/base.js';
	import { onMount } from 'svelte';
	let { options = [], values = $bindable({}), disabled = false, onchange } = $props();
	let customLists = $state({});

	onMount(async () => {
		const kinds = [...new Set(options.filter((o) => o.type === 'custom').map((o) => o.kind))];
		for (const k of kinds) {
			try {
				const r = await (await fetch(`${BASE}/api/content?kind=${k}`)).json();
				customLists[k] = r.items || [];
			} catch {
				customLists[k] = [];
			}
		}
	});

	function set(key, v) {
		values = { ...values, [key]: v };
		onchange?.(values);
	}
</script>

{#if options.length}
	<div class="opts">
		{#each options as o (o.key)}
			<div class="field" class:wide={o.type === 'text'}>
				{#if o.type === 'toggle'}
					<label class="inline"><input type="checkbox" checked={!!values[o.key]} {disabled} onchange={(e) => set(o.key, e.currentTarget.checked)} /> {o.label}</label>
				{:else}
					<label for="opt-{o.key}">{o.label}</label>
					{#if o.type === 'select'}
						<select id="opt-{o.key}" value={values[o.key]} {disabled} onchange={(e) => set(o.key, e.currentTarget.value)}>
							{#each o.choices as c}<option value={c.value}>{c.label}</option>{/each}
						</select>
					{:else if o.type === 'number'}
						<input id="opt-{o.key}" type="number" min={o.min} max={o.max} value={values[o.key]} {disabled} onchange={(e) => set(o.key, Number(e.currentTarget.value))} />
					{:else if o.type === 'text'}
						<textarea id="opt-{o.key}" rows="3" placeholder={o.help} value={values[o.key]} {disabled} onchange={(e) => set(o.key, e.currentTarget.value)}></textarea>
					{:else if o.type === 'custom'}
						<select id="opt-{o.key}" value={values[o.key] ?? ''} {disabled} onchange={(e) => set(o.key, e.currentTarget.value)}>
							<option value="">— none —</option>
							{#each customLists[o.kind] || [] as item}<option value={String(item.id)}>{item.title} · by {item.owner_name}</option>{/each}
						</select>
						{#if customLists[o.kind] && !customLists[o.kind].length}<div class="help">Nothing saved yet — make one in <a href="{BASE}/create">Create</a>.</div>{/if}
					{/if}
				{/if}
			</div>
		{/each}
	</div>
{/if}

<style>
	.opts { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0 1rem; }
	.wide { grid-column: 1 / -1; }
</style>
