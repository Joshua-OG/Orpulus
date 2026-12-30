import { At as escape_html, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Submit } from "./Submit.js";
import { t as DrawCanvas } from "./DrawCanvas.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Draw.svelte
function Draw($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const isDrawer = derived(() => v().drawer === room.me && !tv);
		const gotIt = derived(() => v().correct.includes(room.me));
		let text = "";
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<div class="dr"><div class="row between"><span class="chip">Turn ${escape_html(v().turnNo)}/${escape_html(v().totalTurns)}</span> `);
			PlayerChip($$renderer, {
				id: v().drawer,
				extra: " is drawing ✏️"
			});
			$$renderer.push(`<!----> `);
			Countdown($$renderer, {
				deadline: v().deadline,
				total: v().secs
			});
			$$renderer.push(`<!----></div> `);
			if (v().phase === "pick") {
				$$renderer.push(`<!--[0--><div class="center mt2">`);
				if (isDrawer()) {
					$$renderer.push(`<!--[0--><h2>Pick something to draw</h2> <div class="row" style="justify-content:center"><!--[-->`);
					const each_array = ensure_array_like(v().choices);
					for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
						let w = each_array[$$index];
						$$renderer.push(`<button class="btn large">${escape_html(w)}</button>`);
					}
					$$renderer.push(`<!--]--></div>`);
				} else $$renderer.push(`<!--[-1--><p class="big muted pulse">${escape_html(nameOf(v().drawer))} is choosing a word…</p>`);
				$$renderer.push(`<!--]--></div>`);
			} else {
				$$renderer.push(`<!--[-1--><div class="center word svelte-7rloao">`);
				if (v().word) $$renderer.push(`<!--[0--><b class="big">${escape_html(v().phase === "reveal" ? "It was: " : "")}${escape_html(v().word)}</b>`);
				else {
					var _v$hint;
					$$renderer.push(`<!--[-1--><span class="hint svelte-7rloao">${escape_html(v().hint)}</span> <span class="dim small">(${escape_html((_v$hint = v().hint) === null || _v$hint === void 0 ? void 0 : _v$hint.replace(/\s/g, "").length)} letters)</span>`);
				}
				$$renderer.push(`<!--]--></div> <div class="layout svelte-7rloao"><div class="canvas">`);
				DrawCanvas($$renderer, {
					strokes: v().strokes,
					editable: isDrawer() && v().phase === "draw",
					onstroke: (s) => act("stroke", { stroke: s }),
					onundo: () => act("undo"),
					onclear: () => act("clear")
				});
				$$renderer.push(`<!----></div> <aside class="feed">`);
				if (!isDrawer() && v().phase === "draw" && !gotIt() && !tv) {
					$$renderer.push("<!--[0-->");
					Submit($$renderer, {
						placeholder: "Guess…",
						maxlength: 40,
						button: "→",
						onsubmit: async (t) => {
							await act("guess", { text: t });
							text = "";
						},
						get value() {
							return text;
						},
						set value($$value) {
							text = $$value;
							$$settled = false;
						}
					});
				} else if (gotIt() && v().phase === "draw") $$renderer.push(`<!--[1--><p class="good svelte-7rloao">✅ You got it!</p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="msgs svelte-7rloao"><!--[-->`);
				const each_array_1 = ensure_array_like(v().guesses);
				for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
					var _room$player;
					let g = each_array_1[$$index_1];
					$$renderer.push(`<div${attr_class("msg svelte-7rloao", void 0, { "ok": g.ok })}>${escape_html((_room$player = room.player(g.by)) === null || _room$player === void 0 ? void 0 : _room$player.avatar)} <b>${escape_html(nameOf(g.by))}</b> ${escape_html(g.ok ? "guessed it! 🎉" : g.text)}`);
					if (g.close) $$renderer.push(`<!--[0--><span class="badge">close!</span>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></div>`);
				}
				$$renderer.push(`<!--]--></div></aside></div> `);
				if (isDrawer() && v().phase === "draw") $$renderer.push(`<!--[0--><div class="center mt"><button class="btn small ghost">Give up / end turn</button></div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]--> <div class="mt2">`);
			Scoreboard($$renderer, {
				scores: v().scores,
				highlight: room.me,
				compact: true
			});
			$$renderer.push(`<!----></div> `);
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
export { Draw as default };

//# sourceMappingURL=Draw.js.map