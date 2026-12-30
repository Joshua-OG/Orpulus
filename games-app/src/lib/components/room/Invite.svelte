<script>
	import { onMount } from 'svelte';
	import QRCode from 'qrcode';
	import { roomQrUrl } from '#lib/client/roomQrUrl.js';
	let { code, big = false } = $props();
	let qr = $state('');
	let url = $state('');
	let copied = $state(false);
	onMount(async () => {
		url = roomQrUrl(code);
		qr = await QRCode.toDataURL(roomQrUrl(code), { margin: 1, width: big ? 360 : 220, color: { dark: '#140f22', light: '#ffffff' } });
	});
	async function share() {
		if (navigator.share) {
			try {
				await navigator.share({ title: 'Join my game', text: `Join with code ${code}`, url });
				return;
			} catch {}
		}
		copied = (await copyText(url)) ? 'yes' : 'no';
		setTimeout(() => (copied = false), 1800);
	}
	// navigator.clipboard only exists on HTTPS; the LAN site is plain HTTP, so fall back to execCommand.
	async function copyText(text) {
		try {
			if (navigator.clipboard) {
				await navigator.clipboard.writeText(text);
				return true;
			}
		} catch {}
		const ta = document.createElement('textarea');
		ta.value = text;
		ta.setAttribute('readonly', '');
		ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
		document.body.appendChild(ta);
		ta.select();
		let ok = false;
		try {
			ok = document.execCommand('copy');
		} catch {}
		ta.remove();
		return ok;
	}
</script>

<div class="inv" class:big>
	{#if qr}<img src={qr} alt="QR code to join" />{/if}
	<div class="txt">
		<div class="muted small">Join at <b>{url.replace(/^https?:\/\//, '').replace(/\/r\/.*/, '')}/join</b> with code</div>
		<div class="code" aria-label={code}>{#each code.split('') as ch, i}<span style="--k:{i}">{ch}</span>{/each}</div>
		{#if !big}<button class="btn small" onclick={share}>{copied === 'yes' ? '✅ Copied' : copied === 'no' ? `📋 ${url}` : '🔗 Share link'}</button>{/if}
	</div>
</div>

<style>
	.inv { display: flex; flex-wrap: wrap; justify-content: center; gap: 1rem; align-items: center; }
	img { border-radius: 14px; width: 120px; height: 120px; background: white; animation: pop 0.5s var(--spring); box-shadow: 0 0 0 4px rgba(167, 139, 250, 0.25); }
	.big img { width: min(260px, 60vw); height: min(260px, 60vw); animation: pop 0.6s var(--spring), qr-glow 3s ease-in-out infinite 0.6s; }
	@keyframes qr-glow { 0%, 100% { box-shadow: 0 0 0 6px rgba(167, 139, 250, 0.25), 0 0 40px -10px rgba(244, 114, 182, 0.5); } 50% { box-shadow: 0 0 0 10px rgba(167, 139, 250, 0.35), 0 0 70px -10px rgba(244, 114, 182, 0.8); } }
	.code { font-family: var(--display); font-size: 2.6rem; font-weight: 700; letter-spacing: 0.15em; line-height: 1.1; }
	/* Gradient per letter (background-clip on the parent wouldn't survive the per-letter transforms). */
	.code span { display: inline-block; background: var(--grad); -webkit-background-clip: text; background-clip: text; color: transparent; animation: pop 0.45s var(--spring) backwards; animation-delay: calc(var(--k) * 70ms); }
	.big .code { font-size: clamp(3.5rem, 8vw, 6rem); }
	/* On the TV the code gently waves so people can spot it across the room. */
	.big .code span { animation: pop 0.45s var(--spring) backwards, wave 2.4s ease-in-out infinite; animation-delay: calc(var(--k) * 70ms), calc(var(--k) * 150ms); }
	@keyframes wave { 0%, 100% { transform: translateY(0); } 25% { transform: translateY(-10%); } }
	.big { flex-direction: column; text-align: center; }
	.big .muted { font-size: 1.4rem; }
</style>

