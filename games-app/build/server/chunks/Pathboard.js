import { At as escape_html, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Die } from "./Die.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Pathboard.svelte
function Pathboard($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const mine = derived(() => v().turn === room.me || room.isHost && !String(v().turn).startsWith("bot"));
		const COLORS = [
			"#f43f5e",
			"#3b82f6",
			"#22c55e",
			"#eab308",
			"#a855f7",
			"#06b6d4",
			"#f97316",
			"#ec4899"
		];
		const colorOf = (id) => {
			var _room$player$color, _room$player;
			return (_room$player$color = (_room$player = room.player(id)) === null || _room$player === void 0 ? void 0 : _room$player.color) !== null && _room$player$color !== void 0 ? _room$player$color : COLORS[v().seats.indexOf(id) % COLORS.length];
		};
		const avatarOf = (id) => {
			var _room$player$avatar, _room$player2;
			return (_room$player$avatar = (_room$player2 = room.player(id)) === null || _room$player2 === void 0 ? void 0 : _room$player2.avatar) !== null && _room$player$avatar !== void 0 ? _room$player$avatar : "🤖";
		};
		const cells = derived(() => {
			if (v().board !== "ladders") return [];
			const out = [];
			for (let row = 9; row >= 0; row--) {
				const nums = Array.from({ length: 10 }, (_, i) => row * 10 + i + 1);
				if (row % 2 === 1) nums.reverse();
				out.push(...nums);
			}
			return out;
		});
		const tokensAt = (n) => v().seats.filter((s) => v().pos[s] === n);
		$$renderer.push(`<div class="pb"><div class="row between">`);
		PlayerChip($$renderer, {
			id: v().turn,
			size: tv ? "lg" : "md",
			extra: "'s roll"
		});
		$$renderer.push(`<!----> `);
		if (v().last) {
			$$renderer.push("<!--[0-->");
			Die($$renderer, {
				value: v().last.die,
				rollKey: v().last.n,
				size: "sm"
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> `);
		if (v().board === "ladders") {
			$$renderer.push(`<!--[0--><div class="grid10 mt svelte-sfuzin"><!--[-->`);
			const each_array = ensure_array_like(cells());
			for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
				let n = each_array[$$index_1];
				$$renderer.push(`<div${attr_class("cell svelte-sfuzin", void 0, {
					"ladder": v().ladders[n],
					"snake": v().snakes[n]
				})}><span class="num svelte-sfuzin">${escape_html(n)}</span> `);
				if (v().ladders[n]) $$renderer.push(`<!--[0--><span class="mark svelte-sfuzin">🪜${escape_html(v().ladders[n])}</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (v().snakes[n]) $$renderer.push(`<!--[0--><span class="mark svelte-sfuzin">🐍${escape_html(v().snakes[n])}</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="toks svelte-sfuzin"><!--[-->`);
				const each_array_1 = ensure_array_like(tokensAt(n));
				for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
					let s = each_array_1[$$index];
					$$renderer.push(`<span class="tok svelte-sfuzin"${attr_style(`background:${stringify(colorOf(s))}`)}>${escape_html(avatarOf(s))}</span>`);
				}
				$$renderer.push(`<!--]--></div></div>`);
			}
			$$renderer.push(`<!--]--></div> <div class="row mt"><!--[-->`);
			const each_array_2 = ensure_array_like(v().seats.filter((s) => v().pos[s] === 0));
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let s = each_array_2[$$index_2];
				$$renderer.push(`<span class="chip">${escape_html(avatarOf(s))} ${escape_html(nameOf(s))} at start</span>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else {
			$$renderer.push(`<!--[-1--><div class="path mt svelte-sfuzin"><!--[-->`);
			const each_array_3 = ensure_array_like(v().squares);
			for (let i = 0, $$length = each_array_3.length; i < $$length; i++) {
				var _v$last;
				let sq = each_array_3[i];
				$$renderer.push(`<div${attr_class(`sq ${stringify(sq.k)}`, "svelte-sfuzin", { "hot": ((_v$last = v().last) === null || _v$last === void 0 ? void 0 : _v$last.to) === i })}><span class="num svelte-sfuzin">${escape_html(i)}</span> <span class="t svelte-sfuzin">${escape_html(sq.t)}</span> <div class="toks svelte-sfuzin"><!--[-->`);
				const each_array_4 = ensure_array_like(tokensAt(i));
				for (let $$index_3 = 0, $$length = each_array_4.length; $$index_3 < $$length; $$index_3++) {
					let s = each_array_4[$$index_3];
					$$renderer.push(`<span class="tok svelte-sfuzin"${attr_style(`background:${stringify(colorOf(s))}`)}>${escape_html(avatarOf(s))}</span>`);
				}
				$$renderer.push(`<!--]--></div></div>`);
			}
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--> <div class="center mt2">`);
		if (v().last) {
			$$renderer.push(`<!--[0--><p class="big pop">${escape_html(nameOf(v().last.by))} rolled a <b>${escape_html(v().last.die)}</b>: ${escape_html(v().last.from)} → ${escape_html(v().last.to)} `);
			if (v().last.note) $$renderer.push(`<!--[0--><br/><span class="muted">${escape_html(v().last.note)}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p> `);
			if (v().last.square && v().last.square.k !== "jump") $$renderer.push(`<!--[0--><div class="panel task pop svelte-sfuzin"><b>${escape_html(v().last.square.t)}</b></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().last.again) $$renderer.push(`<!--[0--><p class="good svelte-sfuzin">🎲 Rolled a 6 — roll again!</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().over) {
			$$renderer.push(`<!--[0--><h2>🏁 ${escape_html(nameOf(v().finished[0]))} wins!</h2> `);
			if (room.isHost) $$renderer.push(`<!--[0--><button class="btn primary large">Show results</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else if (mine()) $$renderer.push(`<!--[1--><button class="btn primary xl mt">🎲 Roll</button>`);
		else $$renderer.push(`<!--[-1--><p class="muted">${escape_html(String(v().turn).startsWith("bot") ? "🤖 The bot is rolling…" : `Waiting for ${nameOf(v().turn)}…`)}</p>`);
		$$renderer.push(`<!--]--></div> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Pathboard as default };

//# sourceMappingURL=Pathboard.js.map