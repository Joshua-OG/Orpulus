import { At as escape_html, St as attr, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Waiting } from "./Waiting.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/HowWell.svelte
function HowWell($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const isSubject = derived(() => v().subject === room.me);
		const amPlayer = derived(() => players().some((p) => p.id === room.me));
		$$renderer.push(`<div class="hw"><div class="row between"><span class="chip">Q ${escape_html(v().round + 1)}/${escape_html(v().rounds)}</span>`);
		Countdown($$renderer, {
			deadline: v().deadline,
			total: v().secs
		});
		$$renderer.push(`<!----></div> <div class="center mt">`);
		PlayerChip($$renderer, {
			id: v().subject,
			size: "lg",
			extra: " is in the spotlight 🔦"
		});
		$$renderer.push(`<!----></div> <h1 class="center q svelte-rwi64s">${escape_html(isSubject() ? v().q.replaceAll("my", "your").replaceAll(" I ", " you ") : v().q.replaceAll(" my ", ` ${nameOf(v().subject)}'s `).replaceAll("I ", `${nameOf(v().subject)} `))}</h1> <p class="center muted">${escape_html(isSubject() ? "Answer honestly!" : `Guess what ${nameOf(v().subject)} picks`)}</p> <div class="choice-grid"><!--[-->`);
		const each_array = ensure_array_like(v().choices);
		for (let i = 0, $$length = each_array.length; i < $$length; i++) {
			let c = each_array[i];
			const correct = v().reveal && v().reveal.answer === i;
			$$renderer.push(`<button${attr_class("choice-btn svelte-rwi64s", void 0, {
				"selected": v().myPick === i,
				"correct": correct
			})}${attr("disabled", v().phase !== "answer" || !amPlayer(), true)}>${escape_html(c)} `);
			if (v().guesses) {
				$$renderer.push(`<!--[0--><span class="who svelte-rwi64s"><!--[-->`);
				const each_array_1 = ensure_array_like(Object.entries(v().guesses).filter(([, g]) => g === i));
				for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
					var _room$player;
					let [id] = each_array_1[$$index];
					$$renderer.push(`<!---->${escape_html((_room$player = room.player(id)) === null || _room$player === void 0 ? void 0 : _room$player.avatar)}`);
				}
				$$renderer.push(`<!--]--></span>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></button>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (v().phase === "answer") {
			$$renderer.push(`<!--[0--><div class="mt"><p class="center small">${escape_html(v().subjectDone ? `✅ ${nameOf(v().subject)} has answered` : `⏳ waiting for ${nameOf(v().subject)}`)}</p> `);
			Waiting($$renderer, {
				done: v().guessed,
				among: players().map((p) => p.id).filter((id) => id !== v().subject),
				label: "guessing"
			});
			$$renderer.push(`<!----></div>`);
		} else if (v().reveal) $$renderer.push(`<!--[1--><p class="center big pop">${escape_html(v().reveal.right.length ? `${v().reveal.right.map(nameOf).join(", ")} know${v().reveal.right.length === 1 ? "s" : ""} ${nameOf(v().subject)} well! 💯` : "Nobody got it! 😅")}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (room.isHost && v().phase !== "done") $$renderer.push(`<!--[0--><div class="center mt"><button class="btn small ghost">⏭ Skip</button></div>`);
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
export { HowWell as default };

//# sourceMappingURL=HowWell.js.map