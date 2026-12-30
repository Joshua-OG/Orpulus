import { At as escape_html, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Waiting } from "./Waiting.js";
import { t as Submit } from "./Submit.js";
import { t as DrawCanvas } from "./DrawCanvas.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, t as Err } from "./Err.js";
// src/lib/games/ui/Telephone.svelte
function Telephone($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		let text = "";
		const STEP = {
			write: "✍️ Write a prompt",
			draw: "🎨 Draw it",
			describe: "🔍 Describe the drawing"
		};
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<div class="tel">`);
			if (v().phase !== "reveal" && v().phase !== "done") {
				$$renderer.push(`<!--[0--><div class="row between"><span class="chip">Step ${escape_html(v().step + 1)}/${escape_html(v().steps)} · ${escape_html(STEP[v().phase])}</span>`);
				Countdown($$renderer, {
					deadline: v().deadline,
					total: v().secs
				});
				$$renderer.push(`<!----></div> `);
				if (tv) $$renderer.push(`<!--[0--><div class="center mt2"><h2>${escape_html(STEP[v().phase])}</h2><p class="muted">Everyone is working on their phones…</p></div>`);
				else if (v().done) $$renderer.push(`<!--[1--><p class="center big mt2">✅ Done! Waiting for everyone else…</p>`);
				else if (v().phase === "write") {
					$$renderer.push(`<!--[2--><h2 class="center">Write something for the next person to draw</h2> <div class="narrow">`);
					Submit($$renderer, {
						placeholder: `e.g. ${v().suggestion}`,
						maxlength: 140,
						onsubmit: (t) => act("text", { text: t }),
						button: "Pass it on",
						get value() {
							return text;
						},
						set value($$value) {
							text = $$value;
							$$settled = false;
						}
					});
					$$renderer.push(`<!----></div>`);
				} else if (v().phase === "draw") {
					var _v$prev, _v$mine$strokes, _v$mine;
					$$renderer.push(`<!--[3--><h2 class="center">Draw: <span class="gradient-text">“${escape_html((_v$prev = v().prev) === null || _v$prev === void 0 ? void 0 : _v$prev.text)}”</span></h2> <div class="canvas svelte-5d8pza">`);
					DrawCanvas($$renderer, {
						strokes: (_v$mine$strokes = (_v$mine = v().mine) === null || _v$mine === void 0 ? void 0 : _v$mine.strokes) !== null && _v$mine$strokes !== void 0 ? _v$mine$strokes : [],
						editable: true,
						onstroke: (s) => act("stroke", { stroke: s }),
						onundo: () => act("undo"),
						onclear: () => act("clear")
					});
					$$renderer.push(`<!----></div> <div class="center mt"><button class="btn primary">Done drawing</button></div>`);
				} else if (v().phase === "describe") {
					var _v$prev$strokes, _v$prev2;
					$$renderer.push(`<!--[4--><h2 class="center">What is this?</h2> <div class="canvas svelte-5d8pza">`);
					DrawCanvas($$renderer, { strokes: (_v$prev$strokes = (_v$prev2 = v().prev) === null || _v$prev2 === void 0 ? void 0 : _v$prev2.strokes) !== null && _v$prev$strokes !== void 0 ? _v$prev$strokes : [] });
					$$renderer.push(`<!----></div> <div class="narrow mt">`);
					Submit($$renderer, {
						placeholder: "Describe the drawing…",
						maxlength: 140,
						onsubmit: (t) => act("text", { text: t }),
						button: "Pass it on",
						get value() {
							return text;
						},
						set value($$value) {
							text = $$value;
							$$settled = false;
						}
					});
					$$renderer.push(`<!----></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="mt">`);
				Waiting($$renderer, {
					done: v().submitted,
					label: "working"
				});
				$$renderer.push(`<!----></div>`);
			} else {
				$$renderer.push(`<!--[-1--><div class="row between"><span class="chip">📜 Chain ${escape_html(v().reveal.chain + 1)}/${escape_html(v().chains)}</span><span>Started by `);
				PlayerChip($$renderer, { id: v().reveal.starter });
				$$renderer.push(`<!----></span></div> <div class="chain mt svelte-5d8pza"><!--[-->`);
				const each_array = ensure_array_like(v().reveal.items);
				for (let s = 0, $$length = each_array.length; s < $$length; s++) {
					let it = each_array[s];
					const key = `${v().reveal.chain}:${s}`;
					$$renderer.push(`<div class="link pop svelte-5d8pza"><div class="row between">`);
					PlayerChip($$renderer, {
						id: it.by,
						size: "sm",
						extra: s === 0 ? " wrote" : it.strokes ? " drew" : " guessed"
					});
					$$renderer.push(`<!----> <button${attr_class("btn small ghost svelte-5d8pza", void 0, { "on": v().myHearts.includes(key) })}>❤️ ${escape_html(v().heartCount[key] || "")}</button></div> `);
					if (it.strokes) {
						$$renderer.push(`<!--[0--><div class="canvas small svelte-5d8pza">`);
						DrawCanvas($$renderer, { strokes: it.strokes });
						$$renderer.push(`<!----></div>`);
					} else $$renderer.push(`<!--[-1--><h2 class="svelte-5d8pza">“${escape_html(it.text)}”</h2>`);
					$$renderer.push(`<!--]--></div>`);
				}
				$$renderer.push(`<!--]--></div> `);
				if (room.isHost && v().phase === "reveal") $$renderer.push(`<!--[0--><div class="center mt"><button class="btn primary large">Reveal next →</button></div>`);
				else if (v().phase === "reveal") $$renderer.push(`<!--[1--><p class="center muted">The host is revealing…</p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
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
export { Telephone as default };

//# sourceMappingURL=Telephone.js.map