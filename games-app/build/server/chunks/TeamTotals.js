import { At as escape_html, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { a as teamStandings } from "./teams.js";
import { t as Num } from "./Num.js";
// src/lib/games/ui/common/TeamTotals.svelte
function TeamTotals($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { scores = {}, big = false } = $$props;
		const count = derived(() => {
			var _room$data;
			return ((_room$data = room.data) === null || _room$data === void 0 ? void 0 : _room$data.teamCount) || 0;
		});
		const rows = derived(() => {
			var _room$data2;
			if (!count()) return [];
			const teamOf = Object.fromEntries((((_room$data2 = room.data) === null || _room$data2 === void 0 ? void 0 : _room$data2.players) || []).filter((p) => p.team != null).map((p) => [p.id, p.team]));
			return teamStandings(Object.entries(scores).map(([playerId, score]) => ({
				playerId,
				score
			})), teamOf, count());
		});
		if (rows().length) {
			$$renderer.push(`<!--[0--><div${attr_class("tt svelte-7gwl12", void 0, { "big": big })}><!--[-->`);
			const each_array = ensure_array_like(rows());
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				let t = each_array[i];
				$$renderer.push(`<div${attr_class("t svelte-7gwl12", void 0, { "lead": i === 0 && t.score > 0 })}${attr_style(`--c:${stringify(t.color)}`)}><span class="e svelte-7gwl12">${escape_html(t.emoji)}</span><span class="n svelte-7gwl12">${escape_html(t.name)}</span><b class="svelte-7gwl12">`);
				Num($$renderer, { value: t.score });
				$$renderer.push(`<!----></b></div>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { TeamTotals as t };

//# sourceMappingURL=TeamTotals.js.map