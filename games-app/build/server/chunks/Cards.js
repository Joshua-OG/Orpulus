import { At as escape_html, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as PlayingCard } from "./PlayingCard.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Cards.svelte
function Cards($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const mine = derived(() => v().player === room.me || room.isHost);
		const STAGES = [
			"Red/Black",
			"Higher/Lower",
			"Inside/Outside",
			"Suit"
		];
		$$renderer.push(`<div class="cards-game"><div class="row between"><div class="row">`);
		PlayerChip($$renderer, {
			id: v().player,
			size: tv ? "lg" : "md",
			extra: v().mode === "bus" ? " is riding the bus" : "'s turn"
		});
		$$renderer.push(`<!----></div> <span class="chip">🂠 ${escape_html(v().left)}</span></div> `);
		if (v().mode === "higherlower") {
			var _v$last, _v$last2;
			$$renderer.push(`<!--[0--><div class="center mt2"><div class="row" style="justify-content:center;gap:1.5rem">`);
			if ((_v$last = v().last) === null || _v$last === void 0 ? void 0 : _v$last.prev) {
				$$renderer.push("<!--[0-->");
				PlayingCard($$renderer, {
					card: v().last.prev,
					size: "md",
					faded: true
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <!---->`);
			PlayingCard($$renderer, {
				card: v().current,
				size: tv ? "xl" : "lg"
			});
			$$renderer.push(`<!----></div> <div class="mt"><span class="chip">🔥 Streak ${escape_html(v().streak)}</span></div> `);
			if (v().last && !v().last.passed) {
				$$renderer.push(`<!--[0--><p${attr_class("big pop svelte-1c55kkp", void 0, {
					"good": v().last.right,
					"bad": !v().last.right
				})}>`);
				if (v().last.right) {
					$$renderer.push(`<!--[0-->✅ ${escape_html(nameOf(v().last.by))} called ${escape_html(v().last.guess)}!`);
					if (v().last.same) $$renderer.push(`<!--[0-->Hand out 3 sips!`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				} else $$renderer.push(`<!--[-1-->❌ Wrong — ${escape_html(nameOf(v().last.by))} drinks ${escape_html(v().last.sips)}`);
				$$renderer.push(`<!--]--></p>`);
			} else if ((_v$last2 = v().last) === null || _v$last2 === void 0 ? void 0 : _v$last2.passed) $$renderer.push(`<!--[1--><p class="muted">${escape_html(nameOf(v().last.by))} banked their streak and passed.</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (mine()) {
				$$renderer.push(`<!--[0--><div class="row mt" style="justify-content:center"><button class="btn large primary">⬆️ Higher</button> <button class="btn large">🟰 Same</button> <button class="btn large primary">⬇️ Lower</button></div> `);
				if (v().streak >= 3) $$renderer.push(`<!--[0--><button class="btn ghost mt">🏦 Bank streak &amp; pass</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <p class="dim small mt">Wrong guess = drink one per card in your streak.</p>`);
			} else $$renderer.push(`<!--[-1--><p class="muted mt">Shout advice at ${escape_html(nameOf(v().player))}!</p>`);
			$$renderer.push(`<!--]--></div>`);
		} else {
			$$renderer.push(`<!--[-1--><div class="stages row mt svelte-1c55kkp"><!--[-->`);
			const each_array = ensure_array_like(STAGES);
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				let s = each_array[i];
				$$renderer.push(`<span${attr_class("chip svelte-1c55kkp", void 0, { "active": i === v().stage })}>${escape_html(i < v().stage ? "✅" : i + 1)} ${escape_html(s)}</span>`);
			}
			$$renderer.push(`<!--]--></div> <div class="row hand mt2 svelte-1c55kkp"><!--[-->`);
			const each_array_1 = ensure_array_like([
				0,
				1,
				2,
				3
			]);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let i = each_array_1[$$index_1];
				PlayingCard($$renderer, {
					card: v().hand[i] || null,
					size: tv ? "lg" : "md",
					faded: !v().hand[i]
				});
			}
			$$renderer.push(`<!--]--></div> <div class="center mt2">`);
			if (v().over) {
				$$renderer.push(`<!--[0--><p class="big">🚏 Everyone is off the bus!</p> `);
				if (room.isHost) $$renderer.push(`<!--[0--><button class="btn primary large">Show results</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else if (v().last) {
				$$renderer.push(`<!--[1--><p class="big pop">`);
				if (v().last.done) $$renderer.push(`<!--[0-->🎉 ${escape_html(nameOf(v().last.by))} got off the bus!`);
				else if (v().last.right) $$renderer.push(`<!--[1-->✅ Correct!`);
				else $$renderer.push(`<!--[-1-->❌ Wrong! Drink ${escape_html(v().last.sips)} and start over.`);
				$$renderer.push(`<!--]--></p> `);
				if (v().last.right && !v().last.done) {
					$$renderer.push(`<!--[0--><h3>${escape_html(v().question.q)}</h3> `);
					if (mine()) {
						$$renderer.push(`<!--[0--><div class="row" style="justify-content:center"><!--[-->`);
						const each_array_2 = ensure_array_like(v().question.choices);
						for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
							let [val, label] = each_array_2[$$index_2];
							$$renderer.push(`<button class="btn large">${escape_html(label)}</button>`);
						}
						$$renderer.push(`<!--]--></div>`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				} else if (mine()) $$renderer.push(`<!--[1--><button class="btn primary large">${escape_html(v().last.done ? "Next rider →" : "🔄 Start over")}</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else {
				$$renderer.push(`<!--[-1--><h3>${escape_html(v().question.q)}</h3> `);
				if (mine()) {
					$$renderer.push(`<!--[0--><div class="row" style="justify-content:center"><!--[-->`);
					const each_array_3 = ensure_array_like(v().question.choices);
					for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
						let [val, label] = each_array_3[$$index_3];
						$$renderer.push(`<button class="btn large">${escape_html(label)}</button>`);
					}
					$$renderer.push(`<!--]--></div>`);
				} else $$renderer.push(`<!--[-1--><p class="muted">Waiting for ${escape_html(nameOf(v().player))}…</p>`);
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]--> `);
			if (v().finished.length) $$renderer.push(`<!--[0--><p class="dim small mt">Off the bus: ${escape_html(v().finished.map((f) => `${nameOf(f.id)} (${f.attempts} cards)`).join(", "))}</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--> `);
		if (Object.keys(v().sips).length) {
			$$renderer.push(`<!--[0--><div class="mt2">`);
			Scoreboard($$renderer, {
				scores: v().sips,
				label: "🍺",
				compact: true,
				lowWins: true
			});
			$$renderer.push(`<!----></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Cards as default };

//# sourceMappingURL=Cards.js.map