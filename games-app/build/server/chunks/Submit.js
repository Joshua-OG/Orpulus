import { At as escape_html, St as attr, r as bind_props } from "./server2.js";
// src/lib/games/ui/common/Submit.svelte
function Submit($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { placeholder = "Type your answer…", maxlength = 140, onsubmit, button = "Submit", multiline = false, value = "", autofocus = true } = $$props;
		let busy = false;
		$$renderer.push(`<form class="sub svelte-5l5hw">`);
		if (multiline) {
			$$renderer.push(`<!--[0--><textarea${attr("placeholder", placeholder)}${attr("maxlength", maxlength)} rows="3"${attr("autofocus", autofocus, true)} class="svelte-5l5hw">`);
			const $$body = escape_html(value);
			if ($$body) $$renderer.push(`${$$body}`);
			$$renderer.push(`</textarea>`);
		} else $$renderer.push(`<!--[-1--><input${attr("value", value)}${attr("placeholder", placeholder)}${attr("maxlength", maxlength)}${attr("autofocus", autofocus, true)} autocomplete="off"/>`);
		$$renderer.push(`<!--]--> <button class="btn primary"${attr("disabled", !value.trim() || busy, true)}>${escape_html(button)}</button></form>`);
		bind_props($$props, { value });
	});
}
export { Submit as t };

//# sourceMappingURL=Submit.js.map