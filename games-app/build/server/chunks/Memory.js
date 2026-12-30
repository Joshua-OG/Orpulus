import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as HostBar } from "./HostBar.js";
import { t as Err } from "./Err.js";
// src/lib/games/ui/Memory.svelte
function Memory($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const mine = derived(() => v().turn === room.me);
		const cols = derived(() => v().cards.length <= 16 ? 4 : v().cards.length <= 24 ? 6 : 6);
		$$renderer.push(`<div class="mm"><div class="row between">`);
		if (players().length > 1) {
			$$renderer.push("<!--[0-->");
			PlayerChip($$renderer, {
				id: v().turn,
				extra: mine() ? " — your turn!" : "'s turn"
			});
		} else $$renderer.push(`<!--[-1--><span></span>`);
		$$renderer.push(`<!--]--> <span class="chip">Moves: ${escape_html(v().moves)}</span></div> <div class="board svelte-14l879n"${attr_style(`grid-template-columns: repeat(${stringify(cols())}, 1fr)`)}><!--[-->`);
		const each_array = ensure_array_like(v().cards);
		for (let i = 0, $$length = each_array.length; i < $$length; i++) {
			var _room$player, _c$e;
			let c = each_array[i];
			$$renderer.push(`<button${attr_class("mc svelte-14l879n", void 0, {
				"up": c.e,
				"matched": c.by
			})}${attr_style(c.by ? `border-color:${(_room$player = room.player(c.by)) === null || _room$player === void 0 ? void 0 : _room$player.color}` : "")}${attr("disabled", !mine() || !!c.e || v().open.length >= 2 || tv, true)}><span class="inner svelte-14l879n">${escape_html((_c$e = c.e) !== null && _c$e !== void 0 ? _c$e : "❔")}</span></button>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (v().over) $$renderer.push(`<!--[0--><h2 class="center pop mt">🎉 All pairs found${escape_html(players().length === 1 ? ` in ${v().moves} moves!` : "!")}</h2>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (players().length > 1) {
			$$renderer.push(`<!--[0--><div class="mt2">`);
			Scoreboard($$renderer, {
				scores: v().scores,
				label: "pairs",
				highlight: room.me,
				compact: true
			});
			$$renderer.push(`<!----></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Memory as default };

//# sourceMappingURL=Memory.js.map