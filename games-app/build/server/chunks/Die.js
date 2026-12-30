import { At as escape_html, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
// src/lib/games/ui/common/Die.svelte
function Die($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { value = 1, label = "", rollKey = 0, size = "md", color = "#fafafa" } = $$props;
		const PIPS = {
			1: [4],
			2: [0, 8],
			3: [
				0,
				4,
				8
			],
			4: [
				0,
				2,
				6,
				8
			],
			5: [
				0,
				2,
				4,
				6,
				8
			],
			6: [
				0,
				2,
				3,
				5,
				6,
				8
			]
		};
		let shown = 1;
		$$renderer.push(`<div${attr_class(`die ${stringify(size)}`, "svelte-uhp9oi", { "rolling": false })}${attr_style(`background:${stringify(color)}`)}>`);
		if (label) $$renderer.push(`<!--[0--><span class="lbl svelte-uhp9oi">${escape_html(label)}</span>`);
		else {
			$$renderer.push(`<!--[-1--><!--[-->`);
			const each_array = ensure_array_like(Array(9));
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				var _PIPS$shown;
				each_array[i];
				$$renderer.push(`<span${attr_class("pip svelte-uhp9oi", void 0, { "on": (_PIPS$shown = PIPS[shown]) === null || _PIPS$shown === void 0 ? void 0 : _PIPS$shown.includes(i) })}></span>`);
			}
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}
export { Die as t };

//# sourceMappingURL=Die.js.map