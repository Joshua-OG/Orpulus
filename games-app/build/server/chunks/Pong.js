import { At as escape_html, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as HostBar } from "./HostBar.js";
import { t as Err } from "./Err.js";
// src/lib/games/ui/Pong.svelte
function Pong($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const COLORS = {
			bottom: "#22d3ee",
			top: "#f472b6",
			left: "#a3e635",
			right: "#facc15"
		};
		const me = derived(() => v().paddles.find((p) => p.id === room.me));
		const ROT = {
			bottom: 0,
			top: 180,
			left: -90,
			right: 90
		};
		const rot = derived(() => tv || !v().mySide ? 0 : ROT[v().mySide]);
		const paddleStyle = (p) => {
			const len = v().paddleLen * 100;
			const a = (p.pos - v().paddleLen / 2) * 100;
			if (p.side === "bottom") return `left:${a}%;bottom:0;width:${len}%;height:2.2%`;
			if (p.side === "top") return `left:${a}%;top:0;width:${len}%;height:2.2%`;
			if (p.side === "left") return `top:${a}%;left:0;height:${len}%;width:2.2%`;
			return `top:${a}%;right:0;height:${len}%;width:2.2%`;
		};
		const wallStyle = (side) => ({
			bottom: "left:0;right:0;bottom:0;height:1%",
			top: "left:0;right:0;top:0;height:1%",
			left: "top:0;bottom:0;left:0;width:1%",
			right: "top:0;bottom:0;right:0;width:1%"
		})[side];
		const sides = [
			"bottom",
			"top",
			"left",
			"right"
		];
		$$renderer.push(`<div class="pong svelte-1ar3fl4"><div class="row center-row svelte-1ar3fl4"><!--[-->`);
		const each_array = ensure_array_like(v().paddles);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let p = each_array[$$index];
			$$renderer.push(`<span${attr_class("pl svelte-1ar3fl4", void 0, { "out": !p.alive })}${attr_style(`--c:${stringify(COLORS[p.side])}`)}>`);
			PlayerChip($$renderer, {
				id: p.id,
				size: "sm"
			});
			$$renderer.push(`<!----> ${escape_html("❤️".repeat(Math.max(0, p.lives)))}${escape_html(p.alive ? "" : " 💀")}</span>`);
		}
		$$renderer.push(`<!--]--></div> <div class="field svelte-1ar3fl4"${attr_style(`transform:rotate(${stringify(rot())}deg)`)} role="application"><!--[-->`);
		const each_array_1 = ensure_array_like(sides);
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let s = each_array_1[$$index_1];
			const p = v().paddles.find((x) => x.side === s);
			if (!p || !p.alive) $$renderer.push(`<!--[0--><div class="wall svelte-1ar3fl4"${attr_style(wallStyle(s))}></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--> <!--[-->`);
		const each_array_2 = ensure_array_like(v().paddles.filter((p) => p.alive));
		for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
			let p = each_array_2[$$index_2];
			$$renderer.push(`<div${attr_class("paddle svelte-1ar3fl4", void 0, { "mine": p.id === room.me })}${attr_style(`${stringify(paddleStyle(p))};--c:${stringify(COLORS[p.side])}`)}></div>`);
		}
		$$renderer.push(`<!--]--> `);
		if (v().ball) $$renderer.push(`<!--[0--><div${attr_class("ball svelte-1ar3fl4", void 0, { "wait": v().ball.waiting })}${attr_style(`left:${stringify(v().ball.x * 100)}%;top:${stringify(v().ball.y * 100)}%`)}></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="mid svelte-1ar3fl4"></div></div> <div class="center mt svelte-1ar3fl4">`);
		if (v().over) {
			var _room$player$name, _room$player;
			$$renderer.push(`<!--[0--><h2 class="pop svelte-1ar3fl4">${escape_html(v().winner ? v().winner === room.me ? "🏆 You win!" : "🏓 Winner: " + ((_room$player$name = (_room$player = room.player(v().winner)) === null || _room$player === void 0 ? void 0 : _room$player.name) !== null && _room$player$name !== void 0 ? _room$player$name : v().winner.split(":")[1]) : "🏁 Game over")}</h2> <p class="muted svelte-1ar3fl4">Longest rally: ${escape_html(v().bestRally)}</p>`);
		} else $$renderer.push(`<!--[-1--><p class="muted small svelte-1ar3fl4">Rally: <strong class="svelte-1ar3fl4">${escape_html(v().rally)}</strong> · best ${escape_html(v().bestRally)} ${escape_html(me() ? "· drag anywhere on the field to move your paddle" : "")}</p>`);
		$$renderer.push(`<!--]--></div> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Pong as default };

//# sourceMappingURL=Pong.js.map