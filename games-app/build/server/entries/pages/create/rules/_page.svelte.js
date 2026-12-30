import { At as escape_html, St as attr, o as ensure_array_like, s as head, t as attr_class } from "../../../../chunks/server2.js";
import "../../../../chunks/index-server.js";
import "../../../../chunks/state.js";
import { n as ContentMeta } from "../../../../chunks/load.js";
import { n as ROYAL_RULES, t as DICE_SETS } from "../../../../chunks/rules.js";
// src/routes/create/rules/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let id = null;
		let title = "My house rules";
		let rating = "adult";
		let shared = true;
		let set = "royal";
		const defaults = (s) => structuredClone(s === "royal" ? ROYAL_RULES : DICE_SETS.destiny.rules);
		let rules = defaults("royal");
		const getData = () => ({
			set,
			rules
		});
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("1fn41h1", $$renderer, ($$renderer) => {
				$$renderer.title(($$renderer) => {
					$$renderer.push(`<title>House Rules · orpulus.com/games</title>`);
				});
			});
			$$renderer.push(`<div class="container"><h1>📏 House Rules Editor</h1> <p class="muted">Every friend group plays differently. Customize the rules, save them, then choose them in the game lobby.</p> `);
			if (!id) $$renderer.push(`<!--[0--><div class="row mb"><button${attr_class("chip", void 0, { "active": true })}>👑 Royal Deck</button> <button${attr_class("chip", void 0, { "active": false })}>🎲 Dice of Destiny</button></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			ContentMeta($$renderer, {
				kind: "rules",
				getData,
				user: data.user,
				get id() {
					return id;
				},
				set id($$value) {
					id = $$value;
					$$settled = false;
				},
				get title() {
					return title;
				},
				set title($$value) {
					title = $$value;
					$$settled = false;
				},
				get rating() {
					return rating;
				},
				set rating($$value) {
					rating = $$value;
					$$settled = false;
				},
				get shared() {
					return shared;
				},
				set shared($$value) {
					shared = $$value;
					$$settled = false;
				}
			});
			$$renderer.push(`<!----> <div class="stack mt"><!--[-->`);
			const each_array = ensure_array_like(Object.keys(rules));
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let k = each_array[$$index];
				$$renderer.push(`<div class="panel row"><span class="k svelte-1fn41h1">${escape_html(k)}</span> <input${attr("value", rules[k].title)} style="max-width:220px"/> <input${attr("value", rules[k].rule)} style="flex:1;min-width:220px"/></div>`);
			}
			$$renderer.push(`<!--]--></div></div>`);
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