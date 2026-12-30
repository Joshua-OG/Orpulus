import { St as attr, l as stringify, s as head } from "../../../chunks/server2.js";
import { t as BASE } from "../../../chunks/base.js";
import "../../../chunks/navigation.js";
import { t as CodeInput } from "../../../chunks/CodeInput.js";
// src/routes/tv/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let code = "";
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("177z3nv", $$renderer, ($$renderer) => {
				$$renderer.title(($$renderer) => {
					$$renderer.push(`<title>TV · Orpulus Games</title>`);
				});
			});
			$$renderer.push(`<div class="narrow" style="padding-top:15vh"><form class="panel pad-lg glow stack center"><h1>Watch on TV</h1> <p>Enter the four letters from your game lobby.</p> `);
			CodeInput($$renderer, {
				autofocus: true,
				big: true,
				get value() {
					return code;
				},
				set value($$value) {
					code = $$value;
					$$settled = false;
				}
			});
			$$renderer.push(`<!----> <button class="btn primary xl"${attr("disabled", code.length !== 4, true)}>Open board</button> <a${attr("href", `${stringify(BASE)}/`)}>Back to games</a></form></div>`);
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map