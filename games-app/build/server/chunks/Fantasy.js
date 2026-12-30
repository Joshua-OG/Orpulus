import { At as escape_html, St as attr, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as Waiting } from "./Waiting.js";
import { t as HostBar } from "./HostBar.js";
import { t as Err } from "./Err.js";
// src/lib/games/ui/Fantasy.svelte
function Fantasy($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		let setting = null;
		let mood = null;
		let detail = null;
		let wish = "";
		$$renderer.push(`<div class="fb">`);
		if (v().phase === "pick") {
			$$renderer.push(`<!--[0--><h2 class="center">🌙 Build tonight's fantasy — secretly</h2> <p class="center muted small">Your partner picks too. The story blends both of your choices.</p> `);
			if (v().mine) $$renderer.push(`<!--[0--><p class="center big mt2">✨ Your picks are in.</p>`);
			else if (!tv) {
				$$renderer.push(`<!--[1--><!--[-->`);
				const each_array = ensure_array_like([
					[
						"Where",
						"setting",
						v().options.setting
					],
					[
						"The mood",
						"mood",
						v().options.mood
					],
					[
						"One detail",
						"detail",
						v().options.detail
					]
				]);
				for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
					let [label, key, opts] = each_array[$$index_1];
					$$renderer.push(`<h3>${escape_html(label)}</h3> <div class="opts svelte-1slqm2k"><!--[-->`);
					const each_array_1 = ensure_array_like(opts);
					for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
						let o = each_array_1[$$index];
						$$renderer.push(`<button${attr_class("chip", void 0, { "active": (key === "setting" ? setting : key === "mood" ? mood : detail) === o })}>${escape_html(o)}</button>`);
					}
					$$renderer.push(`<!--]--></div>`);
				}
				$$renderer.push(`<!--]--> <h3>A whispered wish <span class="dim small">(optional, private until the story)</span></h3> <input${attr("value", wish)} maxlength="140" placeholder="Something you'd love to happen…"/> <div class="center mt"><button class="btn primary large"${attr("disabled", true, true)}>Seal my choices 💌</button></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="mt">`);
			Waiting($$renderer, {
				done: v().picked,
				label: "choosing"
			});
			$$renderer.push(`<!----></div>`);
		} else {
			$$renderer.push(`<!--[-1--><div class="combo row svelte-1slqm2k"><span class="chip">📍 ${escape_html(v().combo.setting)}</span><span class="chip">💫 ${escape_html(v().combo.mood)}</span><span class="chip">✨ ${escape_html(v().combo.detail)}</span></div> <article class="story panel svelte-1slqm2k">`);
			if (v().phase === "writing" && !v().story) $$renderer.push(`<!--[0--><p class="pulse muted center">Writing your story…</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <!--[-->`);
			const each_array_2 = ensure_array_like((v().story || "").split(/\n+/));
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let para = each_array_2[$$index_2];
				$$renderer.push(`<p>${escape_html(para)}</p>`);
			}
			$$renderer.push(`<!--]--> `);
			if (v().phase === "writing") $$renderer.push(`<!--[0--><span class="cursor svelte-1slqm2k">▍</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></article> `);
			if (v().offline) $$renderer.push(`<!--[0--><p class="dim small center">${escape_html(v().aiEnabled ? "The storyteller was unavailable — here is a handcrafted version." : "Offline story (add an API key for AI-written stories).")}</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().phase === "story") $$renderer.push(`<!--[0--><div class="center mt"><button class="btn">🔄 Build another</button></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Fantasy as default };

//# sourceMappingURL=Fantasy.js.map