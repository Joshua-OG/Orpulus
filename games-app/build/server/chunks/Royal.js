import { At as escape_html, i as derived, l as stringify, n as attr_style, o as ensure_array_like } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as PlayingCard } from "./PlayingCard.js";
import "./Scoreboard.js";
import { t as Submit } from "./Submit.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Royal.svelte
function Royal($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var _v$current, _v$current2;
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const canDraw = derived(() => v().next === room.me || room.isHost);
		$$renderer.push(`<div class="royal"><div class="row between"><div class="row"><span class="chip">🂠 ${escape_html(v().left)} left</span> <span class="chip">👑 Kings ${escape_html(v().kings)}/4</span></div> <button class="btn small ghost">📜 Rules</button></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="table svelte-2re7w1"><div class="cup svelte-2re7w1" title="Royal Cup"><div class="cupfill svelte-2re7w1"${attr_style(`height:${stringify(v().kings * 25)}%`)}></div> <span class="svelte-2re7w1">🏆</span></div> <!---->`);
		PlayingCard($$renderer, {
			card: v().current,
			size: tv ? "xl" : "lg"
		});
		$$renderer.push(`<!----></div> `);
		if (v().current) {
			$$renderer.push(`<!--[0--><div class="center rule pop svelte-2re7w1"><div class="muted">`);
			PlayerChip($$renderer, { id: v().drawnBy });
			$$renderer.push(`<!----> drew a <b>${escape_html(v().current.r)}${escape_html(v().current.s)}</b></div> <h2 class="gradient-text svelte-2re7w1">${escape_html(v().rule.title)}</h2> <p class="big">${escape_html(v().rule.rule)}</p> `);
			if (v().current.r === "K" && v().kings === 4) $$renderer.push(`<!--[0--><p class="alert">👑 The 4th King! ${escape_html(nameOf(v().drawnBy))} drinks the Royal Cup (or does a big forfeit).</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else {
			$$renderer.push(`<!--[-1--><p class="center muted big mt">Shuffle done. `);
			PlayerChip($$renderer, { id: v().next });
			$$renderer.push(`<!----> draws first.</p>`);
		}
		$$renderer.push(`<!--]--> `);
		if (((_v$current = v().current) === null || _v$current === void 0 ? void 0 : _v$current.r) === "J" && v().drawnBy === room.me && !v().over) {
			$$renderer.push(`<!--[0--><div class="panel mt"><b>Make your rule:</b>`);
			Submit($$renderer, {
				placeholder: "e.g. No saying anyone's name",
				onsubmit: (t) => act("makeRule", { text: t }),
				button: "Add rule"
			});
			$$renderer.push(`<!----></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (((_v$current2 = v().current) === null || _v$current2 === void 0 ? void 0 : _v$current2.r) === "8" && v().drawnBy === room.me && !v().over) {
			$$renderer.push(`<!--[0--><div class="panel mt"><b>Pick your mate:</b> <div class="row mt"><!--[-->`);
			const each_array_1 = ensure_array_like(players().filter((p) => p.id !== room.me));
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let p = each_array_1[$$index_1];
				$$renderer.push(`<button class="btn small">${escape_html(p.avatar)} ${escape_html(p.name)}</button>`);
			}
			$$renderer.push(`<!--]--></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="center mt2">`);
		if (v().over) {
			$$renderer.push(`<!--[0--><p class="big">🎉 That's the deck!</p> `);
			if (room.isHost) $$renderer.push(`<!--[0--><button class="btn primary large">Show results</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else if (canDraw()) $$renderer.push(`<!--[1--><button class="btn primary xl">🃏 Draw${escape_html(v().next !== room.me ? ` for ${nameOf(v().next)}` : "")}</button>`);
		else {
			$$renderer.push(`<!--[-1--><p class="muted">Waiting for `);
			PlayerChip($$renderer, { id: v().next });
			$$renderer.push(`<!----> to draw…</p>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (v().madeRules.length || v().mates.length) {
			$$renderer.push(`<!--[0--><div class="panel mt2">`);
			if (v().madeRules.length) {
				$$renderer.push(`<!--[0--><b>📏 Active rules</b> <ul class="svelte-2re7w1"><!--[-->`);
				const each_array_2 = ensure_array_like(v().madeRules);
				for (let i = 0, $$length = each_array_2.length; i < $$length; i++) {
					let r = each_array_2[i];
					$$renderer.push(`<li>${escape_html(r.text)} <span class="dim small">— ${escape_html(nameOf(r.by))}</span>`);
					if (room.isHost) $$renderer.push(`<!--[0--><button class="btn small ghost">✕</button>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></li>`);
				}
				$$renderer.push(`<!--]--></ul>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().mates.length) {
				$$renderer.push(`<!--[0--><b>🤝 Mates</b> <div class="row"><!--[-->`);
				const each_array_3 = ensure_array_like(v().mates);
				for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
					let m = each_array_3[$$index_3];
					$$renderer.push(`<span class="chip">${escape_html(nameOf(m.a))} ↔ ${escape_html(nameOf(m.b))}</span>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <details class="mt"><summary class="muted">🍺 Sip tracker</summary> <div class="sips svelte-2re7w1"><!--[-->`);
		const each_array_4 = ensure_array_like(players());
		for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
			let p = each_array_4[$$index_4];
			$$renderer.push(`<div class="row">`);
			PlayerChip($$renderer, {
				id: p.id,
				size: "sm"
			});
			$$renderer.push(`<!----><span class="spacer"></span><button class="btn small ghost">−</button><b>${escape_html(v().sips[p.id] || 0)}</b><button class="btn small ghost">+</button></div>`);
		}
		$$renderer.push(`<!--]--></div></details> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Royal as default };

//# sourceMappingURL=Royal.js.map