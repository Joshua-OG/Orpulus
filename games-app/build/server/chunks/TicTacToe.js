import { At as escape_html, St as attr, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as Duel } from "./Duel.js";
import { t as HostBar } from "./HostBar.js";
import { t as Err } from "./Err.js";
// src/lib/games/ui/TicTacToe.svelte
function TicTacToe($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const MARK = ["❌", "⭕"];
		const myTurn = derived(() => !v().over && v().seats[v().turn] === room.me);
		$$renderer.push(`<div class="ttt">`);
		Duel($$renderer, {
			seats: v().seats,
			turn: v().turn,
			over: v().over,
			winner: v().winner,
			marks: MARK,
			tally: v().tally
		});
		$$renderer.push(`<!----> <div class="grid3 svelte-1vuxa6i"><!--[-->`);
		const each_array = ensure_array_like(v().board);
		for (let i = 0, $$length = each_array.length; i < $$length; i++) {
			var _v$line;
			let cell = each_array[i];
			$$renderer.push(`<button${attr_class("cell svelte-1vuxa6i", void 0, {
				"win": (_v$line = v().line) === null || _v$line === void 0 ? void 0 : _v$line.includes(i),
				"last": v().last === i
			})}${attr("disabled", !myTurn() || cell !== null || tv, true)}>`);
			if (cell !== null) $$renderer.push(`<!--[0--><span class="pop">${escape_html(MARK[cell])}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></button>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (v().over && v().mySeat >= 0) $$renderer.push(`<!--[0--><div class="center mt"><button class="btn primary">🔁 Rematch (swap sides)</button></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { TicTacToe as default };

//# sourceMappingURL=TicTacToe.js.map