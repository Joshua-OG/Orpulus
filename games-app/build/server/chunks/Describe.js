import { At as escape_html, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Submit } from "./Submit.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, t as Err } from "./Err.js";
// src/lib/games/ui/Describe.svelte
function Describe($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		derived(() => room.data.players.filter((p) => !p.spectator));
		const isD = derived(() => v().describer === room.me);
		let text = "";
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<div class="ds"><div class="row between"><span class="chip">Turn ${escape_html(v().turnNo)}/${escape_html(v().totalTurns)}</span>`);
			if (v().phase === "turn") {
				$$renderer.push("<!--[0-->");
				Countdown($$renderer, {
					deadline: v().deadline,
					total: v().secs,
					size: tv ? "lg" : "md"
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <div class="center mt">`);
			PlayerChip($$renderer, {
				id: v().describer,
				size: "lg",
				extra: v().act ? " is acting 🎭" : " is describing 🗣️"
			});
			$$renderer.push(`<!----></div> `);
			if (v().phase === "break") {
				$$renderer.push(`<!--[0--><div class="center mt2">`);
				if (isD()) $$renderer.push(`<!--[0--><p class="big">You're up! ${escape_html(v().act ? "Act it out — no words, no sounds!" : "Describe the word — but don't say any of the forbidden ones!")}</p><button class="btn primary xl">▶ Start my turn</button>`);
				else $$renderer.push(`<!--[-1--><p class="big muted">Get ready to guess…</p>`);
				$$renderer.push(`<!--]--></div>`);
			} else if (v().phase === "turn") {
				$$renderer.push("<!--[1-->");
				if (isD() && !tv) {
					$$renderer.push(`<!--[0--><div class="panel glow center card pop svelte-otwmwx"><h1 class="svelte-otwmwx">${escape_html(v().card.word)}</h1> `);
					if (v().card.bans) {
						$$renderer.push(`<!--[0--><div class="bans svelte-otwmwx"><!--[-->`);
						const each_array = ensure_array_like(v().card.bans);
						for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
							let b = each_array[$$index];
							$$renderer.push(`<span class="ban svelte-otwmwx">🚫 ${escape_html(b)}</span>`);
						}
						$$renderer.push(`<!--]--></div>`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></div> <div class="row mt" style="justify-content:center"><button class="btn good large">✅ Got it!</button> <button class="btn large">⏭ Pass</button></div> `);
					$$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				} else {
					$$renderer.push("<!--[-1-->");
					if (!v().act) {
						$$renderer.push(`<!--[0--><div class="narrow mt">`);
						Submit($$renderer, {
							placeholder: "Type your guess…",
							maxlength: 40,
							button: "Guess",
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
						$$renderer.push(`<!----></div> <div class="center mt"><button class="btn small bad">🚨 Buzz! They said a forbidden word (${escape_html(v().buzzes.length)})</button></div>`);
					} else $$renderer.push(`<!--[-1--><p class="center big muted mt">Shout your guesses! 📣</p>`);
					$$renderer.push(`<!--]--> <div class="guesses mt svelte-otwmwx"><!--[-->`);
					const each_array_2 = ensure_array_like(v().guesses.slice(0, 6));
					for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
						var _room$player;
						let g = each_array_2[$$index_2];
						$$renderer.push(`<span${attr_class("chip svelte-otwmwx", void 0, { "ok": g.ok })}>${escape_html((_room$player = room.player(g.by)) === null || _room$player === void 0 ? void 0 : _room$player.avatar)} ${escape_html(g.text)}</span>`);
					}
					$$renderer.push(`<!--]--></div>`);
				}
				$$renderer.push(`<!--]--> <div class="row mt" style="justify-content:center"><!--[-->`);
				const each_array_3 = ensure_array_like(v().turnLog);
				for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
					let l = each_array_3[$$index_3];
					$$renderer.push(`<span${attr_class("chip svelte-otwmwx", void 0, { "ok": l.ok })}>${escape_html(l.ok ? "✅" : l.buzzed ? "🚨" : "⏭")} ${escape_html(l.word)}</span>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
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
export { Describe as default };

//# sourceMappingURL=Describe.js.map