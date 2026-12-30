import { At as escape_html, i as derived, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Waiting } from "./Waiting.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Debate.svelte
function Debate($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var _LABEL$v$phase, _v$reveal, _v$reveal2;
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const debater = derived(() => [v().a, v().b].includes(room.me));
		const speaking = derived(() => v().phase === "speechA" ? v().a : v().phase === "speechB" ? v().b : null);
		$$renderer.push(`<div class="db"><div class="row between"><span class="chip">Debate ${escape_html(v().round + 1)}/${escape_html(v().rounds)} · ${escape_html((_LABEL$v$phase = {
			prep: "🧠 Prep time",
			speechA: "🎙️ Opening",
			speechB: "🎙️ Rebuttal",
			vote: "🗳️ Vote",
			reveal: "🏆 Verdict"
		}[v().phase]) !== null && _LABEL$v$phase !== void 0 ? _LABEL$v$phase : "")}</span>`);
		Countdown($$renderer, {
			deadline: v().deadline,
			total: v().secs,
			size: tv ? "lg" : "md"
		});
		$$renderer.push(`<!----></div> <h1 class="center topic svelte-p0somd">${escape_html(v().topic.topic)}</h1> <div class="grid two vs"><div${attr_class("side panel svelte-p0somd", void 0, {
			"live": speaking() === v().a,
			"won": ((_v$reveal = v().reveal) === null || _v$reveal === void 0 ? void 0 : _v$reveal.winner) === v().a
		})}>`);
		PlayerChip($$renderer, {
			id: v().a,
			size: "lg"
		});
		$$renderer.push(`<!----><h3>${escape_html(v().topic.a)}</h3>`);
		if (v().reveal) $$renderer.push(`<!--[0--><b>${escape_html(v().reveal.a)} votes</b>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <div${attr_class("side panel svelte-p0somd", void 0, {
			"live": speaking() === v().b,
			"won": ((_v$reveal2 = v().reveal) === null || _v$reveal2 === void 0 ? void 0 : _v$reveal2.winner) === v().b
		})}>`);
		PlayerChip($$renderer, {
			id: v().b,
			size: "lg"
		});
		$$renderer.push(`<!----><h3>${escape_html(v().topic.b)}</h3>`);
		if (v().reveal) $$renderer.push(`<!--[0--><b>${escape_html(v().reveal.b)} votes</b>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div> <div class="center mt">`);
		if (v().phase === "prep") {
			$$renderer.push(`<!--[0--><p class="muted">Debaters: plan your argument. No backing out!</p> `);
			if (debater()) $$renderer.push(`<!--[0--><button class="btn">I'm ready</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else if (speaking()) {
			$$renderer.push(`<!--[1--><p class="big">${escape_html(nameOf(speaking()))} has the floor 🎤</p> `);
			if (speaking() === room.me) $$renderer.push(`<!--[0--><button class="btn">✅ I'm done</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else if (v().phase === "vote") {
			$$renderer.push("<!--[2-->");
			if (!debater() || players().length <= 2) {
				$$renderer.push("<!--[0-->");
				if (v().myVote) $$renderer.push(`<!--[0--><p>You voted for ${escape_html(nameOf(v().myVote === "a" ? v().a : v().b))}</p>`);
				else $$renderer.push(`<!--[-1--><div class="row" style="justify-content:center"><button class="btn large">${escape_html(nameOf(v().a))}</button><button class="btn large">${escape_html(nameOf(v().b))}</button></div>`);
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push(`<!--[-1--><p class="muted">The crowd is deciding your fate…</p>`);
			$$renderer.push(`<!--]--> <div class="mt">`);
			Waiting($$renderer, {
				done: v().voted,
				among: players().map((p) => p.id).filter((id) => players().length <= 2 || ![v().a, v().b].includes(id)),
				label: "voting"
			});
			$$renderer.push(`<!----></div>`);
		} else if (v().reveal) $$renderer.push(`<!--[3--><h2 class="pop">${escape_html(v().reveal.winner ? `🏆 ${nameOf(v().reveal.winner)} wins the debate!` : "🤝 It's a tie!")}</h2>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (room.isHost && v().phase !== "vote" && v().phase !== "done") $$renderer.push(`<!--[0--><button class="btn small ghost mt">⏭ Next phase</button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <div class="mt2">`);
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
export { Debate as default };

//# sourceMappingURL=Debate.js.map