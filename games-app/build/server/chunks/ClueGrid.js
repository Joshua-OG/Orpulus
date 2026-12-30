import { At as escape_html, St as attr, i as derived, l as stringify, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/ClueGrid.svelte
function ClueGrid($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		let word = "";
		let n = 1;
		const canGuess = derived(() => v().phase === "guess" && v().myTeam === v().turn && !v().isMaster);
		const TEAM = {
			red: "🔴 Red",
			blue: "🔵 Blue"
		};
		$$renderer.push(`<div class="cg">`);
		if (v().phase === "teams") {
			$$renderer.push(`<!--[0--><h2 class="center">Pick teams</h2> <div class="grid two"><!--[-->`);
			const each_array = ensure_array_like(["red", "blue"]);
			for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
				let t = each_array[$$index_1];
				$$renderer.push(`<div${attr_class(`panel team ${stringify(t)}`, "svelte-10y1z11")}><h3>${escape_html(TEAM[t])}</h3> <!--[-->`);
				const each_array_1 = ensure_array_like(v().teams[t]);
				for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
					let id = each_array_1[$$index];
					$$renderer.push(`<div class="row">`);
					PlayerChip($$renderer, {
						id,
						size: "sm"
					});
					$$renderer.push(`<!---->`);
					if (v().masters[t] === id) $$renderer.push(`<!--[0--><span class="badge">🧠 clue-giver</span>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></div>`);
				}
				$$renderer.push(`<!--]--> <div class="row mt">`);
				if (v().myTeam !== t) $$renderer.push(`<!--[0--><button class="btn small">Join</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (v().myTeam === t && v().masters[t] !== room.me) $$renderer.push(`<!--[0--><button class="btn small ghost">Be clue-giver</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div></div>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (room.isHost) $$renderer.push(`<!--[0--><div class="center mt"><button class="btn ghost">🔀 Shuffle teams</button> <button class="btn primary large">Start game</button></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push(`<!--[-1--><div class="row between"><span class="chip red svelte-10y1z11">🔴 ${escape_html(v().left.red)} left</span> <span class="chip">${escape_html(v().phase === "over" ? `🏆 ${TEAM[v().winner]} wins!` : `${TEAM[v().turn]}'s turn`)}</span> <span class="chip blue svelte-10y1z11">🔵 ${escape_html(v().left.blue)} left</span></div> `);
			if (v().clue) $$renderer.push(`<!--[0--><h2 class="center cluetxt pop svelte-10y1z11">“${escape_html(v().clue.word)}” × ${escape_html(v().clue.n === 0 ? "∞" : v().clue.n)} <span class="small dim">(${escape_html(v().guessesLeft)} guesses left)</span></h2>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().phase === "over") $$renderer.push(`<!--[0--><p class="center big">${escape_html(v().why)}</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div${attr_class("grid5 svelte-10y1z11", void 0, { "master": v().isMaster })}><!--[-->`);
			const each_array_2 = ensure_array_like(v().cards);
			for (let i = 0, $$length = each_array_2.length; i < $$length; i++) {
				var _c$k;
				let c = each_array_2[i];
				$$renderer.push(`<button${attr_class(`wc ${stringify((_c$k = c.k) !== null && _c$k !== void 0 ? _c$k : "")}`, "svelte-10y1z11", { "up": c.up })}${attr("disabled", !canGuess() || c.up, true)}>${escape_html(c.w)}`);
				if (c.up && c.by) {
					var _room$player;
					$$renderer.push(`<!--[0--><span class="by svelte-10y1z11">${escape_html((_room$player = room.player(c.by)) === null || _room$player === void 0 ? void 0 : _room$player.avatar)}</span>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></button>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (v().phase === "clue") {
				$$renderer.push("<!--[0-->");
				if (v().isMaster && v().myTeam === v().turn) $$renderer.push(`<!--[0--><div class="row narrow mt"><input${attr("value", word)} placeholder="One-word clue" maxlength="30" style="flex:2"/> <input type="number" min="0" max="9"${attr("value", n)} style="width:5rem"/> <button class="btn primary"${attr("disabled", !word.trim(), true)}>Give clue</button></div>`);
				else $$renderer.push(`<!--[-1--><p class="center muted mt">Waiting for ${escape_html(nameOf(v().masters[v().turn]))} to give a clue…</p>`);
				$$renderer.push(`<!--]-->`);
			} else if (v().phase === "guess") {
				$$renderer.push("<!--[1-->");
				if (canGuess()) $$renderer.push(`<!--[0--><div class="center mt"><button class="btn ghost">✋ End our turn</button></div>`);
				else $$renderer.push(`<!--[-1--><p class="center muted mt">${escape_html(TEAM[v().turn])} is guessing…</p>`);
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().history.length) {
				$$renderer.push(`<!--[0--><details class="mt"><summary class="muted">Clue history</summary><!--[-->`);
				const each_array_3 = ensure_array_like(v().history);
				for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
					let h = each_array_3[$$index_3];
					$$renderer.push(`<div class="small">${escape_html(TEAM[h.team])}: “${escape_html(h.word)}” ${escape_html(h.n)} → found ${escape_html(h.found)}</div>`);
				}
				$$renderer.push(`<!--]--></details>`);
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
export { ClueGrid as default };

//# sourceMappingURL=ClueGrid.js.map