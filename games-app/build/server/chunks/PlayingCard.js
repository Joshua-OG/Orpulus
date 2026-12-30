import { At as escape_html, St as attr, a as element, i as derived, l as stringify, t as attr_class } from "./server2.js";
// src/lib/games/ui/common/PlayingCard.svelte
function PlayingCard($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { card = null, size = "md", faded = false, flip = true, onclick = null, selected = false } = $$props;
		const red = derived(() => card && (card.s === "♥" || card.s === "♦"));
		element($$renderer, onclick ? "button" : "div", () => {
			$$renderer.push(`${attr_class(`pcard ${stringify(size)}`, "svelte-j3ex48", {
				"back": !card,
				"red": red(),
				"faded": faded,
				"pop": flip && card,
				"selected": selected
			})}${attr("role", onclick ? "button" : void 0)}`);
		}, () => {
			if (card) $$renderer.push(`<!--[0--><span class="tl svelte-j3ex48">${escape_html(card.r)}<br/>${escape_html(card.s)}</span> <span class="mid svelte-j3ex48">${escape_html(card.s)}</span> <span class="br svelte-j3ex48">${escape_html(card.r)}<br/>${escape_html(card.s)}</span>`);
			else $$renderer.push(`<!--[-1--><span class="mid svelte-j3ex48">✦</span>`);
			$$renderer.push(`<!--]-->`);
		});
	});
}
export { PlayingCard as t };

//# sourceMappingURL=PlayingCard.js.map