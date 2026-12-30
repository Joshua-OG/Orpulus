import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as Waiting } from "./Waiting.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Match.svelte
function Match($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false, game } = $$props;
		const v = derived(() => room.view);
		const intimate = derived(() => game.rating === "intimate");
		const next = derived(() => v().items.find((it) => !v().mine[it.id]));
		const rated = derived(() => Object.keys(v().mine).length);
		const iDone = derived(() => v().done.includes(room.me));
		let dx = 0;
		const LABEL = derived(() => ({
			yes: intimate() ? "🔥 Yes" : "😍 Yes",
			maybe: "🤔 Maybe",
			no: "🙅 No"
		}));
		$$renderer.push(`<div class="mt-game">`);
		if (v().phase === "swipe") {
			$$renderer.push(`<!--[0--><div class="row between"><span class="chip">${escape_html(rated())}/${escape_html(v().total)} rated</span><button class="btn small ghost">${escape_html("📋 List view")}</button></div> <p class="center muted small">🔒 Your answers are private. Only things you <b>both</b> said yes to are revealed${escape_html(v().showMaybe ? " (and yes + maybe, gently)" : "")}.</p> `);
			if (tv) {
				$$renderer.push(`<!--[0--><div class="center mt2"><h2>Rating in progress…</h2><!--[-->`);
				const each_array = ensure_array_like(Object.entries(v().progress));
				for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
					let [id, n] = each_array[$$index];
					$$renderer.push(`<p>${escape_html(nameOf(id))}: ${escape_html(n)}/${escape_html(v().total)}</p>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else if (next() && !iDone()) $$renderer.push(`<!--[2--><div class="deck svelte-ltod1b"><div${attr_class("swipe panel glow svelte-ltod1b", void 0, {
				"yes": false,
				"no": false
			})}${attr_style(`transform: translateX(${stringify(dx)}px) rotate(${stringify(0)}deg)`)}><h2>${escape_html(next().text)}</h2> <p class="dim small">Swipe right for yes, left for no</p></div></div> <div class="row btns svelte-ltod1b"><button class="btn large bad">${escape_html(LABEL().no)}</button><button class="btn large">${escape_html(LABEL().maybe)}</button><button class="btn large good">${escape_html(LABEL().yes)}</button></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (!tv) {
				$$renderer.push(`<!--[0--><div class="center mt">`);
				if (iDone()) $$renderer.push(`<!--[0--><p>✅ You're done. <button class="btn small ghost">Keep rating</button></p>`);
				else $$renderer.push(`<!--[-1--><button class="btn primary"${attr("disabled", rated() < Math.min(5, v().total), true)}>${escape_html(next() ? "I'm done (skip the rest)" : "Reveal our matches")}</button>`);
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			Waiting($$renderer, {
				done: v().done,
				label: "finished"
			});
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push(`<!--[-1--><div class="center"><h1 class="gradient-text">${escape_html(v().matches.yes.length ? `💞 ${v().matches.yes.length} match${v().matches.yes.length === 1 ? "" : "es"}!` : "No full matches this time")}</h1></div> <div class="matches svelte-ltod1b"><!--[-->`);
			const each_array_3 = ensure_array_like(v().matches.yes);
			for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
				let m = each_array_3[$$index_3];
				$$renderer.push(`<div class="match pop svelte-ltod1b">${escape_html(intimate() ? "🔥" : "💘")} ${escape_html(m.text)}</div>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (v().matches.maybe.length) {
				$$renderer.push(`<!--[0--><h3 class="mt2">🤔 Worth talking about</h3><div class="matches svelte-ltod1b"><!--[-->`);
				const each_array_4 = ensure_array_like(v().matches.maybe);
				for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
					let m = each_array_4[$$index_4];
					$$renderer.push(`<div class="match maybe svelte-ltod1b">${escape_html(m.text)}</div>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <p class="center muted small mt">One-sided answers are never shown. Talk about it, laugh about it, and only do what you're both excited about.</p> `);
			if (room.isHost) $$renderer.push(`<!--[0--><div class="center"><button class="btn primary">Finish</button></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Match as default };

//# sourceMappingURL=Match.js.map