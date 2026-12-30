import { At as escape_html, St as attr, i as derived, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Submit } from "./Submit.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/StoryChain.svelte
function StoryChain($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const mine = derived(() => v().writer === room.me && !tv);
		let text = "";
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<div class="sc"><div class="row between"><span class="chip">📜 Line ${escape_html(Math.min(v().count + 1, v().total))}/${escape_html(v().total)}</span>`);
			if (v().phase === "write") {
				$$renderer.push("<!--[0-->");
				Countdown($$renderer, {
					deadline: v().deadline,
					total: v().secs
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			if (v().title) $$renderer.push(`<!--[0--><h1 class="center gradient-text">${escape_html(v().title)}</h1>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <article class="story panel svelte-11fndr0"><!--[-->`);
			const each_array = ensure_array_like(v().lines);
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				var _room$player$color, _room$player;
				let l = each_array[i];
				$$renderer.push(`<span class="line svelte-11fndr0"${attr("title", l.by ? nameOf(l.by) : "Starter")}${attr_style(l.by ? `border-bottom: 2px solid ${(_room$player$color = (_room$player = room.player(l.by)) === null || _room$player === void 0 ? void 0 : _room$player.color) !== null && _room$player$color !== void 0 ? _room$player$color : "#888"}55` : "")}>${escape_html(l.text)} `);
				if (v().phase === "end" && l.by) $$renderer.push(`<!--[0--><button${attr_class("heart svelte-11fndr0", void 0, { "on": v().myHearts.includes(i) })}>❤️${escape_html(v().hearts[i] || "")}</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></span> `);
			}
			$$renderer.push(`<!--]--> `);
			if (v().finale) $$renderer.push(`<!--[0--><p class="finale svelte-11fndr0">${escape_html(v().finale)}</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></article> `);
			if (v().phase === "write") {
				$$renderer.push("<!--[0-->");
				if (mine()) {
					$$renderer.push(`<!--[0--><div class="narrow">`);
					Submit($$renderer, {
						placeholder: "Add the next line…",
						maxlength: 240,
						multiline: true,
						onsubmit: async (t) => {
							await act("line", { text: t });
							text = "";
						},
						button: "Add",
						get value() {
							return text;
						},
						set value($$value) {
							text = $$value;
							$$settled = false;
						}
					});
					$$renderer.push(`<!----></div> <div class="center"><button class="btn small ghost">Pass</button></div>`);
				} else {
					$$renderer.push(`<!--[-1--><p class="center muted">`);
					PlayerChip($$renderer, { id: v().writer });
					$$renderer.push(`<!----> is writing the next line… ✍️</p>`);
				}
				$$renderer.push(`<!--]--> `);
				if (room.isHost) $$renderer.push(`<!--[0--><div class="center mt"><button class="btn small ghost">📕 Finish the story now</button></div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else if (v().phase === "finale") $$renderer.push(`<!--[1--><p class="center pulse">✨ The storyteller is writing the ending…</p>`);
			else {
				$$renderer.push(`<!--[-1--><div class="center row" style="justify-content:center"><button class="btn">🔊 Read it aloud</button>`);
				if (room.isHost) $$renderer.push(`<!--[0--><button class="btn primary">Finish &amp; vote results</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div> <p class="center muted small">Tap ❤️ on your favorite lines!</p>`);
			}
			$$renderer.push(`<!--]--> `);
			HostBar($$renderer, {});
			$$renderer.push(`<!----> `);
			Err($$renderer, {});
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
export { StoryChain as default };

//# sourceMappingURL=StoryChain.js.map