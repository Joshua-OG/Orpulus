import { At as escape_html, St as attr, i as derived, l as stringify, o as ensure_array_like } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Waiting } from "./Waiting.js";
import { t as Submit } from "./Submit.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Spectrum.svelte
function Spectrum($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const isPsychic = derived(() => v().psychic === room.me);
		let dial = 50;
		const angle = (x) => -90 + x / 100 * 180;
		$$renderer.push(`<div class="sp"><div class="row between"><span class="chip">Round ${escape_html(v().round + 1)}/${escape_html(v().rounds)}</span>`);
		Countdown($$renderer, {
			deadline: v().deadline,
			total: v().secs
		});
		$$renderer.push(`<!----></div> <div class="center mt">`);
		PlayerChip($$renderer, {
			id: v().psychic,
			size: "lg",
			extra: " is the psychic 🔮"
		});
		$$renderer.push(`<!----></div> <div class="dialwrap svelte-u50hzj"><svg viewBox="-110 -110 220 120" class="dial svelte-u50hzj"><path d="M -100 0 A 100 100 0 0 1 100 0 Z" fill="#ffffff10" stroke="#ffffff30"></path>`);
		if (v().target !== null) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array = ensure_array_like([
				[17, "#3b82f655"],
				[10, "#22c55e77"],
				[4, "#fbbf24"]
			]);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let [w, c] = each_array[$$index];
				const a1 = angle(Math.max(0, v().target - w)) * Math.PI / 180;
				const a2 = angle(Math.min(100, v().target + w)) * Math.PI / 180;
				$$renderer.push(`<path${attr("d", `M 0 0 L ${stringify(100 * Math.sin(a1))} ${stringify(-100 * Math.cos(a1))} A 100 100 0 0 1 ${stringify(100 * Math.sin(a2))} ${stringify(-100 * Math.cos(a2))} Z`)}${attr("fill", c)}></path>`);
			}
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		if (v().guesses) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array_1 = ensure_array_like(Object.entries(v().guesses));
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				var _room$player$color, _room$player;
				let [id, g] = each_array_1[$$index_1];
				$$renderer.push(`<line x1="0" y1="0"${attr("x2", 95 * Math.sin(angle(g) * Math.PI / 180))}${attr("y2", -95 * Math.cos(angle(g) * Math.PI / 180))}${attr("stroke", (_room$player$color = (_room$player = room.player(id)) === null || _room$player === void 0 ? void 0 : _room$player.color) !== null && _room$player$color !== void 0 ? _room$player$color : "#fff")} stroke-width="2"></line>`);
			}
			$$renderer.push(`<!--]-->`);
		} else if (!isPsychic() && v().phase === "guess") $$renderer.push(`<!--[1--><line x1="0" y1="0"${attr("x2", 95 * Math.sin(angle(dial) * Math.PI / 180))}${attr("y2", -95 * Math.cos(angle(dial) * Math.PI / 180))} stroke="#f472b6" stroke-width="4" stroke-linecap="round"></line>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--><circle r="6" fill="#fff"></circle></svg> <div class="ends row between svelte-u50hzj"><b>⬅ ${escape_html(v().left)}</b><b>${escape_html(v().right)} ➡</b></div></div> `);
		if (v().clue) $$renderer.push(`<!--[0--><h2 class="center pop">“${escape_html(v().clue)}”</h2>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().phase === "clue") {
			$$renderer.push("<!--[0-->");
			if (isPsychic()) {
				$$renderer.push(`<!--[0--><p class="center muted">The target is at <b>${escape_html(v().target)}</b>. Give a clue that sits there between “${escape_html(v().left)}” and “${escape_html(v().right)}”.</p> <div class="narrow">`);
				Submit($$renderer, {
					placeholder: "e.g. A warm bath",
					maxlength: 80,
					onsubmit: (t) => act("clue", { text: t }),
					button: "Send clue"
				});
				$$renderer.push(`<!----></div>`);
			} else $$renderer.push(`<!--[-1--><p class="center muted">${escape_html(nameOf(v().psychic))} is thinking of a clue…</p>`);
			$$renderer.push(`<!--]-->`);
		} else if (v().phase === "guess") {
			$$renderer.push("<!--[1-->");
			if (!isPsychic() && v().myGuess === void 0) $$renderer.push(`<!--[0--><div class="narrow stack"><input type="range" min="0" max="100"${attr("value", dial)}/> <button class="btn primary">Lock dial at ${escape_html(dial)}</button></div>`);
			else if (v().myGuess !== void 0) $$renderer.push(`<!--[1--><p class="center">Locked at ${escape_html(v().myGuess)}</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="mt">`);
			Waiting($$renderer, {
				done: v().guessed,
				among: players().map((p) => p.id).filter((id) => id !== v().psychic),
				label: "guessing"
			});
			$$renderer.push(`<!----></div>`);
		} else if (v().reveal) {
			$$renderer.push(`<!--[2--><p class="center big">🎯 Target: <b>${escape_html(v().reveal.target)}</b></p> <div class="row" style="justify-content:center"><!--[-->`);
			const each_array_2 = ensure_array_like(Object.entries(v().reveal.gained));
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let [id, g] = each_array_2[$$index_2];
				$$renderer.push(`<span class="chip">${escape_html(nameOf(id))} +${escape_html(g)}</span>`);
			}
			$$renderer.push(`<!--]--></div>`);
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
export { Spectrum as default };

//# sourceMappingURL=Spectrum.js.map