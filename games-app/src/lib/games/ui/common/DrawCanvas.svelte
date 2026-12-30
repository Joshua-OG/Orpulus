<script>
	// Shared drawing surface. Strokes: { c: color, w: width, p: [x0,y0,x1,y1,...] } in 0..1000 space.
	// editable: shows tools and calls onstroke(stroke) when a stroke completes, onclear(), onundo().
	let { strokes = [], editable = false, onstroke = null, onclear = null, onundo = null, height = 0 } = $props();
	const COLORS = ['#111111', '#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#8b5a2b', '#ffffff'];
	const WIDTHS = [4, 10, 22];
	let color = $state('#111111');
	let width = $state(10);
	let canvas = $state();
	let current = null;

	function paint() {
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		const s = canvas.width / 1000;
		ctx.fillStyle = '#fffdf7';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		for (const st of current ? [...strokes, current] : strokes) {
			ctx.strokeStyle = st.c;
			ctx.lineWidth = st.w * s;
			ctx.beginPath();
			const p = st.p;
			ctx.moveTo(p[0] * s, p[1] * s);
			if (p.length === 2) ctx.lineTo(p[0] * s + 0.1, p[1] * s);
			for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * s, p[i + 1] * s);
			ctx.stroke();
		}
	}
	$effect(() => {
		strokes;
		paint();
	});
	$effect(() => {
		if (!canvas) return;
		const ro = new ResizeObserver(() => {
			const w = canvas.clientWidth;
			canvas.width = w * (window.devicePixelRatio || 1);
			canvas.height = canvas.width * 0.75;
			paint();
		});
		ro.observe(canvas);
		return () => ro.disconnect();
	});
	function pos(e) {
		const r = canvas.getBoundingClientRect();
		return [Math.round(((e.clientX - r.left) / r.width) * 1000), Math.round(((e.clientY - r.top) / r.height) * 750)];
	}
	function down(e) {
		if (!editable) return;
		canvas.setPointerCapture(e.pointerId);
		current = { c: color, w: width, p: pos(e) };
		paint();
	}
	function move(e) {
		if (!current) return;
		const [x, y] = pos(e);
		const p = current.p;
		if (Math.abs(p[p.length - 2] - x) + Math.abs(p[p.length - 1] - y) < 4) return;
		if (p.length < 1200) p.push(x, y);
		paint();
	}
	function up() {
		if (!current) return;
		const st = current;
		current = null;
		strokes = [...strokes, st];
		onstroke?.(st);
	}
</script>

<div class="dc">
	<canvas bind:this={canvas} class:editable onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} style={height ? `max-height:${height}px` : ''}></canvas>
	{#if editable}
		<div class="tools row">
			{#each COLORS as c}<button class="sw" class:on={color === c} style="background:{c}" aria-label="color {c}" onclick={() => (color = c)}></button>{/each}
			<span class="spacer"></span>
			{#each WIDTHS as w}<button class="wd" class:on={width === w} onclick={() => (width = w)} aria-label="brush {w}"><span style="width:{w / 1.5 + 3}px;height:{w / 1.5 + 3}px"></span></button>{/each}
			<button class="btn small ghost" onclick={() => onundo?.()}>↶</button>
			<button class="btn small ghost" onclick={() => onclear?.()}>🗑️</button>
		</div>
	{/if}
</div>

<style>
	.dc { width: 100%; }
	canvas { width: 100%; aspect-ratio: 4 / 3; border-radius: 14px; background: #fffdf7; display: block; touch-action: none; box-shadow: 0 6px 24px #0006; }
	canvas.editable { cursor: crosshair; }
	.tools { margin-top: 0.5rem; flex-wrap: wrap; gap: 0.3rem; }
	.sw { width: 1.9rem; height: 1.9rem; border-radius: 50%; border: 2px solid #fff3; cursor: pointer; }
	.sw.on { border-color: #fff; transform: scale(1.15); }
	.wd { width: 2.2rem; height: 2.2rem; border-radius: 8px; background: var(--panel-2); border: 2px solid transparent; display: grid; place-items: center; cursor: pointer; }
	.wd.on { border-color: var(--accent); }
	.wd span { background: #fff; border-radius: 50%; display: block; }
</style>
