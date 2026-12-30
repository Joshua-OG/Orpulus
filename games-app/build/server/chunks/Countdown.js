import { At as escape_html, i as derived, l as stringify, n as attr_style, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as onDestroy } from "./index-server.js";
// src/lib/games/ui/common/Countdown.svelte
function Countdown($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { deadline, total = 0, size = "md" } = $$props;
		let left = 0;
		const tick = () => left = deadline ? Math.max(0, deadline - room.serverNow()) : 0;
		const iv = setInterval(tick, 200);
		onDestroy(() => clearInterval(iv));
		const secs = derived(() => Math.ceil(left / 1e3));
		const pct = derived(() => total ? Math.min(100, left / (total * 1e3) * 100) : 100);
		if (deadline) {
			$$renderer.push(`<!--[0--><div${attr_class(`cd ${stringify(size)}`, "svelte-14hu4hl", {
				"low": secs() <= 5 && secs() > 0,
				"out": secs() === 0
			})}><!---->`);
			$$renderer.push(`<span class="num svelte-14hu4hl">${escape_html(secs())}</span>`);
			$$renderer.push(`<!----> `);
			if (total) $$renderer.push(`<!--[0--><div class="bar svelte-14hu4hl"><div${attr_style(`transform:scaleX(${stringify(pct() / 100)})`)} class="svelte-14hu4hl"></div></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { Countdown as t };

//# sourceMappingURL=Countdown.js.map