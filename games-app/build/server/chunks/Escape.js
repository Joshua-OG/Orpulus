import { At as escape_html, St as attr, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Submit } from "./Submit.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Escape.svelte
function Escape($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		let code = "";
		const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<div class="esc"><div class="row between"><span class="chip">🗝️ Room ${escape_html(Math.min(v().room + 1, v().total))}/${escape_html(v().total)}</span>`);
			if (v().phase === "play") {
				$$renderer.push("<!--[0-->");
				Countdown($$renderer, {
					deadline: v().deadline,
					total: v().secs,
					size: tv ? "lg" : "md"
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <div class="rooms row svelte-czt0p7"><!--[-->`);
			const each_array = ensure_array_like(Array(v().total));
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				each_array[i];
				$$renderer.push(`<span${attr_class("dot svelte-czt0p7", void 0, {
					"done": i < v().room,
					"here": i === v().room
				})}></span>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (v().phase === "won") $$renderer.push(`<!--[0--><div class="center mt2 pop"><h1>🎉 You escaped!</h1><p class="big">With ${escape_html(fmt(v().timeLeft))} to spare. Teamwork makes the dream work.</p></div>`);
			else if (v().phase === "lost") $$renderer.push(`<!--[1--><div class="center mt2"><h1>⏰ Time's up!</h1><p>You made it through ${escape_html(v().room)} of ${escape_html(v().total)} rooms. Try again?</p></div>`);
			else {
				$$renderer.push(`<!--[-1--><h2 class="center">${escape_html(v().title)}</h2> <p class="center muted">${escape_html(v().intro)}</p> `);
				if (v().clue) {
					$$renderer.push(`<!--[0--><div class="panel glow clue svelte-czt0p7"><div class="dim small">${escape_html(v().clue.label)} — only you can see this</div><pre class="svelte-czt0p7">${escape_html(v().clue.body)}</pre></div> `);
					if (v().partner) {
						$$renderer.push(`<!--[0--><p class="center small">🗣️ Tell `);
						PlayerChip($$renderer, {
							id: v().partner,
							size: "sm"
						});
						$$renderer.push(`<!----> what you see. They have the other half!</p>`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				} else if (v().both) {
					$$renderer.push(`<!--[1--><div class="grid two"><!--[-->`);
					const each_array_1 = ensure_array_like(v().both);
					for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
						let c = each_array_1[$$index_1];
						$$renderer.push(`<div class="panel clue svelte-czt0p7"><div class="dim small">${escape_html(c.label)}</div><pre class="svelte-czt0p7">${escape_html(c.body)}</pre></div>`);
					}
					$$renderer.push(`<!--]--></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (v().hints.length) {
					$$renderer.push(`<!--[0--><div class="alert mt"><!--[-->`);
					const each_array_2 = ensure_array_like(v().hints);
					for (let i = 0, $$length = each_array_2.length; i < $$length; i++) {
						let h = each_array_2[i];
						$$renderer.push(`<div>💡 Hint ${escape_html(i + 1)}: ${escape_html(h)}</div>`);
					}
					$$renderer.push(`<!--]--></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (!tv) {
					$$renderer.push(`<!--[0--><div class="narrow mt">`);
					Submit($$renderer, {
						placeholder: "Enter the code…",
						maxlength: 30,
						button: "🔓 Try it",
						onsubmit: async (t) => {
							await act("answer", { text: t });
							code = "";
						},
						get value() {
							return code;
						},
						set value($$value) {
							code = $$value;
							$$settled = false;
						}
					});
					$$renderer.push(`<!----></div> <div class="center mt"><button class="btn small ghost"${attr("disabled", !v().hintsLeft, true)}>💡 Hint (−1:00) · ${escape_html(v().hintsLeft)} left</button></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="row mt" style="justify-content:center"><!--[-->`);
				const each_array_3 = ensure_array_like(v().attempts);
				for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
					let t = each_array_3[$$index_3];
					$$renderer.push(`<span class="chip shake">❌ ${escape_html(t.guess)} <span class="dim">(${escape_html(nameOf(t.by))})</span></span>`);
				}
				$$renderer.push(`<!--]--></div>`);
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
export { Escape as default };

//# sourceMappingURL=Escape.js.map