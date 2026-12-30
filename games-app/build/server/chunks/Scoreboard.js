import { At as escape_html, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Num } from "./Num.js";
import { t as TeamTotals } from "./TeamTotals.js";
import { t as page } from "./state.js";
// src/lib/games/ui/common/Scoreboard.svelte
function Scoreboard($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var _page$route$id;
		let { scores = {}, label = "pts", highlight = null, compact = false, lowWins = false } = $$props;
		const rows = derived(() => Object.entries(scores).sort((a, b) => lowWins ? a[1] - b[1] : b[1] - a[1]));
		if (!lowWins && !((_page$route$id = page.route.id) === null || _page$route$id === void 0 ? void 0 : _page$route$id.endsWith("/tv"))) {
			$$renderer.push("<!--[0-->");
			TeamTotals($$renderer, { scores });
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div${attr_class("sb svelte-18lapnm", void 0, { "compact": compact })}><!--[-->`);
		const each_array = ensure_array_like(rows());
		for (let i = 0, $$length = each_array.length; i < $$length; i++) {
			let [id, s] = each_array[i];
			$$renderer.push(`<div${attr_class("r svelte-18lapnm", void 0, {
				"hl": highlight === id,
				"lead": i === 0 && s !== 0
			})}><span class="rank svelte-18lapnm">`);
			if (i === 0 && s !== 0) $$renderer.push(`<!--[0--><span class="crown svelte-18lapnm">👑</span>`);
			else $$renderer.push(`<!--[-1-->${escape_html(i + 1)}`);
			$$renderer.push(`<!--]--></span> `);
			PlayerChip($$renderer, {
				id,
				size: "sm"
			});
			$$renderer.push(`<!----> <span class="spacer svelte-18lapnm"></span> <b class="svelte-18lapnm">`);
			Num($$renderer, { value: s });
			$$renderer.push(`<!----></b><span class="dim small svelte-18lapnm">${escape_html(label)}</span></div>`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}
export { Scoreboard as t };

//# sourceMappingURL=Scoreboard.js.map