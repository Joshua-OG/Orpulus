import { At as escape_html, St as attr, i as derived, o as ensure_array_like, r as bind_props, t as attr_class } from "./server2.js";
// src/lib/components/CodeInput.svelte
function CodeInput($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { value = "", id = "code", autofocus = false, big = false, oncomplete } = $$props;
		let focused = false;
		const chars = derived(() => value.padEnd(4, " ").slice(0, 4).split(""));
		$$renderer.push(`<div${attr_class("tiles svelte-1aeueyb", void 0, {
			"big": big,
			"focused": focused,
			"full": value.length === 4
		})}><!--[-->`);
		const each_array = ensure_array_like(chars());
		for (let i = 0, $$length = each_array.length; i < $$length; i++) {
			let ch = each_array[i];
			$$renderer.push(`<span${attr_class("tile svelte-1aeueyb", void 0, {
				"filled": ch !== " ",
				"cur": focused
			})}${attr("data-ph", "ABCD"[i])}>${escape_html(ch.trim())}</span>`);
		}
		$$renderer.push(`<!--]--> <input${attr("id", id)}${attr("value", value)} maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" aria-label="Room code" placeholder="ABCD" class="svelte-1aeueyb"/></div>`);
		bind_props($$props, { value });
	});
}
export { CodeInput as t };

//# sourceMappingURL=CodeInput.js.map