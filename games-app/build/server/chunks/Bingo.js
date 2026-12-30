import { At as escape_html, St as attr, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Bingo.svelte
function Bingo($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		$$renderer.push(`<div class="bg">`);
		if (v().mode === "call") {
			$$renderer.push(`<!--[0--><div class="caller center svelte-1pqifql"><div class="dim small">Last call (${escape_html(v().called.length)})</div> <!---->`);
			var _v$last;
			$$renderer.push(`<div class="ball pop svelte-1pqifql">${escape_html((_v$last = v().last) !== null && _v$last !== void 0 ? _v$last : "…")}</div>`);
			$$renderer.push(`<!----> <div class="recent svelte-1pqifql"><!--[-->`);
			const each_array = ensure_array_like(v().called.slice(-12, -1).reverse());
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let c = each_array[$$index];
				$$renderer.push(`<span>${escape_html(c)}</span>`);
			}
			$$renderer.push(`<!--]--></div></div>`);
		} else $$renderer.push(`<!--[-1--><p class="center muted">Find someone who matches each square. Tap a square and type their name. One person per square!</p>`);
		$$renderer.push(`<!--]--> `);
		if (v().winners.length) $$renderer.push(`<!--[0--><div class="alert center pop">🎉 BINGO! ${escape_html(v().winners.map(nameOf).join(", "))}</div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().card && !tv) {
			$$renderer.push(`<!--[0--><div${attr_class("card svelte-1pqifql", void 0, { "human": v().mode === "self" })}><!--[-->`);
			const each_array_1 = ensure_array_like(v().card);
			for (let i = 0, $$length = each_array_1.length; i < $$length; i++) {
				var _v$myLine;
				let c = each_array_1[i];
				$$renderer.push(`<button${attr_class("cell svelte-1pqifql", void 0, {
					"marked": v().marks[i] || i === 12,
					"line": (_v$myLine = v().myLine) === null || _v$myLine === void 0 ? void 0 : _v$myLine.includes(i),
					"called": v().mode === "call" && v().called.includes(c) && !v().marks[i]
				})}><span>${escape_html(i === 12 ? "⭐ FREE" : c)}</span> `);
				if (v().names[i]) $$renderer.push(`<!--[0--><small class="svelte-1pqifql">${escape_html(v().names[i])}</small>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></button>`);
			}
			$$renderer.push(`<!--]--></div> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="center mt"><button class="btn primary xl"${attr("disabled", v().winners.includes(room.me), true)}>🎉 BINGO!</button></div>`);
		} else if (tv) {
			$$renderer.push(`<!--[1--><div class="row mt" style="justify-content:center"><!--[-->`);
			const each_array_3 = ensure_array_like(players());
			for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
				let p = each_array_3[$$index_3];
				$$renderer.push(`<span class="chip">`);
				PlayerChip($$renderer, {
					id: p.id,
					size: "sm"
				});
				$$renderer.push(`<!----> ${escape_html(v().markCounts[p.id] || 0)}/24</span>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (room.isHost && v().mode === "call") $$renderer.push(`<!--[0--><div class="center mt"><button class="btn small ghost">${escape_html(v().phase === "paused" ? "▶ Resume calling" : "⏸ Pause calling")}</button></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Bingo as default };

//# sourceMappingURL=Bingo.js.map