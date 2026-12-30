// "✨ Effects" switch (themed backgrounds, intros, bursts), saved per device.
// Off automatically when the device asks for reduced motion.
const KEY = 'gjl_fx';
const browser = typeof window !== 'undefined';

function initial() {
	if (!browser) return true;
	try {
		const v = localStorage.getItem(KEY);
		if (v) return v !== 'off';
	} catch {}
	return !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const effects = $state({ on: initial() });

// Mirrored on <html data-fx> so plain-JS effects (confetti) can check it too.
function mark() {
	if (browser) document.documentElement.dataset.fx = effects.on ? 'on' : 'off';
}
mark();

export function setEffects(on) {
	effects.on = !!on;
	mark();
	try {
		localStorage.setItem(KEY, on ? 'on' : 'off');
	} catch {}
}
