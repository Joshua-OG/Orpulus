import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as Duel } from "./Duel.js";
import { t as HostBar } from "./HostBar.js";
import { t as Err } from "./Err.js";
// src/lib/games/ui/Connect4.svelte
function Connect4($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const myTurn = derived(() => !v().over && v().seats[v().turn] === room.me);
		let hover = -1;
		const full = (c) => v().board[c] !== null;
		$$renderer.push(`<div class="c4">`);
		Duel($$renderer, {
			seats: v().seats,
			turn: v().turn,
			over: v().over,
			winner: v().winner,
			marks: ["🔴", "🟡"],
			tally: v().tally
		});
		$$renderer.push(`<!----> <div class="frame svelte-1wkykqc"${attr_style(`--w:${stringify(v().W)}`)}><div class="arrows svelte-1wkykqc"><!--[-->`);
		const each_array = ensure_array_like(Array(v().W));
		for (let c = 0, $$length = each_array.length; c < $$length; c++) {
			each_array[c];
			$$renderer.push(`<span${attr_class("svelte-1wkykqc", void 0, { "show": myTurn() && hover === c })}>${escape_html(v().turn === 0 ? "🔴" : "🟡")}</span>`);
		}
		$$renderer.push(`<!--]--></div> <div class="board svelte-1wkykqc"><!--[-->`);
		const each_array_1 = ensure_array_like(Array(v().W));
		for (let c = 0, $$length = each_array_1.length; c < $$length; c++) {
			each_array_1[c];
			$$renderer.push(`<button class="col svelte-1wkykqc"${attr("disabled", !myTurn() || full(c) || tv, true)}${attr("aria-label", `Drop in column ${stringify(c + 1)}`)}><!--[-->`);
			const each_array_2 = ensure_array_like(Array(v().H));
			for (let r = 0, $$length = each_array_2.length; r < $$length; r++) {
				var _v$cells;
				each_array_2[r];
				const i = r * v().W + c;
				$$renderer.push(`<span${attr_class("slot svelte-1wkykqc", void 0, {
					"p0": v().board[i] === 0,
					"p1": v().board[i] === 1,
					"last": v().last === i,
					"win": (_v$cells = v().cells) === null || _v$cells === void 0 ? void 0 : _v$cells.includes(i)
				})}></span>`);
			}
			$$renderer.push(`<!--]--></button>`);
		}
		$$renderer.push(`<!--]--></div></div> `);
		if (v().over && v().mySeat >= 0) $$renderer.push(`<!--[0--><div class="center mt"><button class="btn primary">🔁 Rematch</button></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Connect4 as default };

//# sourceMappingURL=Connect4.js.map