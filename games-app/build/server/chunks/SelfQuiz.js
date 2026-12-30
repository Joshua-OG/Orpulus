import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Waiting } from "./Waiting.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/SelfQuiz.svelte
function SelfQuiz($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const amPlayer = derived(() => players().some((p) => p.id === room.me));
		let qs = [];
		const valid = derived(() => qs.every((q) => q.q.trim() && q.choices[0].trim() && q.choices.slice(1).some((c) => c.trim())));
		const COLORS = [
			"#ef4444",
			"#3b82f6",
			"#eab308",
			"#22c55e"
		];
		$$renderer.push(`<div class="sq"><div class="row between"><span class="chip">${escape_html(v().phase === "write" ? "✍️ Write your questions" : `Question ${v().index + 1}/${v().total}`)}</span>`);
		Countdown($$renderer, {
			deadline: v().deadline,
			total: v().secs
		});
		$$renderer.push(`<!----></div> `);
		if (v().phase === "write") {
			$$renderer.push("<!--[0-->");
			if (amPlayer() && !v().iWrote) {
				$$renderer.push(`<!--[0--><p class="muted center">Write ${escape_html(v().perPlayer)} question${escape_html(v().perPlayer > 1 ? "s" : "")} about yourself. First answer = the right one.</p> <div class="stack narrow"><!--[-->`);
				const each_array = ensure_array_like(qs);
				for (let i = 0, $$length = each_array.length; i < $$length; i++) {
					let q = each_array[i];
					$$renderer.push(`<div class="panel stack"><input${attr("value", q.q)} maxlength="160" placeholder="Question about you"/> <input${attr("value", q.choices[0])} maxlength="80" placeholder="✅ Right answer" class="right svelte-a8d9gn"/> <!--[-->`);
					const each_array_1 = ensure_array_like([
						1,
						2,
						3
					]);
					for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
						let j = each_array_1[$$index];
						$$renderer.push(`<input${attr("value", q.choices[j])} maxlength="80"${attr("placeholder", `❌ Wrong answer${j > 1 ? " (optional)" : ""}`)}/>`);
					}
					$$renderer.push(`<!--]--></div>`);
				}
				$$renderer.push(`<!--]--> <button class="btn primary"${attr("disabled", !valid(), true)}>Submit questions</button></div>`);
			} else if (v().iWrote) $$renderer.push(`<!--[1--><p class="center">✅ Your questions are in.</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="mt">`);
			Waiting($$renderer, {
				done: v().submitted,
				label: "writing"
			});
			$$renderer.push(`<!----></div>`);
		} else if (v().shown) {
			$$renderer.push(`<!--[1--><div class="center mt"><span class="muted">A question from</span> `);
			PlayerChip($$renderer, { id: v().shown.by });
			$$renderer.push(`<!----></div> <h1 class="center q svelte-a8d9gn">${escape_html(v().shown.q)}</h1> <div class="choice-grid"><!--[-->`);
			const each_array_2 = ensure_array_like(v().shown.choices);
			for (let i = 0, $$length = each_array_2.length; i < $$length; i++) {
				let c = each_array_2[i];
				$$renderer.push(`<button${attr_class("choice-btn svelte-a8d9gn", void 0, {
					"selected": v().myAnswer === i,
					"correct": v().shown.answer === i
				})}${attr_style(`border-left:6px solid ${stringify(COLORS[i])}`)}${attr("disabled", v().phase !== "answer" || v().shown.by === room.me || v().myAnswer !== void 0 || !amPlayer(), true)}>${escape_html(c)} `);
				if (v().answers) {
					$$renderer.push(`<!--[0--><span><!--[-->`);
					const each_array_3 = ensure_array_like(Object.entries(v().answers).filter(([, a]) => a === i));
					for (let $$index_2 = 0, $$length = each_array_3.length; $$index_2 < $$length; $$index_2++) {
						var _room$player;
						let [id] = each_array_3[$$index_2];
						$$renderer.push(`<!---->${escape_html((_room$player = room.player(id)) === null || _room$player === void 0 ? void 0 : _room$player.avatar)}`);
					}
					$$renderer.push(`<!--]--></span>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></button>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (v().phase === "answer") {
				$$renderer.push("<!--[0-->");
				if (v().shown.by === room.me) $$renderer.push(`<!--[0--><p class="center muted">This is your question — watch them squirm 😏</p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="mt">`);
				Waiting($$renderer, {
					done: v().answered,
					among: players().map((p) => p.id).filter((id) => id !== v().shown.by),
					label: "answering"
				});
				$$renderer.push(`<!----></div>`);
			} else if (v().gained) {
				$$renderer.push(`<!--[1--><div class="row mt" style="justify-content:center">`);
				const each_array_4 = ensure_array_like(Object.entries(v().gained));
				if (each_array_4.length !== 0) {
					$$renderer.push("<!--[-->");
					for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
						let [id, g] = each_array_4[$$index_4];
						$$renderer.push(`<span class="chip">${escape_html(nameOf(id))} +${escape_html(g)}</span>`);
					}
				} else $$renderer.push(`<!--[!--><span class="muted">Nobody got it!</span>`);
				$$renderer.push(`<!--]--></div>`);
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
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { SelfQuiz as default };

//# sourceMappingURL=SelfQuiz.js.map