import { At as escape_html, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Submit } from "./Submit.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, t as Err } from "./Err.js";
// src/lib/games/ui/Survey.svelte
function Survey($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const amPlayer = derived(() => room.data.players.some((p) => p.id === room.me && !p.spectator));
		const left = derived(() => v().maxGuesses - v().myGuesses.length);
		let text = "";
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<div class="sv"><div class="row between"><span class="chip">📋 Survey ${escape_html(v().round + 1)}/${escape_html(v().rounds)}</span>`);
			if (v().phase === "guess") {
				$$renderer.push("<!--[0-->");
				Countdown($$renderer, {
					deadline: v().deadline,
					total: v().secs
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <h1 class="center q svelte-murpn0">${escape_html(v().question)}</h1> <div class="board svelte-murpn0"><!--[-->`);
			const each_array = ensure_array_like(v().board);
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				let b = each_array[i];
				$$renderer.push(`<div${attr_class("slot svelte-murpn0", void 0, { "open": b.ans })}><span class="n svelte-murpn0">${escape_html(i + 1)}</span> `);
				if (b.ans) $$renderer.push(`<!--[0--><span class="a pop svelte-murpn0">${escape_html(b.ans)}</span><span class="p svelte-murpn0">${escape_html(b.pts)}</span>`);
				else $$renderer.push(`<!--[-1--><span class="a dim svelte-murpn0">• • •</span>`);
				$$renderer.push(`<!--]--> `);
				if (b.by.length) $$renderer.push(`<!--[0--><span class="by svelte-murpn0">${escape_html(b.by.map((id) => {
					var _room$player;
					return (_room$player = room.player(id)) === null || _room$player === void 0 ? void 0 : _room$player.avatar;
				}).join(""))}</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (v().phase === "guess" && amPlayer()) {
				$$renderer.push(`<!--[0--><div class="narrow mt">`);
				if (left() > 0) {
					$$renderer.push("<!--[0-->");
					Submit($$renderer, {
						placeholder: "Your guess…",
						maxlength: 40,
						button: `Guess (${left()} left)`,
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
				} else $$renderer.push(`<!--[-1--><p class="center muted">All guesses used — wait for the others.</p>`);
				$$renderer.push(`<!--]--> <div class="row mt"><!--[-->`);
				const each_array_1 = ensure_array_like(v().myGuesses);
				for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
					let g = each_array_1[$$index_1];
					$$renderer.push(`<span${attr_class("chip svelte-murpn0", void 0, { "hit": g.idx >= 0 })}>${escape_html(g.idx >= 0 ? "✅" : "❌")} ${escape_html(g.text)}</span>`);
				}
				$$renderer.push(`<!--]--></div></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (room.isHost) $$renderer.push(`<!--[0--><div class="center mt"><button class="btn primary">${escape_html(v().phase === "guess" ? "Reveal the board" : v().round + 1 >= v().rounds ? "Final results" : "Next survey →")}</button></div>`);
			else $$renderer.push("<!--[-1-->");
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
export { Survey as default };

//# sourceMappingURL=Survey.js.map