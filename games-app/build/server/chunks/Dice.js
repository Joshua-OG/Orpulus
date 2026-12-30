import { At as escape_html, i as derived, o as ensure_array_like } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Die } from "./Die.js";
import { t as Countdown } from "./Countdown.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Dice.svelte
function Dice($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const canRoll = derived(() => v().next === room.me || room.isHost || players().length === 1);
		const r = derived(() => v().roll);
		let settled = true;
		derived(() => {
			var _r;
			return (_r = r()) === null || _r === void 0 ? void 0 : _r.n;
		});
		$$renderer.push(`<div class="dicegame"><div class="center">`);
		if (r()) {
			$$renderer.push(`<!--[0--><div class="muted">`);
			PlayerChip($$renderer, { id: r().by });
			$$renderer.push(`<!----> rolled</div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="row dice mt svelte-1gy592z">`);
		if (v().set === "destiny") {
			var _r$d, _r2, _r$n, _r3, _r$d2, _r4, _r$n2, _r5;
			$$renderer.push("<!--[0-->");
			Die($$renderer, {
				value: (_r$d = (_r2 = r()) === null || _r2 === void 0 ? void 0 : _r2.d1) !== null && _r$d !== void 0 ? _r$d : 1,
				rollKey: (_r$n = (_r3 = r()) === null || _r3 === void 0 ? void 0 : _r3.n) !== null && _r$n !== void 0 ? _r$n : 0,
				size: tv ? "lg" : "md"
			});
			$$renderer.push(`<!----> `);
			Die($$renderer, {
				value: (_r$d2 = (_r4 = r()) === null || _r4 === void 0 ? void 0 : _r4.d2) !== null && _r$d2 !== void 0 ? _r$d2 : 1,
				rollKey: (_r$n2 = (_r5 = r()) === null || _r5 === void 0 ? void 0 : _r5.n) !== null && _r$n2 !== void 0 ? _r$n2 : 0,
				size: tv ? "lg" : "md"
			});
			$$renderer.push(`<!---->`);
		} else {
			var _r$action, _r6, _r$n3, _r7, _r$place, _r8, _r$n4, _r9, _r$n5, _r10;
			$$renderer.push("<!--[-1-->");
			Die($$renderer, {
				label: (_r$action = (_r6 = r()) === null || _r6 === void 0 ? void 0 : _r6.action) !== null && _r$action !== void 0 ? _r$action : "Action",
				rollKey: (_r$n3 = (_r7 = r()) === null || _r7 === void 0 ? void 0 : _r7.n) !== null && _r$n3 !== void 0 ? _r$n3 : 0,
				size: "lg",
				color: "#fecdd3"
			});
			$$renderer.push(`<!----> `);
			Die($$renderer, {
				label: (_r$place = (_r8 = r()) === null || _r8 === void 0 ? void 0 : _r8.place) !== null && _r$place !== void 0 ? _r$place : "Place",
				rollKey: (_r$n4 = (_r9 = r()) === null || _r9 === void 0 ? void 0 : _r9.n) !== null && _r$n4 !== void 0 ? _r$n4 : 0,
				size: "lg",
				color: "#fde68a"
			});
			$$renderer.push(`<!----> `);
			Die($$renderer, {
				label: r() ? `${r().secs}s` : "Time",
				rollKey: (_r$n5 = (_r10 = r()) === null || _r10 === void 0 ? void 0 : _r10.n) !== null && _r$n5 !== void 0 ? _r$n5 : 0,
				size: "lg",
				color: "#c7d2fe"
			});
			$$renderer.push(`<!---->`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (r() && settled) {
			$$renderer.push(`<!--[0--><div class="pop mt">`);
			if (v().set === "destiny") {
				$$renderer.push(`<!--[0--><h2>Total ${escape_html(r().d1 + r().d2)}</h2> <!--[-->`);
				const each_array = ensure_array_like(r().rules);
				for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
					let rule = each_array[$$index];
					$$renderer.push(`<div class="panel rule svelte-1gy592z"><b>${escape_html(rule.title)}</b><p class="svelte-1gy592z">${escape_html(rule.rule)}</p></div>`);
				}
				$$renderer.push(`<!--]-->`);
			} else {
				$$renderer.push(`<!--[-1--><h2 class="gradient-text">${escape_html(r().action)} ${escape_html(r().partner ? nameOf(r().partner) + "'s" : "your partner's")} ${escape_html(r().place.toLowerCase())}</h2> <p class="muted">for ${escape_html(r().secs)} seconds</p> `);
				if (r().until) {
					$$renderer.push("<!--[0-->");
					Countdown($$renderer, {
						deadline: r().until,
						total: r().secs
					});
				} else $$renderer.push(`<!--[-1--><button class="btn">⏱️ Start timer</button>`);
				$$renderer.push(`<!--]--> <p class="dim small mt">Not feeling it? Just roll again — no explanation needed.</p>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="mt2">`);
		if (canRoll()) $$renderer.push(`<!--[0--><button class="btn primary xl">🎲 Roll${escape_html(v().next !== room.me && players().length > 1 ? ` for ${nameOf(v().next)}` : "")}</button>`);
		else {
			$$renderer.push(`<!--[-1--><p class="muted">Next up: `);
			PlayerChip($$renderer, { id: v().next });
			$$renderer.push(`<!----></p>`);
		}
		$$renderer.push(`<!--]--></div></div> `);
		if (v().set === "destiny") {
			$$renderer.push(`<!--[0--><details class="mt2"><summary class="muted">📜 All combos</summary><!--[-->`);
			const each_array_1 = ensure_array_like(Object.values(v().rules));
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let rule = each_array_1[$$index_1];
				$$renderer.push(`<div class="small"><b>${escape_html(rule.title)}</b> — ${escape_html(rule.rule)}</div>`);
			}
			$$renderer.push(`<!--]--></details>`);
		} else $$renderer.push(`<!--[-1--><details class="mt2"><summary class="muted">🎲 Die faces</summary><div class="small">Actions: ${escape_html(v().actions.join(", "))}</div><div class="small">Places: ${escape_html(v().places.join(", "))}</div></details>`);
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Dice as default };

//# sourceMappingURL=Dice.js.map