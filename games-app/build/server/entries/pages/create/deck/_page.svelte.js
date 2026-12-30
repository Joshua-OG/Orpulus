import { At as escape_html, St as attr, l as stringify, o as ensure_array_like, s as head } from "../../../../chunks/server2.js";
import { t as BASE } from "../../../../chunks/base.js";
import "../../../../chunks/index-server.js";
import "../../../../chunks/state.js";
import { n as ContentMeta } from "../../../../chunks/load.js";
// src/routes/create/deck/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let id = null;
		let title = "";
		let rating = "family";
		let shared = true;
		let cards = [{
			text: "",
			heat: "mild",
			type: ""
		}];
		let bulk = "";
		const getData = () => ({ cards: cards.filter((c) => c.text.trim()).map((c) => ({
			text: c.text,
			heat: c.heat,
			...c.type ? { type: c.type } : {}
		})) });
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("131cqbr", $$renderer, ($$renderer) => {
				$$renderer.title(($$renderer) => {
					$$renderer.push(`<title>Deck Builder · orpulus.com/games</title>`);
				});
			});
			$$renderer.push(`<div class="container"><h1>🃏 Deck Builder</h1> <p class="muted">Cards work in every card game: prompts, Never Ever, Most Likely, Truth or Dare (set the type), Would You Rather (write "A or B"). Use <span class="kbd">{player}</span> for the current player and <span class="kbd">{other}</span> for someone random.</p> `);
			ContentMeta($$renderer, {
				kind: "deck",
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
			$$renderer.push(`<!----> <div class="panel mt stack"><h3>Cards (${escape_html(cards.filter((c) => c.text.trim()).length)})</h3> <!--[-->`);
			const each_array = ensure_array_like(cards);
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				let c = each_array[i];
				$$renderer.push(`<div class="row card"><input${attr("value", c.text)} placeholder="Card text…"${attr("aria-label", `Card ${stringify(i + 1)} text`)} style="flex:1;min-width:200px"/> `);
				$$renderer.select({
					value: c.heat,
					"aria-label": `Card ${stringify(i + 1)} heat`,
					style: "width:auto"
				}, ($$renderer) => {
					$$renderer.option({ value: "mild" }, ($$renderer) => {
						$$renderer.push(`🌶️ Mild`);
					});
					$$renderer.option({ value: "medium" }, ($$renderer) => {
						$$renderer.push(`🌶️🌶️ Medium`);
					});
					$$renderer.option({ value: "hot" }, ($$renderer) => {
						$$renderer.push(`🌶️🌶️🌶️ Hot`);
					});
				});
				$$renderer.push(` `);
				$$renderer.select({
					value: c.type,
					"aria-label": `Card ${stringify(i + 1)} type`,
					style: "width:auto"
				}, ($$renderer) => {
					$$renderer.option({ value: "" }, ($$renderer) => {
						$$renderer.push(`Any`);
					});
					$$renderer.option({ value: "truth" }, ($$renderer) => {
						$$renderer.push(`Truth`);
					});
					$$renderer.option({ value: "dare" }, ($$renderer) => {
						$$renderer.push(`Dare`);
					});
				});
				$$renderer.push(` <button class="btn small ghost"${attr("aria-label", `Remove card ${stringify(i + 1)}`)}>✕</button></div>`);
			}
			$$renderer.push(`<!--]--> <button class="btn">+ Add card</button> <details><summary class="muted">Paste many at once</summary> <textarea aria-label="Cards to add, one per line" rows="6" placeholder="One card per line">`);
			const $$body = escape_html(bulk);
			if ($$body) $$renderer.push(`${$$body}`);
			$$renderer.push(`</textarea> <button class="btn small mt">Add these</button></details> <p class="small muted">Want a head start? <a${attr("href", `${stringify(BASE)}/create/ai`)}>Let Claude draft a deck</a>.</p></div></div>`);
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