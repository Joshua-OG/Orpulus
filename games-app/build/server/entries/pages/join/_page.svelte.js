import { St as attr, s as head } from "../../../chunks/server2.js";
import { t as BASE } from "../../../chunks/base.js";
import { t as OpenRooms } from "../../../chunks/OpenRooms.js";
import { n as goto } from "../../../chunks/navigation.js";
import { t as page } from "../../../chunks/state.js";
import { t as CodeInput } from "../../../chunks/CodeInput.js";
// src/routes/join/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let code = (page.url.searchParams.get("code") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
		function go(e) {
			e === null || e === void 0 || e.preventDefault();
			if (code.length === 4) goto(`${BASE}/r/${code}`);
		}
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("1rdz7hh", $$renderer, ($$renderer) => {
				$$renderer.title(($$renderer) => {
					$$renderer.push(`<title>Join a game · orpulus.com/games</title>`);
				});
			});
			$$renderer.push(`<div class="narrow"><form class="panel pad-lg glow stack center"><div class="huge float">📱</div> <h1>Join a game</h1> <p class="muted">Enter a four-letter room code or choose an open game below. No account needed.</p> `);
			CodeInput($$renderer, {
				autofocus: true,
				big: true,
				oncomplete: () => go(),
				get value() {
					return code;
				},
				set value($$value) {
					code = $$value;
					$$settled = false;
				}
			});
			$$renderer.push(`<!----> <button class="btn primary xl"${attr("disabled", code.length !== 4, true)}>Let's go →</button> <p class="small dim">Tip: scanning the QR code on the TV with your camera skips this step.</p></form> `);
			OpenRooms($$renderer, {});
			$$renderer.push(`<!----></div>`);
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