import { At as escape_html } from "./server2.js";
import { r as room } from "./room.svelte.js";
import "./Err.js";
// src/lib/games/ui/common/HostBar.svelte
function HostBar($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { label = "🏁 End & show results", children = null, action = "end" } = $$props;
		if (room.isHost) {
			$$renderer.push(`<!--[0--><div class="hostbar row svelte-zco4z5"><span class="dim small">Host</span> `);
			if (children) {
				$$renderer.push("<!--[0-->");
				children($$renderer);
				$$renderer.push(`<!---->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <button class="btn small ghost">${escape_html(label)}</button></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { HostBar as t };

//# sourceMappingURL=HostBar.js.map