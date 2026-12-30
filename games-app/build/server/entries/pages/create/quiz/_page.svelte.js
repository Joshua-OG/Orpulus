import { At as escape_html, St as attr, l as stringify, o as ensure_array_like, s as head } from "../../../../chunks/server2.js";
import { t as BASE } from "../../../../chunks/base.js";
import "../../../../chunks/index-server.js";
import "../../../../chunks/state.js";
import { n as ContentMeta } from "../../../../chunks/load.js";
// src/routes/create/quiz/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let id = null;
		let title = "";
		let rating = "family";
		let shared = true;
		const blank = () => ({
			q: "",
			choices: [
				"",
				"",
				"",
				""
			],
			answer: 0
		});
		let questions = [blank()];
		const getData = () => ({ questions: questions.filter((q) => q.q.trim()).map((q) => ({
			q: q.q,
			choices: q.choices.filter((c) => c.trim()),
			answer: q.answer
		})) });
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("e8lhuj", $$renderer, ($$renderer) => {
				$$renderer.title(($$renderer) => {
					$$renderer.push(`<title>Quiz Builder · orpulus.com/games</title>`);
				});
			});
			$$renderer.push(`<div class="container"><h1>❓ Quiz Builder</h1> <p class="muted">Make a quiz about anything — your family, your friend group, your favorite show. Play it in <a${attr("href", `${stringify(BASE)}/play/quiz-night`)}>Quiz Night</a> (pick it under "Use a saved quiz").</p> `);
			ContentMeta($$renderer, {
				kind: "quiz",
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
			$$renderer.push(`<!----> <!--[-->`);
			const each_array = ensure_array_like(questions);
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				let q = each_array[i];
				$$renderer.push(`<div class="panel mt stack"><div class="row between"><b>Question ${escape_html(i + 1)}</b><button class="btn small ghost">✕</button></div> <input${attr("value", q.q)} placeholder="What's the question?"/> <div class="grid two"><!--[-->`);
				const each_array_1 = ensure_array_like(q.choices);
				for (let c = 0, $$length = each_array_1.length; c < $$length; c++) {
					each_array_1[c];
					$$renderer.push(`<label class="inline"><input type="radio"${attr("name", `a${stringify(i)}`)}${attr("checked", q.answer === c, true)}/> <input${attr("value", q.choices[c])}${attr("placeholder", `Choice ${stringify(c + 1)}${c === q.answer ? " (correct)" : ""}`)}/></label>`);
				}
				$$renderer.push(`<!--]--></div></div>`);
			}
			$$renderer.push(`<!--]--> <button class="btn mt">+ Add question</button></div>`);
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