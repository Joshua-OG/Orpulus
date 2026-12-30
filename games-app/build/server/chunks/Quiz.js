import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Waiting } from "./Waiting.js";
import { t as Submit } from "./Submit.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, t as Err } from "./Err.js";
// src/lib/games/ui/Quiz.svelte
function Quiz($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const q = derived(() => v().question);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const amPlayer = derived(() => players().some((p) => p.id === room.me));
		const mine = derived(() => {
			var _v$outcomes;
			return (_v$outcomes = v().outcomes) === null || _v$outcomes === void 0 ? void 0 : _v$outcomes[room.me];
		});
		const COLORS = [
			"#ef4444",
			"#3b82f6",
			"#eab308",
			"#22c55e"
		];
		const SHAPES = [
			"▲",
			"◆",
			"●",
			"■"
		];
		let typed = "";
		const ordinal = (n) => n + 1;
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<div${attr_class("quiz svelte-1hifcep", void 0, { "kids": v().kids })}><div class="row between"><span class="chip">Question ${escape_html(ordinal(v().index))}/${escape_html(v().total)}`);
			if (q().category) $$renderer.push(`<!--[0-->· ${escape_html(q().category)}`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></span> `);
			Countdown($$renderer, {
				deadline: v().deadline,
				total: v().secs,
				size: tv ? "lg" : "md"
			});
			$$renderer.push(`<!----></div> <div class="qbox center svelte-1hifcep"><!---->`);
			$$renderer.push(`<h2${attr_class("qtext pop svelte-1hifcep", void 0, { "big": q().big })}>${escape_html(q().q)}</h2>`);
			$$renderer.push(`<!----> `);
			if (q().hint) $$renderer.push(`<!--[0--><p class="muted big">“${escape_html(q().hint)}”</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().speak || q().say) $$renderer.push(`<!--[0--><button class="btn small ghost">🔊 Hear it again</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			if (q().type === "type") {
				$$renderer.push(`<!--[0--><div class="narrow">`);
				if (v().phase === "question") {
					$$renderer.push("<!--[0-->");
					if (amPlayer() && !v().myAnswer) {
						$$renderer.push("<!--[0-->");
						Submit($$renderer, {
							placeholder: `${q().letters} letters…`,
							maxlength: 40,
							button: "Lock in",
							onsubmit: (t) => act("answer", { text: t }),
							get value() {
								return typed;
							},
							set value($$value) {
								typed = $$value;
								$$settled = false;
							}
						});
					} else if (v().myAnswer) $$renderer.push(`<!--[1--><p class="center">Locked in: <b>${escape_html(v().myAnswer.text)}</b></p>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				} else $$renderer.push(`<!--[-1--><p class="center big">The spelling is <b class="good svelte-1hifcep">${escape_html(q().text)}</b></p>`);
				$$renderer.push(`<!--]--></div>`);
			} else {
				$$renderer.push(`<!--[-1--><!---->`);
				{
					$$renderer.push(`<div${attr_class("answers stagger svelte-1hifcep", void 0, { "tvgrid": tv })}><!--[-->`);
					const each_array = ensure_array_like(q().choices);
					for (let i = 0, $$length = each_array.length; i < $$length; i++) {
						var _v$myAnswer;
						let c = each_array[i];
						const chosen = ((_v$myAnswer = v().myAnswer) === null || _v$myAnswer === void 0 ? void 0 : _v$myAnswer.choice) === i;
						const right = v().phase !== "question" && q().answer === i;
						const wrong = v().phase !== "question" && chosen && q().answer !== i;
						$$renderer.push(`<button${attr_class("ans svelte-1hifcep", void 0, {
							"chosen": chosen,
							"right": right,
							"wrong": wrong,
							"dim": v().phase !== "question" && !right
						})}${attr_style(`--c:${stringify(COLORS[i % 4])}`)}${attr("disabled", v().phase !== "question" || !!v().myAnswer || !amPlayer(), true)}><span class="shape svelte-1hifcep">${escape_html(SHAPES[i % 4])}</span><span>${escape_html(c)}</span> `);
						if (v().phase !== "question" && v().outcomes) {
							$$renderer.push(`<!--[0--><span class="who svelte-1hifcep"><!--[-->`);
							const each_array_1 = ensure_array_like(players().filter((p) => {
								var _v$outcomes$p$id;
								return ((_v$outcomes$p$id = v().outcomes[p.id]) === null || _v$outcomes$p$id === void 0 ? void 0 : _v$outcomes$p$id.choice) === i;
							}));
							for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
								let p = each_array_1[$$index];
								$$renderer.push(`<span${attr("title", p.name)} class="svelte-1hifcep">${escape_html(p.avatar)}</span>`);
							}
							$$renderer.push(`<!--]--></span>`);
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--></button>`);
					}
					$$renderer.push(`<!--]--></div>`);
				}
				$$renderer.push(`<!---->`);
			}
			$$renderer.push(`<!--]--> `);
			if (v().phase === "question") {
				$$renderer.push(`<!--[0--><div class="mt">`);
				Waiting($$renderer, {
					done: v().answered,
					among: players().map((p) => p.id),
					label: "answered"
				});
				$$renderer.push(`<!----></div> `);
				if (room.isHost) $$renderer.push(`<!--[0--><div class="center mt"><button class="btn small ghost">Reveal now</button></div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else if (v().phase === "reveal") {
				$$renderer.push("<!--[1-->");
				if (mine()) {
					$$renderer.push(`<!--[0--><div class="center mt pop">`);
					if (mine().correct) $$renderer.push(`<!--[0--><p class="big good svelte-1hifcep">✅ +${escape_html(mine().pts)} ${escape_html(mine().streak > 1 ? `· 🔥 ${mine().streak} streak` : "")}</p>`);
					else {
						$$renderer.push(`<!--[-1--><p class="big bad svelte-1hifcep">${escape_html(mine().answered ? "❌ Not quite" : "⏰ Too slow")}${escape_html(v().drink ? " — take a sip 🍺" : "")}</p> `);
						if (mine().forfeit) $$renderer.push(`<!--[0--><div class="alert">💋 Forfeit: <b>${escape_html(mine().forfeit)}</b> <span class="dim small">(always your choice — pick the alternative any time)</span></div>`);
						else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]-->`);
					}
					$$renderer.push(`<!--]--></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (room.isHost) $$renderer.push(`<!--[0--><div class="center mt"><button class="btn primary">${escape_html(v().index + 1 >= v().total ? "Final results →" : "Next question →")}</button></div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="mt2">`);
			Scoreboard($$renderer, {
				scores: v().scores,
				highlight: room.me,
				compact: true
			});
			$$renderer.push(`<!----></div> `);
			if (v().sips) {
				$$renderer.push(`<!--[0--><details class="mt"><summary class="muted">🍺 Sips</summary>`);
				Scoreboard($$renderer, {
					scores: v().sips,
					label: "🍺",
					compact: true,
					lowWins: true
				});
				$$renderer.push(`<!----></details>`);
			} else $$renderer.push("<!--[-1-->");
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
export { Quiz as default };

//# sourceMappingURL=Quiz.js.map