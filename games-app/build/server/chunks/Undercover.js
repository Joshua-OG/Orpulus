import { At as escape_html, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Waiting } from "./Waiting.js";
import { t as Submit } from "./Submit.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Undercover.svelte
function Undercover($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const alive = derived(() => v().order.filter((id) => v().alive[id]));
		const ROLE = {
			civilian: "🙂 Civilian",
			undercover: "🎭 Undercover",
			white: "👻 Mr. White"
		};
		$$renderer.push(`<div class="uc"><div class="row between"><span class="chip">Round ${escape_html(v().round)}</span>`);
		if (v().phase !== "over") {
			$$renderer.push("<!--[0-->");
			Countdown($$renderer, {
				deadline: v().deadline,
				total: v().secs
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> `);
		if (!tv && v().phase !== "over" && v().alive[room.me] !== void 0) {
			$$renderer.push(`<!--[0--><button class="word panel glow center svelte-16k5tsp">`);
			if (v().isWhite) $$renderer.push(`<!--[1--><h2>👻 You are Mr. White</h2><p class="small">You have no word. Listen, bluff, and guess the civilians' word if caught.</p>`);
			else $$renderer.push(`<!--[-1--><div class="dim small">Your secret word</div><h1 class="svelte-16k5tsp">${escape_html(v().myWord)}</h1><p class="dim small">Someone may have a slightly different word…</p>`);
			$$renderer.push(`<!--]--></button>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().lastOut && v().phase !== "over") {
			$$renderer.push(`<!--[0--><p class="center">${escape_html(v().lastOut.tie ? "⚖️ Tie vote — nobody left. Another round!" : `🚪 ${nameOf(v().lastOut.id)} was out: ${ROLE[v().lastOut.role]}`)}`);
			if (v().lastOut.guess) $$renderer.push(`<!--[0-->— guessed “${escape_html(v().lastOut.guess)}” ❌`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="clues mt svelte-16k5tsp"><!--[-->`);
		const each_array = ensure_array_like(v().order);
		for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
			let id = each_array[$$index_1];
			$$renderer.push(`<div${attr_class("row clue svelte-16k5tsp", void 0, {
				"out": !v().alive[id],
				"speaking": v().phase === "clue" && v().speaker === id
			})}>`);
			PlayerChip($$renderer, {
				id,
				size: "sm",
				dim: !v().alive[id]
			});
			$$renderer.push(`<!----> `);
			if (v().outRoles[id]) $$renderer.push(`<!--[0--><span class="badge">${escape_html(ROLE[v().outRoles[id]])}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <span class="spacer"></span> <!--[-->`);
			const each_array_1 = ensure_array_like(Object.keys(v().clues));
			for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
				let r = each_array_1[$$index];
				if (v().clues[r][id]) $$renderer.push(`<!--[0--><span class="chip">${escape_html(v().clues[r][id])}</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (v().phase === "clue") {
			$$renderer.push("<!--[0-->");
			if (v().speaker === room.me) {
				$$renderer.push(`<!--[0--><p class="center big">Your turn: describe your word in a word or two.</p> <div class="narrow">`);
				Submit($$renderer, {
					placeholder: "A short clue…",
					maxlength: 40,
					onsubmit: (t) => act("clue", { text: t }),
					button: "Say it"
				});
				$$renderer.push(`<!----></div>`);
			} else $$renderer.push(`<!--[-1--><p class="center muted">🎤 ${escape_html(nameOf(v().speaker))} is giving a clue…</p>`);
			$$renderer.push(`<!--]-->`);
		} else if (v().phase === "vote") {
			$$renderer.push(`<!--[1--><h3 class="center">Who is the impostor?</h3> `);
			if (v().alive[room.me] && !tv) {
				$$renderer.push(`<!--[0--><div class="row" style="justify-content:center"><!--[-->`);
				const each_array_2 = ensure_array_like(alive().filter((id) => id !== room.me));
				for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
					var _room$player;
					let id = each_array_2[$$index_2];
					$$renderer.push(`<button${attr_class("btn", void 0, { "selected": v().myVote === id })}>${escape_html((_room$player = room.player(id)) === null || _room$player === void 0 ? void 0 : _room$player.avatar)} ${escape_html(nameOf(id))}</button>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			Waiting($$renderer, {
				done: v().voted,
				among: alive(),
				label: "voting"
			});
			$$renderer.push(`<!---->`);
		} else if (v().phase === "whiteGuess") {
			var _v$lastOut;
			$$renderer.push("<!--[2-->");
			if (((_v$lastOut = v().lastOut) === null || _v$lastOut === void 0 ? void 0 : _v$lastOut.id) === room.me) {
				$$renderer.push(`<!--[0--><p class="center big">👻 Last chance! Guess the civilians' word:</p> <div class="narrow">`);
				Submit($$renderer, {
					placeholder: "The word is…",
					maxlength: 40,
					onsubmit: (t) => act("whiteGuess", { text: t }),
					button: "Guess"
				});
				$$renderer.push(`<!----></div>`);
			} else $$renderer.push(`<!--[-1--><p class="center big">👻 Mr. White is guessing the word…</p>`);
			$$renderer.push(`<!--]-->`);
		} else if (v().phase === "over") {
			$$renderer.push(`<!--[3--><div class="center mt2 pop"><h1>${escape_html(v().winner === "civilians" ? "🙂 Civilians win!" : v().winner === "white" ? "👻 Mr. White wins!" : "🎭 The impostors win!")}</h1> <p>${escape_html(v().why)}</p> <p>Civilians: <b>${escape_html(v().words.civilian)}</b> · Undercover: <b>${escape_html(v().words.undercover)}</b></p> <div class="row" style="justify-content:center"><!--[-->`);
			const each_array_3 = ensure_array_like(Object.entries(v().roles));
			for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
				let [id, r] = each_array_3[$$index_3];
				$$renderer.push(`<span class="chip">${escape_html(nameOf(id))} · ${escape_html(ROLE[r])}</span>`);
			}
			$$renderer.push(`<!--]--></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (room.isHost && ["clue", "vote"].includes(v().phase)) $$renderer.push(`<!--[0--><div class="center mt"><button class="btn small ghost">⏭ Skip</button></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Undercover as default };

//# sourceMappingURL=Undercover.js.map