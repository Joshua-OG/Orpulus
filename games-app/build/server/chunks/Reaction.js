import { At as escape_html, St as attr, i as derived, l as stringify, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Reaction.svelte
function Reaction($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const amOut = derived(() => v().out.includes(room.me));
		const TITLE = {
			duel: "🤠 Reaction Duel",
			gauntlet: "⚡ Last One Standing",
			thumb: "👍 Thumb Master"
		};
		const GO = {
			duel: "DRAW!",
			gauntlet: "TAP!",
			thumb: "👍 THUMB!"
		};
		const canArm = derived(() => (v().phase === "ready" || v().phase === "result") && (room.isHost || players().length === 1));
		$$renderer.push(`<div class="rx"><div class="row between"><b>${escape_html(TITLE[v().mode])}</b><span class="chip">${escape_html(v().rounds ? `Round ${v().round}/${v().rounds}` : `Round ${v().round}`)}</span></div> <button${attr_class(`pad ${stringify(v().phase)}`, "svelte-rkp1rb", { "out": amOut() })}${attr("disabled", tv, true)}>`);
		if (v().phase === "ready") $$renderer.push(`<!--[0--><span>Get ready…</span>`);
		else if (v().phase === "wait") {
			var _v$myTap;
			$$renderer.push(`<!--[1--><span>${escape_html(((_v$myTap = v().myTap) === null || _v$myTap === void 0 ? void 0 : _v$myTap.early) ? "😬 Too early!" : "Wait for it…")}</span>`);
		} else if (v().phase === "go") $$renderer.push(`<!--[2--><span class="go svelte-rkp1rb">${escape_html(v().myTap ? `${v().myTap.ms} ms` : GO[v().mode])}</span>`);
		else if (v().phase === "result" || v().phase === "over") {
			$$renderer.push(`<!--[3--><span class="res">`);
			if (v().mode === "duel") $$renderer.push(`<!--[0-->${escape_html(v().result.winner ? `🏆 ${nameOf(v().result.winner)}` : "Nobody!")}`);
			else if (v().result.loser) $$renderer.push(`<!--[1-->${escape_html(v().mode === "gauntlet" ? `💥 ${nameOf(v().result.loser)} is out!` : `🍺 ${nameOf(v().result.loser)} drinks!`)}`);
			else $$renderer.push(`<!--[-1-->Everyone survived!`);
			$$renderer.push(`<!--]--></span>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (amOut()) $$renderer.push(`<!--[0--><small class="svelte-rkp1rb">You're out — cheer them on!</small>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></button> `);
		if (v().result) {
			$$renderer.push(`<!--[0--><div class="ranks svelte-rkp1rb"><!--[-->`);
			const each_array = ensure_array_like(v().result.ranking);
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				let r = each_array[i];
				$$renderer.push(`<div class="row"><span>${escape_html(i + 1)}.</span>`);
				PlayerChip($$renderer, {
					id: r.id,
					size: "sm"
				});
				$$renderer.push(`<!----><span class="spacer"></span><b>${escape_html(r.ms)} ms</b></div>`);
			}
			$$renderer.push(`<!--]--> <!--[-->`);
			const each_array_1 = ensure_array_like(v().result.early);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let id = each_array_1[$$index_1];
				$$renderer.push(`<div class="row bad svelte-rkp1rb">`);
				PlayerChip($$renderer, {
					id,
					size: "sm"
				});
				$$renderer.push(`<!----><span class="spacer"></span>false start</div>`);
			}
			$$renderer.push(`<!--]--> <!--[-->`);
			const each_array_2 = ensure_array_like(v().result.missed);
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let id = each_array_2[$$index_2];
				$$renderer.push(`<div class="row dim">`);
				PlayerChip($$renderer, {
					id,
					size: "sm"
				});
				$$renderer.push(`<!----><span class="spacer"></span>no tap</div>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (canArm() && v().phase !== "over") $$renderer.push(`<!--[0--><div class="center mt"><button class="btn primary large">${escape_html(v().phase === "ready" ? "▶ Start" : "Next round now")}</button></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().phase === "ready" && !canArm()) $$renderer.push(`<!--[0--><p class="center muted">Waiting for the host to start…</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="mt2">`);
		if (v().mode === "thumb") {
			$$renderer.push("<!--[0-->");
			Scoreboard($$renderer, {
				scores: v().sips,
				label: "🍺",
				compact: true,
				lowWins: true
			});
		} else {
			$$renderer.push("<!--[-1-->");
			Scoreboard($$renderer, {
				scores: v().scores,
				highlight: room.me,
				compact: true
			});
		}
		$$renderer.push(`<!--]--></div> `);
		if (Object.keys(v().best).length) $$renderer.push(`<!--[0--><p class="dim small center">⚡ Best: ${escape_html(Object.entries(v().best).sort((a, b) => a[1] - b[1]).map(([id, ms]) => `${nameOf(id)} ${ms}ms`).join(" · "))}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Reaction as default };

//# sourceMappingURL=Reaction.js.map