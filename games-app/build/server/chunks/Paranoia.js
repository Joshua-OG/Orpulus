import { At as escape_html, i as derived, o as ensure_array_like } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Paranoia.svelte
function Paranoia($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const isAsker = derived(() => v().asker === room.me);
		const canFlip = derived(() => isAsker() || v().named === room.me || room.isHost);
		$$renderer.push(`<div class="pa"><div class="center">`);
		PlayerChip($$renderer, {
			id: v().asker,
			size: "lg",
			extra: isAsker() ? "" : " has a secret question…"
		});
		$$renderer.push(`<!----></div> `);
		if (v().phase === "ask") {
			$$renderer.push("<!--[0-->");
			if (isAsker() && !tv) {
				$$renderer.push(`<!--[0--><div class="panel glow center secret mt pop svelte-1bfaif7"><div class="dim small">🤫 Only you can see this</div> <h2 class="svelte-1bfaif7">${escape_html(v().question)}</h2></div> <p class="center muted">Tap the person who best answers it. Everyone sees the name, not the question.</p> <div class="row names svelte-1bfaif7"><!--[-->`);
				const each_array = ensure_array_like(players().filter((p) => p.id !== room.me));
				for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
					let p = each_array[$$index];
					$$renderer.push(`<button class="btn large">${escape_html(p.avatar)} ${escape_html(p.name)}</button>`);
				}
				$$renderer.push(`<!--]--></div> <div class="center mt"><button class="btn small ghost">🔄 Different question</button></div>`);
			} else $$renderer.push(`<!--[-1--><div class="center mt2"><div class="mystery pulse svelte-1bfaif7">❓</div><p class="muted">${escape_html(nameOf(v().asker))} is reading a secret question…</p></div>`);
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push(`<!--[-1--><div class="center mt2"><p class="big">${escape_html(nameOf(v().asker))} named…</p> <div class="pop">`);
			PlayerChip($$renderer, {
				id: v().named,
				size: "lg"
			});
			$$renderer.push(`<!----></div> `);
			if (v().phase === "named") {
				$$renderer.push("<!--[0-->");
				if (canFlip()) $$renderer.push(`<!--[0--><button class="btn primary xl mt">🪙 Flip the coin</button>`);
				else $$renderer.push(`<!--[-1--><p class="muted mt">Heads = the question is revealed…</p>`);
				$$renderer.push(`<!--]-->`);
			} else {
				$$renderer.push(`<!--[-1--><div class="coin pop svelte-1bfaif7">${escape_html(v().coin === "heads" ? "👑" : "🌙")}</div> <p class="big">${escape_html(v().coin === "heads" ? "Heads! The question was:" : "Tails — it stays a secret. 🤐")}</p> `);
				if (v().question && v().revealed) {
					$$renderer.push(`<!--[0--><div class="panel glow"><h2>${escape_html(v().question)}</h2>`);
					if (v().bought) $$renderer.push(`<!--[0--><p class="dim small">${escape_html(nameOf(v().named))} drank to find out 🍺</p>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (!v().revealed && v().named === room.me) $$renderer.push(`<!--[0--><button class="btn warn mt">🍺 Take a sip to see the question</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (canFlip()) $$renderer.push(`<!--[0--><div class="mt"><button class="btn primary">Next player →</button></div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--> `);
		if (v().history.length) {
			$$renderer.push(`<!--[0--><details class="mt2"><summary class="muted">📜 Previous rounds</summary> <!--[-->`);
			const each_array_1 = ensure_array_like(v().history);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				var _h$q;
				let h = each_array_1[$$index_1];
				$$renderer.push(`<div class="small">${escape_html(nameOf(h.asker))} → <b>${escape_html(nameOf(h.named))}</b>: ${escape_html((_h$q = h.q) !== null && _h$q !== void 0 ? _h$q : "🤐 secret")}</div>`);
			}
			$$renderer.push(`<!--]--></details>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (Object.keys(v().sips).length) {
			$$renderer.push(`<!--[0--><div class="mt">`);
			Scoreboard($$renderer, {
				scores: v().sips,
				label: "🍺",
				compact: true,
				lowWins: true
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
export { Paranoia as default };

//# sourceMappingURL=Paranoia.js.map