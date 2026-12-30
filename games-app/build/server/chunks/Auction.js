import { At as escape_html, St as attr, i as derived, kt as to_array, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Auction.svelte
function Auction($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const min = derived(() => v().bid ? v().bid.amount + 10 : 10);
		let custom = "";
		const $$d = derived(() => v().lot.name.split(" ")), $$derived_array = derived(() => to_array($$d())), emoji = derived(() => $$derived_array()[0]), nameParts = derived(() => $$derived_array().slice(1));
		const amPlayer = derived(() => v().myCash !== null && v().myCash !== void 0);
		$$renderer.push(`<div class="au"><div class="row between"><span class="chip">🔨 Lot ${escape_html(v().i + 1)}/${escape_html(v().total)}</span>`);
		if (v().phase === "bidding") {
			$$renderer.push("<!--[0-->");
			Countdown($$renderer, {
				deadline: v().deadline,
				total: v().secs,
				size: tv ? "lg" : "md"
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <div class="lot panel glow center svelte-1lfey6z"><div class="emoji svelte-1lfey6z">${escape_html(emoji())}</div> <h1 class="svelte-1lfey6z">${escape_html(nameParts().join(" "))}</h1> <p class="muted">“${escape_html(v().lot.hint)}”</p> `);
		if (v().sold) {
			$$renderer.push(`<!--[0--><div class="pop"><p class="big">${escape_html(v().sold.bid ? `SOLD to ${nameOf(v().sold.bid.by)} for $${v().sold.bid.amount}!` : "No bids — back to the vault.")}</p> <p class="big">True value: <b${attr_class("svelte-1lfey6z", void 0, {
				"good": v().sold.profit >= 0,
				"bad": v().sold.profit < 0
			})}>$${escape_html(v().lot.value)}</b>`);
			if (v().sold.bid) $$renderer.push(`<!--[0-->(${escape_html(v().sold.profit >= 0 ? "+" : "")}${escape_html(v().sold.profit)})`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p></div>`);
		} else if (v().bid) {
			$$renderer.push(`<!--[1--><p class="big">Top bid: <b>$${escape_html(v().bid.amount)}</b> — `);
			PlayerChip($$renderer, {
				id: v().bid.by,
				size: "sm"
			});
			$$renderer.push(`<!----></p>`);
		} else $$renderer.push(`<!--[-1--><p class="big">Opening bid: $10</p>`);
		$$renderer.push(`<!--]--></div> `);
		if (v().phase === "bidding" && amPlayer() && !tv) {
			$$renderer.push(`<!--[0--><p class="center">💰 You have <b>$${escape_html(v().myCash)}</b></p> <div class="row bids svelte-1lfey6z"><!--[-->`);
			const each_array = ensure_array_like([
				min(),
				min() + 40,
				min() + 190,
				min() + 490
			]);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				var _v$bid;
				let amt = each_array[$$index];
				$$renderer.push(`<button class="btn"${attr("disabled", amt > v().myCash || ((_v$bid = v().bid) === null || _v$bid === void 0 ? void 0 : _v$bid.by) === room.me, true)}>$${escape_html(amt)}</button>`);
			}
			$$renderer.push(`<!--]--></div> <div class="row narrow mt"><input type="number"${attr("value", custom)} placeholder="Custom bid"${attr("min", min())}/><button class="btn primary"${attr("disabled", true, true)}>Bid</button></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().history.length && v().phase === "bidding") {
			$$renderer.push(`<!--[0--><div class="row mt" style="justify-content:center"><!--[-->`);
			const each_array_1 = ensure_array_like(v().history);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let h = each_array_1[$$index_1];
				$$renderer.push(`<span class="chip">${escape_html(nameOf(h.by))} $${escape_html(h.amount)}</span>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (room.isHost) $$renderer.push(`<!--[0--><div class="center mt"><button class="btn small ghost">🔨 ${escape_html(v().phase === "bidding" ? "Going, going, gone!" : "Next lot")}</button></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="grid two mt2"><div><b>💵 Cash</b>`);
		Scoreboard($$renderer, {
			scores: v().cash,
			label: "$",
			compact: true,
			highlight: room.me
		});
		$$renderer.push(`<!----></div> `);
		if (v().totals) {
			$$renderer.push(`<!--[0--><div><b>🏆 Net worth</b>`);
			Scoreboard($$renderer, {
				scores: v().totals,
				label: "$",
				compact: true,
				highlight: room.me
			});
			$$renderer.push(`<!----></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> `);
		if (Object.keys(v().won).length) {
			$$renderer.push(`<!--[0--><details class="mt"><summary class="muted">🧳 Collections</summary><!--[-->`);
			const each_array_2 = ensure_array_like(Object.entries(v().won));
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let [id, items] = each_array_2[$$index_2];
				$$renderer.push(`<div class="small"><b>${escape_html(nameOf(id))}</b>: ${escape_html(items.map((x) => `${x.name} ($${x.paid})`).join(", "))}</div>`);
			}
			$$renderer.push(`<!--]--></details>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Auction as default };

//# sourceMappingURL=Auction.js.map