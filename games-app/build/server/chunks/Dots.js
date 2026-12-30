import { At as escape_html, St as attr, i as derived, l as stringify, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as HostBar } from "./HostBar.js";
import { t as Err } from "./Err.js";
// src/lib/games/ui/Dots.svelte
function Dots($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const mine = derived(() => !v().over && v().turn === room.me);
		const col = (id) => {
			var _room$player$color, _room$player;
			return (_room$player$color = (_room$player = room.player(id)) === null || _room$player === void 0 ? void 0 : _room$player.color) !== null && _room$player$color !== void 0 ? _room$player$color : "#888";
		};
		const S = 60;
		const P = 14;
		const size = derived(() => v().n * S + 28);
		const isLast = (k, r, c) => v().last && v().last.kind === k && v().last.r === r && v().last.c === c;
		$$renderer.push(`<div class="db"><div class="center">`);
		if (v().over) $$renderer.push(`<!--[0--><h2 class="pop">🎉 Board complete!</h2>`);
		else {
			$$renderer.push("<!--[-1-->");
			PlayerChip($$renderer, {
				id: v().turn,
				extra: mine() ? " — your turn! Close a box to go again" : "'s turn"
			});
		}
		$$renderer.push(`<!--]--></div> <svg${attr("viewBox", `0 0 ${stringify(size())} ${stringify(size())}`)} class="board svelte-v68xdi"><!--[-->`);
		const each_array = ensure_array_like(v().boxes);
		for (let r = 0, $$length = each_array.length; r < $$length; r++) {
			let row = each_array[r];
			$$renderer.push(`<!--[-->`);
			const each_array_1 = ensure_array_like(row);
			for (let c = 0, $$length = each_array_1.length; c < $$length; c++) {
				let b = each_array_1[c];
				if (b) {
					var _room$player$avatar, _room$player2;
					$$renderer.push(`<!--[0--><rect${attr("x", P + c * S + 4)}${attr("y", P + r * S + 4)}${attr("width", 52)}${attr("height", 52)} rx="8"${attr("fill", col(b))} opacity="0.45" class="pop"></rect><text${attr("x", P + c * S + S / 2)}${attr("y", P + r * S + S / 2 + 7)} text-anchor="middle" font-size="22">${escape_html((_room$player$avatar = (_room$player2 = room.player(b)) === null || _room$player2 === void 0 ? void 0 : _room$player2.avatar) !== null && _room$player$avatar !== void 0 ? _room$player$avatar : "•")}</text>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--><!--[-->`);
		const each_array_2 = ensure_array_like(v().h);
		for (let r = 0, $$length = each_array_2.length; r < $$length; r++) {
			let row = each_array_2[r];
			$$renderer.push(`<!--[-->`);
			const each_array_3 = ensure_array_like(row);
			for (let c = 0, $$length = each_array_3.length; c < $$length; c++) {
				let owner = each_array_3[c];
				$$renderer.push(`<line${attr("x1", P + c * S)}${attr("y1", P + r * S)}${attr("x2", P + (c + 1) * S)}${attr("y2", P + r * S)}${attr_class("ln svelte-v68xdi", void 0, {
					"set": owner,
					"last": isLast("h", r, c)
				})}${attr("stroke", owner ? col(owner) : void 0)}></line>`);
				if (!owner) $$renderer.push(`<!--[0--><rect role="button" tabindex="-1" aria-label="line"${attr("x", P + c * S + 8)}${attr("y", P + r * S - 12)}${attr("width", 44)} height="24"${attr_class("hit svelte-v68xdi", void 0, { "on": mine() })}></rect>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--><!--[-->`);
		const each_array_4 = ensure_array_like(v().v);
		for (let r = 0, $$length = each_array_4.length; r < $$length; r++) {
			let row = each_array_4[r];
			$$renderer.push(`<!--[-->`);
			const each_array_5 = ensure_array_like(row);
			for (let c = 0, $$length = each_array_5.length; c < $$length; c++) {
				let owner = each_array_5[c];
				$$renderer.push(`<line${attr("x1", P + c * S)}${attr("y1", P + r * S)}${attr("x2", P + c * S)}${attr("y2", P + (r + 1) * S)}${attr_class("ln svelte-v68xdi", void 0, {
					"set": owner,
					"last": isLast("v", r, c)
				})}${attr("stroke", owner ? col(owner) : void 0)}></line>`);
				if (!owner) $$renderer.push(`<!--[0--><rect role="button" tabindex="-1" aria-label="line"${attr("x", P + c * S - 12)}${attr("y", P + r * S + 8)} width="24"${attr("height", 44)}${attr_class("hit svelte-v68xdi", void 0, { "on": mine() })}></rect>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--><!--[-->`);
		const each_array_6 = ensure_array_like(Array(v().n + 1));
		for (let r = 0, $$length = each_array_6.length; r < $$length; r++) {
			each_array_6[r];
			$$renderer.push(`<!--[-->`);
			const each_array_7 = ensure_array_like(Array(v().n + 1));
			for (let c = 0, $$length = each_array_7.length; c < $$length; c++) {
				each_array_7[c];
				$$renderer.push(`<circle${attr("cx", P + c * S)}${attr("cy", P + r * S)} r="6" fill="#e5e7eb"></circle>`);
			}
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></svg> <div class="mt">`);
		Scoreboard($$renderer, {
			scores: v().scores,
			label: "boxes",
			highlight: room.me,
			compact: true
		});
		$$renderer.push(`<!----></div> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Dots as default };

//# sourceMappingURL=Dots.js.map