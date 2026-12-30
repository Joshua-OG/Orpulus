import { At as escape_html, St as attr, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Waiting } from "./Waiting.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/TwoTruths.svelte
function TwoTruths($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const amPlayer = derived(() => players().some((p) => p.id === room.me));
		let items = [
			"",
			"",
			""
		];
		let lie = 2;
		const ready = derived(() => items.every((t) => t.trim()));
		const isSubject = derived(() => v().subject === room.me);
		$$renderer.push(`<div class="tt"><div class="row between"><span class="chip">${escape_html(v().phase === "write" ? "✍️ Writing" : `Player ${v().index + 1}/${v().total}`)}</span> `);
		Countdown($$renderer, {
			deadline: v().deadline,
			total: v().secs
		});
		$$renderer.push(`<!----></div> `);
		if (v().phase === "write") {
			$$renderer.push(`<!--[0--><h2 class="center">Write two truths and one lie about yourself</h2> `);
			if (amPlayer() && !v().mine) {
				$$renderer.push(`<!--[0--><div class="narrow stack"><!--[-->`);
				const each_array = ensure_array_like(items);
				for (let i = 0, $$length = each_array.length; i < $$length; i++) {
					each_array[i];
					$$renderer.push(`<div class="row line svelte-60363u"><input${attr("value", items[i])} maxlength="160"${attr("placeholder", i === lie ? "The lie (make it believable!)" : "Something true")} class="svelte-60363u"/> <button${attr_class("btn small", void 0, { "bad": lie === i })}>${escape_html(lie === i ? "🤥 Lie" : "✅ True")}</button></div>`);
				}
				$$renderer.push(`<!--]--> <button class="btn primary"${attr("disabled", !ready(), true)}>Lock in</button> <p class="dim small">Tip: make your lie boring and your truths outrageous.</p></div>`);
			} else if (v().mine) $$renderer.push(`<!--[1--><p class="center">Locked in ✅</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="mt">`);
			Waiting($$renderer, {
				done: v().submitted,
				label: "writing"
			});
			$$renderer.push(`<!----></div>`);
		} else if (v().phase === "vote" || v().phase === "reveal") {
			$$renderer.push(`<!--[1--><div class="center">`);
			PlayerChip($$renderer, {
				id: v().subject,
				size: "lg"
			});
			$$renderer.push(`<!----><p class="muted">${escape_html(v().phase === "vote" ? "Which one is the lie?" : "The lie was…")}</p></div> <div class="stack narrow"><!--[-->`);
			const each_array_1 = ensure_array_like(v().shown);
			for (let i = 0, $$length = each_array_1.length; i < $$length; i++) {
				let s = each_array_1[i];
				const isLie = v().reveal && v().reveal.lie === i;
				$$renderer.push(`<button${attr_class("opt svelte-60363u", void 0, {
					"picked": v().myVote === i,
					"lie": isLie,
					"truth": v().reveal && !isLie
				})}${attr("disabled", v().phase !== "vote" || isSubject() || !amPlayer(), true)}><span>${escape_html(s)}</span> `);
				if (v().votes) {
					$$renderer.push(`<!--[0--><span class="row"><!--[-->`);
					const each_array_2 = ensure_array_like(Object.entries(v().votes).filter(([, c]) => c === i));
					for (let $$index_1 = 0, $$length = each_array_2.length; $$index_1 < $$length; $$index_1++) {
						let [id] = each_array_2[$$index_1];
						$$renderer.push(`<span class="badge">${escape_html(nameOf(id))}</span>`);
					}
					$$renderer.push(`<!--]--></span>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (v().reveal) $$renderer.push(`<!--[0--><b>${escape_html(isLie ? "🤥 LIE" : "✅")}</b>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></button>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (isSubject() && v().phase === "vote") $$renderer.push(`<!--[0--><p class="center muted">Poker face! 😐</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().phase === "vote") {
				$$renderer.push(`<!--[0--><div class="mt">`);
				Waiting($$renderer, {
					done: v().voted,
					among: players().map((p) => p.id).filter((id) => id !== v().subject),
					label: "voting"
				});
				$$renderer.push(`<!----></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().reveal) {
				$$renderer.push(`<!--[0--><p class="center big pop">${escape_html(v().reveal.fooled.length ? `${nameOf(v().subject)} fooled ${v().reveal.fooled.length}!` : "Nobody was fooled! 🕵️")}`);
				if (v().sips) $$renderer.push(`<!--[0-->${escape_html(v().reveal.fooled.length ? "Fooled players sip 🍺" : `${nameOf(v().subject)} sips twice 🍺`)}`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></p>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (room.isHost && v().phase !== "done") $$renderer.push(`<!--[0--><div class="center mt"><button class="btn small ghost">⏭ Skip ahead</button></div>`);
		else $$renderer.push("<!--[-1-->");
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
	});
}
export { TwoTruths as default };

//# sourceMappingURL=TwoTruths.js.map