import { At as escape_html, St as attr, i as derived, l as stringify, o as ensure_array_like, s as head, t as attr_class } from "../../../../chunks/server2.js";
import { t as BASE } from "../../../../chunks/base.js";
import "../../../../chunks/index-server.js";
import "../../../../chunks/state.js";
import { n as ContentMeta } from "../../../../chunks/load.js";
// src/routes/create/story/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let id = null;
		let title = "";
		let rating = "family";
		let shared = true;
		let blurb = "";
		let emoji = "📖";
		let nodes = {
			start: {
				title: "The beginning",
				text: "You wake up somewhere unexpected…",
				ending: false,
				choices: [{
					text: "Look around",
					to: "look"
				}]
			},
			look: {
				title: "Looking around",
				text: "You find a door. The end (for now)!",
				ending: true,
				choices: []
			}
		};
		let selected = "start";
		const node = derived(() => nodes[selected]);
		const incoming = derived(() => Object.entries(nodes).filter(([, n]) => n.choices.some((c) => c.to === selected)).map(([k]) => k));
		const orphans = derived(() => Object.keys(nodes).filter((k) => k !== "start" && !Object.values(nodes).some((n) => n.choices.some((c) => c.to === k))));
		const deadEnds = derived(() => Object.entries(nodes).filter(([, n]) => !n.ending && !n.choices.length).map(([k]) => k));
		const getData = () => ({
			start: "start",
			nodes,
			blurb,
			emoji
		});
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("11rhoqv", $$renderer, ($$renderer) => {
				$$renderer.title(($$renderer) => {
					$$renderer.push(`<title>Story Builder · orpulus.com/games</title>`);
				});
			});
			$$renderer.push(`<div class="container"><h1>🧵 Story Builder</h1> <p class="muted">Write a branching story scene by scene. Saved stories appear in <a${attr("href", `${stringify(BASE)}/play/choose-path`)}>Choose Your Path</a>.</p> `);
			ContentMeta($$renderer, {
				kind: "story",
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
			$$renderer.push(`<!----> <div class="panel mt grid two"><div><label for="bl">Blurb</label><input id="bl"${attr("value", blurb)} placeholder="One-line teaser"/></div> <div><label for="em">Cover emoji</label><input id="em"${attr("value", emoji)} maxlength="4"/></div></div> <div class="editor mt svelte-11rhoqv"><div class="panel list svelte-11rhoqv"><b>Scenes</b> <!--[-->`);
			const each_array = ensure_array_like(Object.entries(nodes));
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let [k, n] = each_array[$$index];
				$$renderer.push(`<button${attr_class("sc svelte-11rhoqv", void 0, { "on": k === selected })}>${escape_html(k === "start" ? "🏁" : n.ending ? "🏆" : "📄")} ${escape_html(n.title || k)} `);
				if (orphans().includes(k)) $$renderer.push(`<!--[0--><span title="Nothing leads here">⚠️</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></button>`);
			}
			$$renderer.push(`<!--]--> <button class="btn small mt">+ Scene</button> `);
			if (deadEnds().length) $$renderer.push(`<!--[0--><p class="tiny dim mt">⚠️ Dead ends (no choices, not an ending): ${escape_html(deadEnds().join(", "))}</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			if (node()) {
				$$renderer.push(`<!--[0--><div class="panel stack"><div class="row between"><span class="dim small">id: ${escape_html(selected)}${escape_html(incoming().length ? ` · reached from ${incoming().join(", ")}` : "")}</span>`);
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div> <input${attr("value", node().title)} placeholder="Scene title"/> <textarea rows="8" placeholder="What happens in this scene?">`);
				const $$body = escape_html(node().text);
				if ($$body) $$renderer.push(`${$$body}`);
				$$renderer.push(`</textarea> <label class="inline"><input type="checkbox"${attr("checked", node().ending, true)}/> This is an ending</label> `);
				if (!node().ending) {
					$$renderer.push(`<!--[0--><b>Choices</b> <!--[-->`);
					const each_array_1 = ensure_array_like(node().choices);
					for (let i = 0, $$length = each_array_1.length; i < $$length; i++) {
						let c = each_array_1[i];
						$$renderer.push(`<div class="row"><input${attr("value", c.text)} placeholder="Choice text" style="flex:1;min-width:160px"/> `);
						$$renderer.select({
							value: c.to,
							style: "width:auto"
						}, ($$renderer) => {
							$$renderer.push(`<!--[-->`);
							const each_array_2 = ensure_array_like(Object.entries(nodes));
							for (let $$index_1 = 0, $$length = each_array_2.length; $$index_1 < $$length; $$index_1++) {
								let [k, n] = each_array_2[$$index_1];
								$$renderer.option({ value: k }, ($$renderer) => {
									$$renderer.push(`→ ${escape_html(n.title || k)}`);
								});
							}
							$$renderer.push(`<!--]-->`);
						});
						$$renderer.push(` <button class="btn small ghost">Go</button> <button class="btn small ghost">✕</button></div>`);
					}
					$$renderer.push(`<!--]--> <div class="row"><button class="btn small">+ Choice</button> <button class="btn small">+ Choice → new scene</button></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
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