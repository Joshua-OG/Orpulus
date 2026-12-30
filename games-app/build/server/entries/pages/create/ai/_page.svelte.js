import { At as escape_html, St as attr, l as stringify, o as ensure_array_like, s as head, t as attr_class } from "../../../../chunks/server2.js";
import "../../../../chunks/navigation.js";
// src/routes/create/ai/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let kind = "deck";
		let prompt = "";
		let count = 20;
		let rating = "family";
		let heat = "medium";
		const IDEAS = {
			deck: [
				"Icebreaker questions for a work team offsite",
				"Never-have-I-ever about travel mishaps",
				"Deep questions for best friends of 10+ years",
				"Truth or dare for a 12-year-old's sleepover"
			],
			quiz: [
				"90s cartoons",
				"The solar system for 8-year-olds",
				"Famous paintings",
				"Football World Cup history"
			]
		};
		head("11mmddg", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>AI Pack Generator · orpulus.com/games</title>`);
			});
		});
		$$renderer.push(`<div class="container narrow" style="max-width:820px"><h1>🤖 AI Pack Generator</h1> <p class="muted">Describe a theme and Claude drafts a deck or quiz. You review and edit everything before saving.</p> `);
		if (!data.aiEnabled) $$renderer.push(`<!--[0--><div class="alert warn mb">AI is offline on this server — the admin needs to set <span class="kbd">ANTHROPIC_API_KEY</span>.</div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <form class="panel stack"><div class="row"><button type="button"${attr_class("chip", void 0, { "active": true })}>🃏 Card deck</button> <button type="button"${attr_class("chip", void 0, { "active": false })}>❓ Trivia quiz</button></div> <textarea rows="3"${attr("placeholder", `e.g. ${stringify(IDEAS[kind][0])}`)} required="">`);
		const $$body = escape_html(prompt);
		if ($$body) $$renderer.push(`${$$body}`);
		$$renderer.push(`</textarea> <div class="row small"><!--[-->`);
		const each_array = ensure_array_like(IDEAS[kind]);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let idea = each_array[$$index];
			$$renderer.push(`<button type="button" class="chip">${escape_html(idea)}</button>`);
		}
		$$renderer.push(`<!--]--></div> <div class="grid two"><div><label for="n">How many</label><input id="n" type="number" min="4" max="40"${attr("value", count)}/></div> <div><label for="r">Rating</label> `);
		$$renderer.select({
			id: "r",
			value: rating
		}, ($$renderer) => {
			var _data$user, _data$user2;
			$$renderer.option({ value: "family" }, ($$renderer) => {
				$$renderer.push(`🟢 Family`);
			});
			$$renderer.option({ value: "teen" }, ($$renderer) => {
				$$renderer.push(`🟡 Party 13+`);
			});
			if ((_data$user = data.user) === null || _data$user === void 0 ? void 0 : _data$user.adultOk) {
				$$renderer.push("<!--[0-->");
				$$renderer.option({ value: "adult" }, ($$renderer) => {
					$$renderer.push(`🔴 Adults 18+`);
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
			if ((_data$user2 = data.user) === null || _data$user2 === void 0 ? void 0 : _data$user2.pinUnlocked) {
				$$renderer.push("<!--[0-->");
				$$renderer.option({ value: "intimate" }, ($$renderer) => {
					$$renderer.push(`🔥 Intimate`);
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		});
		$$renderer.push(`</div> `);
		$$renderer.push(`<!--[0--><div><label for="h">Heat</label>`);
		$$renderer.select({
			id: "h",
			value: heat
		}, ($$renderer) => {
			$$renderer.option({ value: "mild" }, ($$renderer) => {
				$$renderer.push(`Mild`);
			});
			$$renderer.option({ value: "medium" }, ($$renderer) => {
				$$renderer.push(`Medium`);
			});
			$$renderer.option({ value: "hot" }, ($$renderer) => {
				$$renderer.push(`Hot`);
			});
		});
		$$renderer.push(`</div>`);
		$$renderer.push(`<!--]--></div> <button class="btn primary large"${attr("disabled", !prompt.trim(), true)}>${escape_html("✨ Generate")}</button> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></form> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map