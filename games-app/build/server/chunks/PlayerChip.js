import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as TEAMS } from "./teams.js";
// src/lib/games/ui/common/PlayerChip.svelte
function PlayerChip($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var _p$color, _p2, _p$color2, _p3, _p$avatar, _p4, _p$name, _p5;
		let { id, size = "md", extra = "", dim = false } = $$props;
		const p = derived(() => {
			var _room$player;
			return (_room$player = room.player(id)) !== null && _room$player !== void 0 ? _room$player : String(id).startsWith("bot") ? {
				name: String(id).split(":")[1] || "Bot",
				avatar: "🤖",
				color: "#64748b"
			} : null;
		});
		const team = derived(() => {
			var _room$data, _p;
			return ((_room$data = room.data) === null || _room$data === void 0 ? void 0 : _room$data.teamCount) && ((_p = p()) === null || _p === void 0 ? void 0 : _p.team) != null ? TEAMS[p().team] : null;
		});
		$$renderer.push(`<span${attr_class(`pc ${stringify(size)}`, "svelte-1mb31xz", {
			"dim": dim,
			"me": id === room.me
		})}><span class="avatar svelte-1mb31xz"${attr_style(`background:${stringify((_p$color = (_p2 = p()) === null || _p2 === void 0 ? void 0 : _p2.color) !== null && _p$color !== void 0 ? _p$color : "#555")}33;border:2px solid ${stringify((_p$color2 = (_p3 = p()) === null || _p3 === void 0 ? void 0 : _p3.color) !== null && _p$color2 !== void 0 ? _p$color2 : "#555")}`)}>${escape_html((_p$avatar = (_p4 = p()) === null || _p4 === void 0 ? void 0 : _p4.avatar) !== null && _p$avatar !== void 0 ? _p$avatar : "❔")}`);
		if (team()) $$renderer.push(`<!--[0--><span class="tm svelte-1mb31xz"${attr_style(`background:${stringify(team().color)}`)}${attr("title", team().name)}>${escape_html(team().emoji)}</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></span> <span class="nm svelte-1mb31xz">${escape_html((_p$name = (_p5 = p()) === null || _p5 === void 0 ? void 0 : _p5.name) !== null && _p$name !== void 0 ? _p$name : "Someone")}${escape_html(id === room.me ? " (you)" : "")}</span> `);
		if (extra) $$renderer.push(`<!--[0--><span class="ex svelte-1mb31xz">${escape_html(extra)}</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></span>`);
	});
}
export { PlayerChip as t };

//# sourceMappingURL=PlayerChip.js.map