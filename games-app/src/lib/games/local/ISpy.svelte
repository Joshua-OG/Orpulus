<script>
	import { onDestroy } from 'svelte';
	import { reportPlay } from '#lib/client/api.js';
	let { game } = $props();

	const TARGETS = [['Tomato red', [220, 40, 40]], ['Sunny yellow', [245, 210, 40]], ['Leaf green', [60, 160, 60]], ['Sky blue', [80, 160, 230]], ['Grape purple', [120, 60, 160]], ['Orange', [240, 130, 30]], ['Bubblegum pink', [240, 120, 180]], ['Chocolate brown', [110, 70, 40]], ['Snow white', [240, 240, 240]], ['Midnight black', [20, 20, 25]], ['Teal', [20, 150, 150]], ['Lime', [170, 220, 50]], ['Navy', [30, 40, 110]], ['Grey', [128, 128, 128]]];
	let players = $state(['Player 1']);
	let rounds = $state(5);
	let phase = $state('setup'); // setup | aim | result | done
	let turn = $state(0);
	let round = $state(1);
	let target = $state(TARGETS[0]);
	let scores = $state([]);
	let last = $state(null); // { rgb, pts }
	let video = $state();
	let stream;
	let err = $state('');
	onDestroy(stopCam);

	async function startCam() {
		err = '';
		try {
			stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
			video.srcObject = stream; await video.play();
		} catch (e) { err = 'Camera unavailable — you can upload a photo instead. (Camera needs HTTPS or localhost.)'; }
	}
	function stopCam() { stream?.getTracks().forEach((t) => t.stop()); stream = null; }
	function begin() { scores = players.map(() => 0); turn = 0; round = 1; newTarget(); phase = 'aim'; setTimeout(startCam, 50); }
	function newTarget() { target = TARGETS[Math.floor(Math.random() * TARGETS.length)]; }
	function sample(src, w, h) {
		const c = document.createElement('canvas'); c.width = 60; c.height = 60;
		const ctx = c.getContext('2d');
		const s = Math.min(w, h) * 0.3;
		ctx.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 60, 60);
		const d = ctx.getImageData(0, 0, 60, 60).data;
		let r = 0, g = 0, b = 0;
		for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
		const n = d.length / 4;
		return [r / n, g / n, b / n].map(Math.round);
	}
	function judge(rgb) {
		const [r1, g1, b1] = rgb, [r2, g2, b2] = target[1];
		const rm = (r1 + r2) / 2;
		const dist = Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2);
		const pts = Math.max(0, Math.round(100 - dist / 4.5));
		scores[turn] += pts;
		last = { rgb, pts };
		phase = 'result';
		navigator.vibrate?.(pts > 70 ? [50, 50, 50] : 60);
	}
	function snap() { if (video?.videoWidth) judge(sample(video, video.videoWidth, video.videoHeight)); }
	function upload(e) {
		const f = e.currentTarget.files?.[0]; if (!f) return;
		const img = new Image(); img.onload = () => judge(sample(img, img.width, img.height)); img.src = URL.createObjectURL(f);
	}
	function next() {
		if (turn < players.length - 1) turn++;
		else { turn = 0; round++; newTarget(); }
		if (round > rounds) { phase = 'done'; stopCam(); reportPlay(game.id, Math.max(...scores)); return; }
		phase = 'aim';
	}
	const css = (c) => `rgb(${c.join(',')})`;
	const verdict = (p) => (p >= 90 ? '🎯 Perfect match!' : p >= 75 ? '🔥 So close!' : p >= 50 ? '👍 Not bad' : p >= 25 ? '🤔 Kind of…' : '😂 Not even close');
</script>

<div class="narrow center">
	{#if phase === 'setup'}
		<div class="panel stack">
			<h2>📷 I Spy Colours</h2>
			<p class="muted">A colour appears — race to find something that matches and point the camera's centre at it.</p>
			{#each players as p, i}<div class="row"><input bind:value={players[i]} maxlength="16" />{#if players.length > 1}<button class="btn small ghost" onclick={() => players.splice(i, 1)}>✕</button>{/if}</div>{/each}
			{#if players.length < 6}<button class="btn small" onclick={() => players.push(`Player ${players.length + 1}`)}>+ Add player</button>{/if}
			<div class="row" style="justify-content:center"><span class="small">Rounds</span>{#each [3, 5, 8] as r}<button class="chip" class:active={rounds === r} onclick={() => (rounds = r)}>{r}</button>{/each}</div>
			<button class="btn primary large" onclick={begin}>Start</button>
		</div>
	{:else if phase === 'done'}
		<div class="panel pad-lg pop">
			<h2>🏆 Results</h2>
			{#each players.map((p, i) => [p, scores[i]]).sort((a, b) => b[1] - a[1]) as [p, s], i}<div class="big">{['🥇', '🥈', '🥉'][i] ?? '•'} {p}: <b>{s}</b></div>{/each}
			<button class="btn primary mt" onclick={() => (phase = 'setup')}>Play again</button>
		</div>
	{:else}
		<div class="row between"><span class="chip">Round {round}/{rounds}</span>{#if players.length > 1}<span class="chip">👤 {players[turn]}</span>{/if}<span class="chip">⭐ {scores[turn]}</span></div>
		<div class="target" style="background:{css(target[1])}"><span>Find: <b>{target[0]}</b></span></div>
		<div class="cam">
			<video bind:this={video} playsinline muted class:hide={phase === 'result'}></video>
			<div class="reticle"></div>
			{#if phase === 'result'}
				<div class="res pop"><div class="swatches"><span style="background:{css(target[1])}">target</span><span style="background:{css(last.rgb)}">yours</span></div><h2>{verdict(last.pts)}</h2><div class="huge">+{last.pts}</div></div>
			{/if}
		</div>
		{#if err}<p class="small muted">{err}</p>{/if}
		<div class="row mt" style="justify-content:center">
			{#if phase === 'aim'}
				<button class="btn primary xl" onclick={snap} disabled={!!err}>📸 Snap</button>
				<label class="btn">🖼️ Upload<input type="file" accept="image/*" capture="environment" hidden onchange={upload} /></label>
			{:else}<button class="btn primary large" onclick={next}>Next →</button>{/if}
		</div>
	{/if}
</div>

<style>
	.target { margin: 0.8rem 0; padding: 1.2rem; border-radius: 16px; font-size: 1.4rem; border: 3px solid #fff4; }
	.target span { background: #000a; padding: 0.3rem 0.8rem; border-radius: 999px; }
	.cam { position: relative; aspect-ratio: 3 / 4; max-height: 55vh; margin: 0 auto; border-radius: 16px; overflow: hidden; background: #000; }
	video { width: 100%; height: 100%; object-fit: cover; }
	.hide { opacity: 0.25; }
	.reticle { position: absolute; left: 50%; top: 50%; width: 30%; aspect-ratio: 1; transform: translate(-50%, -50%); border: 3px dashed #fff; border-radius: 12px; pointer-events: none; }
	.res { position: absolute; inset: 0; display: grid; place-content: center; background: #000a; }
	.swatches { display: flex; gap: 0.6rem; justify-content: center; }
	.swatches span { width: 5rem; height: 5rem; border-radius: 12px; display: grid; place-items: end center; font-size: 0.7rem; padding-bottom: 0.2rem; border: 2px solid #fff6; text-shadow: 0 1px 2px #000; }
</style>
