import { St as attr, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
// src/lib/games/ui/common/DrawCanvas.svelte
function DrawCanvas($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { strokes = [], editable = false, onstroke = null, onclear = null, onundo = null, height = 0 } = $$props;
		const COLORS = [
			"#111111",
			"#ef4444",
			"#f97316",
			"#eab308",
			"#22c55e",
			"#3b82f6",
			"#8b5cf6",
			"#ec4899",
			"#8b5a2b",
			"#ffffff"
		];
		const WIDTHS = [
			4,
			10,
			22
		];
		let color = "#111111";
		let width = 10;
		$$renderer.push(`<div class="dc svelte-13a0b8u"><canvas${attr_style(height ? `max-height:${height}px` : "")}${attr_class("svelte-13a0b8u", void 0, { "editable": editable })}></canvas> `);
		if (editable) {
			$$renderer.push(`<!--[0--><div class="tools row svelte-13a0b8u"><!--[-->`);
			const each_array = ensure_array_like(COLORS);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let c = each_array[$$index];
				$$renderer.push(`<button${attr_class("sw svelte-13a0b8u", void 0, { "on": color === c })}${attr_style(`background:${stringify(c)}`)}${attr("aria-label", `color ${stringify(c)}`)}></button>`);
			}
			$$renderer.push(`<!--]--> <span class="spacer"></span> <!--[-->`);
			const each_array_1 = ensure_array_like(WIDTHS);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let w = each_array_1[$$index_1];
				$$renderer.push(`<button${attr_class("wd svelte-13a0b8u", void 0, { "on": width === w })}${attr("aria-label", `brush ${stringify(w)}`)}><span${attr_style(`width:${stringify(w / 1.5 + 3)}px;height:${stringify(w / 1.5 + 3)}px`)} class="svelte-13a0b8u"></span></button>`);
			}
			$$renderer.push(`<!--]--> <button class="btn small ghost">↶</button> <button class="btn small ghost">🗑️</button></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}
export { DrawCanvas as t };

//# sourceMappingURL=DrawCanvas.js.map