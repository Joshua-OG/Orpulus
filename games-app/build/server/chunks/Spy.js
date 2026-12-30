import { At as escape_html, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Waiting } from "./Waiting.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Spy.svelte
function Spy($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		let crossed = {};
		$$renderer.push(`<div class="spy"><div class="row between"><span class="chip">🕵️ ${escape_html(v().nSpies)} spy${escape_html(v().nSpies > 1 ? "ies" : "")} among you</span>`);
		if (v().phase !== "over") {
			$$renderer.push("<!--[0-->");
			Countdown($$renderer, {
				deadline: v().deadline,
				total: v().secs,
				size: tv ? "lg" : "md"
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> `);
		if (v().phase === "over") {
			$$renderer.push(`<!--[0--><div class="center mt2 pop"><h1>${escape_html(v().winner === "spy" ? "🕵️ The spy wins!" : "🛡️ The agents win!")}</h1> <p class="big">${escape_html(v().why)}</p> <p>The location was <b>${escape_html(v().location)}</b>. Spy: ${escape_html(v().spies.map(nameOf).join(", "))}</p> <div class="row" style="justify-content:center"><!--[-->`);
			const each_array = ensure_array_like(Object.entries(v().roles));
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let [id, role] = each_array[$$index];
				$$renderer.push(`<span class="chip">${escape_html(nameOf(id))}: ${escape_html(role)}</span>`);
			}
			$$renderer.push(`<!--]--></div></div>`);
		} else {
			$$renderer.push("<!--[-1-->");
			if (!tv) {
				$$renderer.push(`<!--[0--><button class="card panel glow center svelte-1yhkxx4">`);
				if (v().isSpy) $$renderer.push(`<!--[1--><h1 class="svelte-1yhkxx4">🕵️ You are the SPY</h1><p>Blend in. Figure out the location from the questions.</p>`);
				else $$renderer.push(`<!--[-1--><div class="dim small">Location</div><h1 class="svelte-1yhkxx4">${escape_html(v().location)}</h1><div class="dim small">Your role</div><h3>${escape_html(v().role)}</h3>`);
				$$renderer.push(`<!--]--> <div class="dim tiny">Tap to ${escape_html("hide")}</div></button>`);
			} else $$renderer.push(`<!--[-1--><div class="center mt2"><h2>Ask each other questions about the location.</h2><p class="muted">One of you doesn't know where you are…</p></div>`);
			$$renderer.push(`<!--]--> <p class="center mt">🎤 `);
			PlayerChip($$renderer, { id: v().first });
			$$renderer.push(`<!----> asks the first question.</p> `);
			if (v().vote) {
				$$renderer.push(`<!--[0--><div class="alert mt pop"><b>${escape_html(nameOf(v().vote.by))}</b> accuses <b>${escape_html(nameOf(v().vote.target))}</b>! Everyone else must agree. `);
				if (v().vote.target !== room.me && !v().vote.yes.includes(room.me)) $$renderer.push(`<!--[0--><div class="row mt"><button class="btn good">👍 Agree</button><button class="btn bad">👎 Disagree</button></div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="small mt">Agreed: ${escape_html(v().vote.yes.map(nameOf).join(", "))}</div></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().phase === "play" && !v().vote && !tv) {
				$$renderer.push(`<!--[0--><details class="mt"><summary>☝️ Accuse someone</summary> <div class="row mt"><!--[-->`);
				const each_array_1 = ensure_array_like(players().filter((p) => p.id !== room.me));
				for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
					let p = each_array_1[$$index_1];
					$$renderer.push(`<button class="btn small">${escape_html(p.avatar)} ${escape_html(p.name)}</button>`);
				}
				$$renderer.push(`<!--]--></div></details>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().phase === "final") {
				$$renderer.push(`<!--[0--><h2 class="center mt">⏰ Time's up! Vote for the spy</h2> `);
				if (!v().myFinal) {
					$$renderer.push(`<!--[0--><div class="row" style="justify-content:center"><!--[-->`);
					const each_array_2 = ensure_array_like(players());
					for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
						let p = each_array_2[$$index_2];
						$$renderer.push(`<button class="btn">${escape_html(p.avatar)} ${escape_html(p.name)}</button>`);
					}
					$$renderer.push(`<!--]--></div>`);
				} else $$renderer.push(`<!--[-1--><p class="center">You voted ${escape_html(nameOf(v().myFinal))}</p>`);
				$$renderer.push(`<!--]--> `);
				Waiting($$renderer, {
					done: v().finalVoted,
					label: "voting"
				});
				$$renderer.push(`<!---->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().isSpy) {
				$$renderer.push(`<!--[0--><button class="btn warn block mt">🎯 I know the location!</button> `);
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else if (!tv) {
				$$renderer.push(`<!--[1--><details class="mt"><summary class="muted">🗺️ Possible locations (tap to cross off)</summary> <div class="places mt svelte-1yhkxx4"><!--[-->`);
				const each_array_4 = ensure_array_like(v().places);
				for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
					let pl = each_array_4[$$index_4];
					$$renderer.push(`<button${attr_class("chip svelte-1yhkxx4", void 0, { "x": crossed[pl] })}>${escape_html(pl)}</button>`);
				}
				$$renderer.push(`<!--]--></div></details>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Spy as default };

//# sourceMappingURL=Spy.js.map