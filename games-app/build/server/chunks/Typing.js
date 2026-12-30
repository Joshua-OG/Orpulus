import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as HostBar } from "./HostBar.js";
import { t as Err } from "./Err.js";
// src/lib/games/ui/Typing.svelte
function Typing($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		let typed = "";
		const correctLen = derived(() => {
			let i = 0;
			while (i < 0 && typed[i] === v().text[i]) i++;
			return i;
		});
		const finished = derived(() => !!v().finish[room.me]);
		const wpmLive = derived(() => v().startedAt && v().phase === "race" ? Math.round(correctLen() / 5 / Math.max(.05, (room.serverNow() - v().startedAt) / 6e4)) : 0);
		const CARS = [
			"🏎️",
			"🚗",
			"🚙",
			"🚕",
			"🛻",
			"🚓",
			"🚑",
			"🚒",
			"🏍️",
			"🛵"
		];
		$$renderer.push(`<div class="ty"><div class="row between"><span class="chip">Race ${escape_html(v().round + 1)}/${escape_html(v().rounds)}</span>`);
		if (v().phase === "race" || v().phase === "countdown") {
			$$renderer.push("<!--[0-->");
			Countdown($$renderer, {
				deadline: v().deadline,
				total: v().secs
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <div class="track svelte-vb6yhf"><!--[-->`);
		const each_array = ensure_array_like(players());
		for (let i = 0, $$length = each_array.length; i < $$length; i++) {
			let p = each_array[i];
			const pct = v().finish[p.id] ? 100 : (v().progress[p.id] || 0) / v().text.length * 100;
			$$renderer.push(`<div class="lane svelte-vb6yhf"><span class="nm small svelte-vb6yhf">${escape_html(p.name)}</span><div class="road svelte-vb6yhf"><span class="car svelte-vb6yhf"${attr_style(`left:calc(${stringify(pct)}% - 1.4rem)`)}>${escape_html(CARS[i % CARS.length])}</span></div>`);
			if (v().finish[p.id]) $$renderer.push(`<!--[0--><b class="small">${escape_html(v().finish[p.id].wpm)} wpm</b>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (v().phase === "countdown") $$renderer.push(`<!--[0--><h1 class="center pulse">Get ready…</h1>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="passage panel svelte-vb6yhf"><!--[-->`);
		const each_array_1 = ensure_array_like(v().text.split(""));
		for (let i = 0, $$length = each_array_1.length; i < $$length; i++) {
			let ch = each_array_1[i];
			$$renderer.push(`<span${attr_class("svelte-vb6yhf", void 0, {
				"ok": i < correctLen(),
				"bad": i >= correctLen() && i < 0,
				"cur": i === 0
			})}>${escape_html(ch)}</span>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (!tv && v().phase === "race" && !finished()) $$renderer.push(`<!--[0--><input class="typer svelte-vb6yhf"${attr("value", typed)} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Start typing…"/> <p class="center dim small">${escape_html(wpmLive())} wpm · fix mistakes to move on</p>`);
		else if (finished()) $$renderer.push(`<!--[1--><p class="center big pop">🏁 Finished! ${escape_html(v().finish[room.me].wpm)} WPM · ${escape_html(v().finish[room.me].acc)}% accuracy · place #${escape_html(v().finish[room.me].place)}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().phase === "results") {
			$$renderer.push(`<!--[0--><div class="center mt"><!--[-->`);
			const each_array_2 = ensure_array_like(v().ranking);
			for (let i = 0, $$length = each_array_2.length; i < $$length; i++) {
				var _i;
				let r = each_array_2[i];
				$$renderer.push(`<div class="row" style="justify-content:center"><b>${escape_html((_i = [
					"🥇",
					"🥈",
					"🥉"
				][i]) !== null && _i !== void 0 ? _i : i + 1)}</b>`);
				PlayerChip($$renderer, {
					id: r.id,
					size: "sm"
				});
				$$renderer.push(`<!----> ${escape_html(r.wpm)} wpm · ${escape_html(r.acc)}%</div>`);
			}
			$$renderer.push(`<!--]--> `);
			if (room.isHost || players().length === 1) $$renderer.push(`<!--[0--><button class="btn primary mt">${escape_html(v().round + 1 >= v().rounds ? "Final results" : "Next race →")}</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (players().length > 1) {
			$$renderer.push(`<!--[0--><div class="mt2">`);
			Scoreboard($$renderer, {
				scores: v().scores,
				highlight: room.me,
				compact: true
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
export { Typing as default };

//# sourceMappingURL=Typing.js.map