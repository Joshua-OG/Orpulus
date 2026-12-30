import { At as escape_html, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
// src/lib/games/ui/common/Duel.svelte
function Duel($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { seats, turn, over = false, winner = null, marks = ["", ""], tally = null } = $$props;
		$$renderer.push(`<div class="duel svelte-uq9ip6"><!--[-->`);
		const each_array = ensure_array_like(seats);
		for (let i = 0, $$length = each_array.length; i < $$length; i++) {
			let id = each_array[i];
			$$renderer.push(`<div${attr_class("side svelte-uq9ip6", void 0, {
				"active": !over && turn === i,
				"won": over && winner === i
			})}><span class="mark svelte-uq9ip6">${escape_html(marks[i])}</span> `);
			PlayerChip($$renderer, { id });
			$$renderer.push(`<!----> `);
			if (tally) $$renderer.push(`<!--[0--><span class="tally svelte-uq9ip6">${escape_html(tally[i])}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			if (i === 0) $$renderer.push(`<!--[0--><div class="vs svelte-uq9ip6">${escape_html(tally ? `· ${tally.draw} draw${tally.draw === 1 ? "" : "s"} ·` : "vs")}</div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></div> <div class="status center svelte-uq9ip6">`);
		if (over) {
			$$renderer.push("<!--[0-->");
			if (winner === null) $$renderer.push(`<!--[0--><strong class="svelte-uq9ip6">🤝 It's a draw!</strong>`);
			else if (seats[winner] === room.me) $$renderer.push(`<!--[1--><strong class="gradient-text big svelte-uq9ip6">🏆 You win!</strong>`);
			else {
				$$renderer.push(`<!--[-1--><strong class="svelte-uq9ip6">`);
				PlayerChip($$renderer, {
					id: seats[winner],
					extra: " wins!"
				});
				$$renderer.push(`<!----></strong>`);
			}
			$$renderer.push(`<!--]-->`);
		} else if (seats[turn] === room.me) $$renderer.push(`<!--[1--><strong class="pulse svelte-uq9ip6">Your move</strong>`);
		else {
			$$renderer.push(`<!--[-1--><span class="muted svelte-uq9ip6">Waiting for `);
			PlayerChip($$renderer, {
				id: seats[turn],
				size: "sm"
			});
			$$renderer.push(`<!---->…</span>`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}
export { Duel as t };

//# sourceMappingURL=Duel.js.map