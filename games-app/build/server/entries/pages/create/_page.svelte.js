import { At as escape_html, St as attr, l as stringify, o as ensure_array_like, s as head, t as attr_class } from "../../../chunks/server2.js";
import { t as BASE } from "../../../chunks/base.js";
import "../../../chunks/index-server.js";
import { t as CATALOG } from "../../../chunks/catalog.js";
// src/routes/create/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let items = {
			deck: [],
			quiz: [],
			story: [],
			rules: []
		};
		const tools = CATALOG.filter((g) => {
			var _data$user;
			return g.kind === "tool" && (g.rating !== "adult" || ((_data$user = data.user) === null || _data$user === void 0 ? void 0 : _data$user.adultOk));
		});
		const EDIT = {
			deck: "/create/deck",
			quiz: "/create/quiz",
			story: "/create/story",
			rules: "/create/rules"
		};
		const LABEL = {
			deck: "🃏 Decks",
			quiz: "❓ Quizzes",
			story: "🧵 Stories",
			rules: "📏 House rules"
		};
		head("jztt4t", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Create · orpulus.com/games</title>`);
			});
		});
		$$renderer.push(`<div class="container"><h1>🛠️ Create</h1> <p class="muted">Everything you make shows up in game lobbies for the whole household.</p> <div class="grid cards"><!--[-->`);
		const each_array = ensure_array_like(tools);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let t = each_array[$$index];
			$$renderer.push(`<a class="panel tool svelte-jztt4t"${attr("href", BASE + t.href)}><span class="e svelte-jztt4t">${escape_html(t.emoji)}</span><b>${escape_html(t.name)}</b><span class="small muted">${escape_html(t.tagline)}</span></a>`);
		}
		$$renderer.push(`<!--]--></div> <!--[-->`);
		const each_array_1 = ensure_array_like(Object.keys(items));
		for (let $$index_2 = 0, $$length = each_array_1.length; $$index_2 < $$length; $$index_2++) {
			let k = each_array_1[$$index_2];
			if (items[k].length) {
				$$renderer.push(`<!--[0--><h2 class="mt2">${escape_html(LABEL[k])}</h2> <div class="stack"><!--[-->`);
				const each_array_2 = ensure_array_like(items[k]);
				for (let $$index_1 = 0, $$length = each_array_2.length; $$index_1 < $$length; $$index_1++) {
					let it = each_array_2[$$index_1];
					$$renderer.push(`<a class="panel row between item svelte-jztt4t"${attr("href", `${stringify(BASE)}${stringify(EDIT[k])}?id=${stringify(it.id)}`)}><span><b>${escape_html(it.title)}</b> <span class="dim small">· ${escape_html(it.size)} items · by ${escape_html(it.owner_name)}</span></span> <span${attr_class(`badge ${stringify(it.rating)}`, "svelte-jztt4t")}>${escape_html(it.rating)}</span></a>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map