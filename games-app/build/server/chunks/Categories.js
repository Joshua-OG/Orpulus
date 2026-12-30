import { At as escape_html, St as attr, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Waiting } from "./Waiting.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Categories.svelte
function Categories($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const amPlayer = derived(() => players().some((p) => p.id === room.me));
		let answers = [];
		const iDone = derived(() => v().done.includes(room.me));
		const full = derived(() => answers.length && answers.every((a) => a.trim()));
		$$renderer.push(`<div class="cc"><div class="row between"><span class="chip">Round ${escape_html(v().round + 1)}/${escape_html(v().rounds)}</span> `);
		if (v().phase === "write") {
			$$renderer.push("<!--[0-->");
			Countdown($$renderer, {
				deadline: v().deadline,
				total: v().secs,
				size: tv ? "lg" : "md"
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <div class="center"><div class="letter pop svelte-1unjfya">${escape_html(v().letter)}</div><p class="muted">Everything must start with <b>${escape_html(v().letter)}</b></p></div> `);
		if (v().stoppedBy && v().phase === "write") $$renderer.push(`<!--[0--><p class="center alert">🛑 ${escape_html(nameOf(v().stoppedBy))} called STOP — 10 seconds!</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().phase === "write") {
			$$renderer.push("<!--[0-->");
			if (amPlayer()) {
				$$renderer.push(`<!--[0--><div class="narrow stack"><!--[-->`);
				const each_array = ensure_array_like(v().cats);
				for (let i = 0, $$length = each_array.length; i < $$length; i++) {
					let c = each_array[i];
					$$renderer.push(`<label class="cat svelte-1unjfya"><span>${escape_html(c)}</span><input${attr("value", answers[i])}${attr("disabled", iDone(), true)} maxlength="40"${attr("placeholder", v().letter + "…")} autocomplete="off"/></label>`);
				}
				$$renderer.push(`<!--]--> <div class="row"><button class="btn primary"${attr("disabled", iDone(), true)}>${escape_html(iDone() ? "Locked ✅" : "Lock in")}</button> <button class="btn bad"${attr("disabled", !full() || iDone(), true)}>🛑 STOP!</button></div></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="mt">`);
			Waiting($$renderer, {
				done: v().done,
				label: "finished"
			});
			$$renderer.push(`<!----></div>`);
		} else if (v().answers) {
			$$renderer.push(`<!--[1--><p class="center muted">${escape_html(v().phase === "review" ? "Tap an answer to veto it (majority vetoes = 0 points)." : "Scores!")}</p> <div class="table-wrap svelte-1unjfya"><table class="svelte-1unjfya"><thead><tr><th class="svelte-1unjfya">Category</th><!--[-->`);
			const each_array_1 = ensure_array_like(players());
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let p = each_array_1[$$index_1];
				$$renderer.push(`<th class="svelte-1unjfya">`);
				PlayerChip($$renderer, {
					id: p.id,
					size: "sm"
				});
				$$renderer.push(`<!----></th>`);
			}
			$$renderer.push(`<!--]--></tr></thead><tbody><!--[-->`);
			const each_array_2 = ensure_array_like(v().cats);
			for (let i = 0, $$length = each_array_2.length; i < $$length; i++) {
				let c = each_array_2[i];
				$$renderer.push(`<tr><td class="dim svelte-1unjfya">${escape_html(c)}</td><!--[-->`);
				const each_array_3 = ensure_array_like(players());
				for (let $$index_2 = 0, $$length = each_array_3.length; $$index_2 < $$length; $$index_2++) {
					var _v$result, _v$challenges, _v$challenges2, _v$answers$p$id, _v$answers$p$id2;
					let p = each_array_3[$$index_2];
					const key = `${p.id}:${i}`;
					const r = (_v$result = v().result) === null || _v$result === void 0 ? void 0 : _v$result[key];
					const vetoes = ((_v$challenges = v().challenges) === null || _v$challenges === void 0 || (_v$challenges = _v$challenges[key]) === null || _v$challenges === void 0 ? void 0 : _v$challenges.length) || 0;
					$$renderer.push(`<td class="svelte-1unjfya"><button${attr_class("ans svelte-1unjfya", void 0, {
						"vetoed": vetoes,
						"mine": (_v$challenges2 = v().challenges) === null || _v$challenges2 === void 0 || (_v$challenges2 = _v$challenges2[key]) === null || _v$challenges2 === void 0 ? void 0 : _v$challenges2.includes(room.me),
						"pts": r === null || r === void 0 ? void 0 : r.pts,
						"zero": r && !r.pts
					})}${attr("disabled", v().phase !== "review" || p.id === room.me || !((_v$answers$p$id = v().answers[p.id]) === null || _v$answers$p$id === void 0 ? void 0 : _v$answers$p$id[i]), true)}>${escape_html(((_v$answers$p$id2 = v().answers[p.id]) === null || _v$answers$p$id2 === void 0 ? void 0 : _v$answers$p$id2[i]) || "—")} `);
					if (vetoes) $$renderer.push(`<!--[0--><span class="small">👎${escape_html(vetoes)}</span>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					if (r) $$renderer.push(`<!--[0--><span class="small">${escape_html(r.pts ? `+${r.pts}` : r.why)}</span>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></button></td>`);
				}
				$$renderer.push(`<!--]--></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table></div> `);
			if (room.isHost) {
				$$renderer.push(`<!--[0--><div class="center mt">`);
				if (v().phase === "review") $$renderer.push(`<!--[0--><button class="btn primary">Score the round</button>`);
				else if (v().phase === "scored") $$renderer.push(`<!--[1--><button class="btn primary">${escape_html(v().round + 1 >= v().rounds ? "Final results" : "Next round →")}</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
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
	});
}
export { Categories as default };

//# sourceMappingURL=Categories.js.map