import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Die } from "./Die.js";
import { t as HostBar } from "./HostBar.js";
import { t as Err } from "./Err.js";
// src/lib/games/ui/Ludo.svelte
function Ludo($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const TRACK = [];
		const seg = (r0, c0, dr, dc, n) => {
			for (let k = 0; k < n; k++) TRACK.push([r0 + dr * k, c0 + dc * k]);
		};
		seg(6, 1, 0, 1, 5);
		seg(5, 6, -1, 0, 6);
		seg(0, 7, 0, 1, 2);
		seg(1, 8, 1, 0, 5);
		seg(6, 9, 0, 1, 6);
		seg(7, 14, 1, 0, 2);
		seg(8, 13, 0, -1, 5);
		seg(9, 8, 1, 0, 6);
		seg(14, 7, 0, -1, 2);
		seg(13, 6, -1, 0, 5);
		seg(8, 5, 0, -1, 6);
		seg(7, 0, -1, 0, 2);
		const HOMECOL = [
			(k) => [7, 1 + k],
			(k) => [1 + k, 7],
			(k) => [7, 13 - k],
			(k) => [13 - k, 7]
		];
		const YARD = [
			[1, 1],
			[1, 10],
			[10, 10],
			[10, 1]
		];
		const HEX = {
			red: "#ef4444",
			green: "#22c55e",
			yellow: "#eab308",
			blue: "#3b82f6"
		};
		const CORNER_C = [
			"red",
			"green",
			"yellow",
			"blue"
		];
		function cellOf(c, prog, t) {
			if (prog === -1) {
				const [r0, c0] = YARD[c];
				return [r0 + 1 + (t >> 1) * 2, c0 + 1 + (t & 1) * 2];
			}
			if (prog >= 56) return [7, 7];
			if (prog >= 51) return HOMECOL[c](prog - 51);
			return TRACK[(c * 13 + prog) % 52];
		}
		const tokens = derived(() => {
			const out = [];
			const stack = {};
			v().seats.forEach((s, si) => v().tokens[si].forEach((prog, t) => {
				var _stack$key;
				const [r, c] = cellOf(s.c, prog, t);
				const key = r + "," + c;
				const k = stack[key] = ((_stack$key = stack[key]) !== null && _stack$key !== void 0 ? _stack$key : -1) + 1;
				out.push({
					si,
					t,
					r,
					c,
					k,
					color: s.color,
					prog,
					can: v().phase === "move" && v().turn === si && v().movable.includes(t)
				});
			}));
			return out;
		});
		const cur = derived(() => v().seats[v().turn]);
		const myTurn = derived(() => !v().over && (cur().id === room.me || room.isHost && !room.player(cur().id)));
		const safeCells = derived(() => new Set(v().safe.map((i) => TRACK[i].join(","))));
		const startCells = new Set([
			0,
			13,
			26,
			39
		].map((i) => TRACK[i].join(",")));
		const homeCells = /* @__PURE__ */ new Map();
		for (let c = 0; c < 4; c++) for (let k = 0; k < 5; k++) homeCells.set(HOMECOL[c](k).join(","), CORNER_C[c]);
		const startColor = (key) => CORNER_C[[
			0,
			13,
			26,
			39
		].findIndex((i) => TRACK[i].join(",") === key)];
		const trackSet = new Set(TRACK.map((x) => x.join(",")));
		$$renderer.push(`<div class="ludo svelte-13juvlo"><div class="players svelte-13juvlo"><!--[-->`);
		const each_array = ensure_array_like(v().seats);
		for (let i = 0, $$length = each_array.length; i < $$length; i++) {
			let s = each_array[i];
			$$renderer.push(`<div${attr_class("pl svelte-13juvlo", void 0, { "active": !v().over && v().turn === i })}${attr_style(`--c:${stringify(HEX[s.color])}`)}>`);
			PlayerChip($$renderer, {
				id: s.id,
				size: "sm"
			});
			$$renderer.push(`<!----> <span class="small svelte-13juvlo">${escape_html(v().tokens[i].filter((x) => x >= 56).length)}/4 home${escape_html(v().finished.includes(i) ? ` · #${v().finished.indexOf(i) + 1} 🏅` : "")}</span></div>`);
		}
		$$renderer.push(`<!--]--></div> <div class="wrap svelte-13juvlo"><div class="board svelte-13juvlo"><!--[-->`);
		const each_array_1 = ensure_array_like(Array(225));
		for (let idx = 0, $$length = each_array_1.length; idx < $$length; idx++) {
			each_array_1[idx];
			const r = Math.floor(idx / 15);
			const c = idx % 15;
			const key = r + "," + c;
			if (trackSet.has(key) || homeCells.has(key)) {
				$$renderer.push(`<!--[0--><div class="sq svelte-13juvlo"${attr_style(`grid-row:${stringify(r + 1)};grid-column:${stringify(c + 1)};${homeCells.has(key) ? `background:${HEX[homeCells.get(key)]}aa` : startCells.has(key) ? `background:${HEX[startColor(key)]}cc` : ""}`)}>`);
				if (safeCells().has(key) && !startCells.has(key)) $$renderer.push(`<!--[0-->⭐`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--> <!--[-->`);
		const each_array_2 = ensure_array_like(YARD);
		for (let ci = 0, $$length = each_array_2.length; ci < $$length; ci++) {
			let [r0, c0] = each_array_2[ci];
			$$renderer.push(`<div class="yard svelte-13juvlo"${attr_style(`grid-row:${stringify(r0)}/span 6;grid-column:${stringify(c0)}/span 6;--c:${stringify(HEX[CORNER_C[ci]])}`)}><div class="inner svelte-13juvlo"></div></div>`);
		}
		$$renderer.push(`<!--]--> <div class="hub svelte-13juvlo" style="grid-row:7/span 3;grid-column:7/span 3"></div> <!--[-->`);
		const each_array_3 = ensure_array_like(tokens());
		for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
			let tk = each_array_3[$$index_3];
			$$renderer.push(`<button${attr_class("tok svelte-13juvlo", void 0, {
				"can": tk.can && myTurn(),
				"home": tk.prog >= 56
			})}${attr_style(`--c:${stringify(HEX[tk.color])};top:calc(${stringify(tk.r)} * 100% / 15 + ${stringify(tk.k * 6)}%/15);left:calc(${stringify(tk.c)} * 100% / 15 + ${stringify(tk.k * 10)}%/15)`)}${attr("disabled", !(tk.can && myTurn()) || tv, true)}${attr("aria-label", `token ${stringify(tk.t + 1)}`)}></button>`);
		}
		$$renderer.push(`<!--]--></div></div> <div class="controls center svelte-13juvlo">`);
		if (v().over) $$renderer.push(`<!--[0--><h2 class="svelte-13juvlo">🏁 Game over</h2>`);
		else {
			var _v$die;
			$$renderer.push(`<!--[-1--><div class="row center-row svelte-13juvlo">`);
			Die($$renderer, {
				value: (_v$die = v().die) !== null && _v$die !== void 0 ? _v$die : 1,
				rollKey: v().rolls,
				color: HEX[cur().color]
			});
			$$renderer.push(`<!----> <div class="svelte-13juvlo">`);
			PlayerChip($$renderer, {
				id: cur().id,
				extra: myTurn() ? " — your turn" : "'s turn"
			});
			$$renderer.push(`<!----> <div class="mt-s svelte-13juvlo">`);
			if (myTurn() && v().phase === "roll") $$renderer.push(`<!--[0--><button class="btn primary large svelte-13juvlo">🎲 Roll</button>`);
			else if (myTurn()) $$renderer.push(`<!--[1--><span class="chip svelte-13juvlo">Tap a glowing token to move ${escape_html(v().die)}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div></div></div>`);
		}
		$$renderer.push(`<!--]--> <!--[-->`);
		const each_array_4 = ensure_array_like(v().log);
		for (let i = 0, $$length = each_array_4.length; i < $$length; i++) {
			let l = each_array_4[i];
			$$renderer.push(`<div${attr_class("small svelte-13juvlo", void 0, { "muted": i > 0 })}>${escape_html(l)}</div>`);
		}
		$$renderer.push(`<!--]--> <p class="dim small mt svelte-13juvlo">Roll a 6 to leave the yard · 6s, captures and reaching home earn another roll · ⭐ squares are safe</p></div> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Ludo as default };

//# sourceMappingURL=Ludo.js.map