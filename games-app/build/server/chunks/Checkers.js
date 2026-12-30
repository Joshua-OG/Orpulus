import { At as escape_html, St as attr, i as derived, l as stringify, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as Duel } from "./Duel.js";
import { t as HostBar } from "./HostBar.js";
import { t as Err } from "./Err.js";
// src/lib/games/ui/Checkers.svelte
function Checkers($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		let sel = null;
		const flip = derived(() => v().mySeat === 1);
		const order = derived(() => flip() ? [...Array(64).keys()].reverse() : [...Array(64).keys()]);
		const froms = derived(() => new Set(v().legal.map((m) => m.from)));
		const targets = derived(() => /* @__PURE__ */ new Set());
		const mustJump = derived(() => v().legal.some((m) => m.cap !== null && m.cap !== void 0));
		$$renderer.push(`<div class="ck">`);
		Duel($$renderer, {
			seats: v().seats,
			turn: v().turn,
			over: v().over,
			winner: v().winner,
			marks: ["🔴", "⚫"]
		});
		$$renderer.push(`<!----> <div class="row center-row small muted svelte-1sp2sz6"><span>🔴 ${escape_html(v().counts[0])} pieces</span><span>⚫ ${escape_html(v().counts[1])} pieces</span> `);
		if (mustJump() && v().mySeat === v().turn) $$renderer.push(`<!--[0--><span class="chip warn svelte-1sp2sz6">Capture available — you must jump!</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <div class="board svelte-1sp2sz6"><!--[-->`);
		const each_array = ensure_array_like(order());
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let i = each_array[$$index];
			const r = Math.floor(i / 8);
			const c = i % 8;
			const p = v().board[i];
			$$renderer.push(`<button${attr_class("sq svelte-1sp2sz6", void 0, {
				"dark": (r + c) % 2 === 1,
				"sel": sel === i,
				"can": froms().has(i),
				"tgt": targets().has(i),
				"last": v().last && (v().last.from === i || v().last.to === i)
			})}${attr("disabled", (r + c) % 2 === 0, true)}>`);
			if (p) $$renderer.push(`<!--[0--><span${attr_class(`pc s${stringify(p.s)}`, "svelte-1sp2sz6", { "king": p.k })}>${escape_html(p.k ? "👑" : "")}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (targets().has(i)) $$renderer.push(`<!--[0--><span class="dot svelte-1sp2sz6"></span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></button>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (!v().over && v().mySeat >= 0) $$renderer.push(`<!--[0--><div class="center mt"><button class="btn small ghost">🏳️ Resign</button></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Checkers as default };

//# sourceMappingURL=Checkers.js.map