<script>
	let { avatar = $bindable('🙂'), color = $bindable('#8b5cf6'), showColor = true } = $props();
	const AVATARS = ['🙂', '😎', '🤠', '🥳', '🤓', '😈', '👻', '🤖', '👽', '🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐯', '🐨', '🐵', '🐧', '🦉', '🐢', '🦋', '🐳', '🦖', '🐝', '🌵', '🍕', '🌮', '🍩', '⚡', '🔥', '🌈', '👑', '💎', '🎸', '🚀'];
	const COLORS = ['#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#a3e635'];
</script>

<div class="picker">
	{#each AVATARS as a}
		<button type="button" class="av" class:on={a === avatar} onclick={() => (avatar = a)}>{a}</button>
	{/each}
</div>
{#if showColor}
	<div class="row mt">
		{#each COLORS as c}
			<button type="button" class="dot" class:on={c === color} style="background:{c}" aria-label="color {c}" onclick={() => (color = c)}></button>
		{/each}
	</div>
{/if}

<style>
	.picker { display: grid; grid-template-columns: repeat(auto-fill, minmax(42px, 1fr)); gap: 0.35rem; }
	.av { font-size: 1.5rem; padding: 0.3rem; border-radius: 12px; border: 2px solid transparent; background: var(--panel); cursor: pointer; }
	.av.on { border-color: var(--accent); background: rgba(167, 139, 250, 0.2); }
	.dot { width: 30px; height: 30px; border-radius: 50%; border: 3px solid transparent; cursor: pointer; }
	.dot.on { border-color: white; }
</style>
