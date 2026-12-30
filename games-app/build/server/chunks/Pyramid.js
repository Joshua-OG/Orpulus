import { At as escape_html, St as attr, i as derived, o as ensure_array_like } from "./server2.js";
import { r as room } from "./room.svelte.js";
import "./PlayerChip.js";
import { t as PlayingCard } from "./PlayingCard.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Pyramid.svelte
function Pyramid($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const ROWS = [
			[14],
			[12, 13],
			[
				9,
				10,
				11
			],
			[
				5,
				6,
				7,
				8
			],
			[
				0,
				1,
				2,
				3,
				4
			]
		];
		const ROWSIPS = [
			5,
			4,
			3,
			2,
			1
		];
		let slot = null;
		const current = derived(() => v().flipped ? v().pyramid[v().flipped - 1] : null);
		const myClaim = derived(() => v().claims.find((c) => c.by === room.me));
		const againstMe = derived(() => v().claims.filter((c) => c.target === room.me && c.status === "pending"));
		let now = Date.now();
		$$renderer.push(`<div class="pyr">`);
		if (v().phase === "memorize") {
			$$renderer.push(`<!--[0--><div class="center"><h2>🧠 Memorize your cards!</h2> `);
			Countdown($$renderer, {
				deadline: v().memoUntil,
				total: 20
			});
			$$renderer.push(`<!----></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="pyramid mt svelte-m1vvqi"><!--[-->`);
		const each_array = ensure_array_like(ROWS);
		for (let r = 0, $$length = each_array.length; r < $$length; r++) {
			let row = each_array[r];
			$$renderer.push(`<div class="prow svelte-m1vvqi"><span class="dim small sipn svelte-m1vvqi">${escape_html(ROWSIPS[r])}🍺</span> <!--[-->`);
			const each_array_1 = ensure_array_like(row);
			for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
				let i = each_array_1[$$index];
				PlayingCard($$renderer, {
					card: v().pyramid[i],
					size: tv ? "md" : "sm",
					selected: i === v().flipped - 1
				});
			}
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (current()) $$renderer.push(`<!--[0--><p class="center big">Flipped: <b>${escape_html(current().r)}${escape_html(current().s)}</b> — worth <b>${escape_html([
			1,
			1,
			1,
			1,
			1,
			2,
			2,
			2,
			2,
			3,
			3,
			3,
			4,
			4,
			5
		][v().flipped - 1])}</b> sips. Got a ${escape_html(current().r)}? Claim it!</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (againstMe().length) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array_2 = ensure_array_like(againstMe());
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				var _current;
				let c = each_array_2[$$index_2];
				$$renderer.push(`<div class="alert mt pop"><b>${escape_html(nameOf(c.by))}</b> says they have a <b>${escape_html((_current = current()) === null || _current === void 0 ? void 0 : _current.r)}</b> and gives you <b>${escape_html(c.sips)}</b> sips. <div class="row mt"><button class="btn good">🍺 Drink</button><button class="btn bad">🤨 Call bluff (double or nothing)</button></div></div>`);
			}
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().hand) {
			$$renderer.push(`<!--[0--><div class="panel mt"><div class="row between"><b>Your hand</b> `);
			if (v().phase === "flip") {
				$$renderer.push("<!--[0-->");
				if (v().peekUntil > now) $$renderer.push(`<!--[0--><span class="chip">👀 Peeking…</span>`);
				else $$renderer.push(`<!--[-1--><button class="btn small ghost"${attr("disabled", !v().peeks, true)}>👀 Peek (${escape_html(v().peeks)} left)</button>`);
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <div class="row mt hand svelte-m1vvqi"><!--[-->`);
			const each_array_3 = ensure_array_like(v().hand);
			for (let i = 0, $$length = each_array_3.length; i < $$length; i++) {
				let c = each_array_3[i];
				PlayingCard($$renderer, {
					card: c,
					size: "md",
					selected: slot === i,
					onclick: v().phase === "flip" && current() && !myClaim() ? () => slot = slot === i ? null : i : null
				});
			}
			$$renderer.push(`<!--]--></div> `);
			if (slot !== null && current() && !myClaim()) {
				$$renderer.push(`<!--[0--><p class="mt small">Claim card #${escape_html(slot + 1)} matches — give sips to:</p> <div class="row"><!--[-->`);
				const each_array_4 = ensure_array_like(players().filter((p) => p.id !== room.me));
				for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
					let p = each_array_4[$$index_4];
					$$renderer.push(`<button class="btn small">${escape_html(p.avatar)} ${escape_html(p.name)}</button>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().claims.length) {
			$$renderer.push(`<!--[0--><div class="mt"><!--[-->`);
			const each_array_5 = ensure_array_like(v().claims);
			for (let $$index_5 = 0, $$length = each_array_5.length; $$index_5 < $$length; $$index_5++) {
				let c = each_array_5[$$index_5];
				$$renderer.push(`<div class="small">${escape_html(nameOf(c.by))} → ${escape_html(nameOf(c.target))}: ${escape_html(c.status === "pending" ? "⏳ waiting" : c.status === "drank" ? "🍺 drank" : c.status === "caught" ? `🚨 bluff caught (${c.revealed.r}${c.revealed.s})` : `✅ it was real (${c.revealed.r}${c.revealed.s})`)}</div>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <!--[-->`);
		const each_array_6 = ensure_array_like(v().log.slice(0, 3));
		for (let $$index_6 = 0, $$length = each_array_6.length; $$index_6 < $$length; $$index_6++) {
			let l = each_array_6[$$index_6];
			$$renderer.push(`<div class="dim small">${escape_html(l)}</div>`);
		}
		$$renderer.push(`<!--]--> <div class="center mt2">`);
		if (v().phase === "done") {
			$$renderer.push(`<!--[0--><p class="big">🔺 Pyramid complete!</p> `);
			if (room.isHost) $$renderer.push(`<!--[0--><button class="btn primary large">Show results</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else if (v().phase === "flip" && room.isHost) $$renderer.push(`<!--[1--><button class="btn primary large">${escape_html(v().flipped >= 15 ? "Finish" : "Flip next card")}</button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> `);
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
export { Pyramid as default };

//# sourceMappingURL=Pyramid.js.map