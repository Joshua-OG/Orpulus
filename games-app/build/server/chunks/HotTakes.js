import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Waiting } from "./Waiting.js";
import { t as HostBar } from "./HostBar.js";
import { t as Err } from "./Err.js";
// src/lib/games/ui/HotTakes.svelte
function HotTakes($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const amPlayer = derived(() => room.data.players.some((p) => p.id === room.me && !p.spectator));
		let guess = 50;
		$$renderer.push(`<div class="ht"><div class="row between"><span class="chip">🌶️ Take ${escape_html(v().round + 1)}/${escape_html(v().rounds)}</span>`);
		Countdown($$renderer, {
			deadline: v().deadline,
			total: v().secs
		});
		$$renderer.push(`<!----></div> <div class="panel glow center take svelte-8gl0m1"><h1 class="svelte-8gl0m1">“${escape_html(v().take)}”</h1></div> `);
		if (v().phase === "vote") {
			$$renderer.push("<!--[0-->");
			if (amPlayer() && !v().myVote) $$renderer.push(`<!--[0--><div class="narrow stack"><div class="row sides svelte-8gl0m1"><button${attr_class("btn large svelte-8gl0m1", void 0, { "good": false })}>👍 Agree</button> <button${attr_class("btn large svelte-8gl0m1", void 0, { "bad": false })}>👎 Disagree</button></div> <label for="g">What % of the room agrees? <b>${escape_html(guess)}%</b></label> <input id="g" type="range" min="0" max="100"${attr("value", guess)}/> <button class="btn primary"${attr("disabled", true, true)}>Lock in</button></div>`);
			else if (v().myVote) $$renderer.push(`<!--[1--><p class="center">Locked: ${escape_html(v().myVote.agree ? "👍" : "👎")} · guessed ${escape_html(v().myVote.guess)}%</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="mt">`);
			Waiting($$renderer, {
				done: v().voted,
				label: "voting"
			});
			$$renderer.push(`<!----></div>`);
		} else if (v().reveal) {
			$$renderer.push(`<!--[1--><div class="meter mt svelte-8gl0m1"><div class="fill svelte-8gl0m1"${attr_style(`width:${stringify(v().reveal.pct)}%`)}></div><span class="svelte-8gl0m1">${escape_html(v().reveal.pct)}% agree</span></div> <div class="grid two mt"><div><b>👍 Agree</b><!--[-->`);
			const each_array = ensure_array_like(Object.entries(v().votes).filter(([, x]) => x.agree));
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let [id, x] = each_array[$$index];
				$$renderer.push(`<div class="row">`);
				PlayerChip($$renderer, {
					id,
					size: "sm"
				});
				$$renderer.push(`<!----><span class="dim small">guessed ${escape_html(x.guess)}% · +${escape_html(v().reveal.gained[id])}</span></div>`);
			}
			$$renderer.push(`<!--]--></div> <div><b>👎 Disagree</b><!--[-->`);
			const each_array_1 = ensure_array_like(Object.entries(v().votes).filter(([, x]) => !x.agree));
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let [id, x] = each_array_1[$$index_1];
				$$renderer.push(`<div class="row">`);
				PlayerChip($$renderer, {
					id,
					size: "sm"
				});
				$$renderer.push(`<!----><span class="dim small">guessed ${escape_html(x.guess)}% · +${escape_html(v().reveal.gained[id])}</span></div>`);
			}
			$$renderer.push(`<!--]--></div></div> `);
			if (v().reveal.lone.length) $$renderer.push(`<!--[0--><p class="center">🐺 Lone wolf bonus: ${escape_html(v().reveal.lone.map((id) => {
				var _room$player;
				return (_room$player = room.player(id)) === null || _room$player === void 0 ? void 0 : _room$player.name;
			}).join(", "))}</p>`);
			else $$renderer.push("<!--[-1-->");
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
export { HotTakes as default };

//# sourceMappingURL=HotTakes.js.map