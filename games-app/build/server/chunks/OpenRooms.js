import { At as escape_html, St as attr, l as stringify, o as ensure_array_like } from "./server2.js";
import { t as BASE } from "./base.js";
import "./index-server.js";
import { n as CATALOG_BY_ID } from "./catalog.js";
// src/lib/components/OpenRooms.svelte
function OpenRooms($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let rooms = [];
		let status = "Looking for open games…";
		$$renderer.push(`<section class="panel stack open svelte-15lm20w"><div class="row between"><h2 class="svelte-15lm20w">Open games</h2><span class="small muted">No account needed</span></div> `);
		const each_array = ensure_array_like(rooms);
		if (each_array.length !== 0) {
			$$renderer.push("<!--[-->");
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let r = each_array[$$index];
				const game = CATALOG_BY_ID[r.gameId];
				$$renderer.push(`<a class="row between listing svelte-15lm20w"${attr("href", `${stringify(BASE)}/r/${stringify(r.code)}`)}><span class="row"><span class="icon svelte-15lm20w">${escape_html(game.emoji)}</span> <span><b>${escape_html(game.name)}</b><br/><span class="small muted">${escape_html(r.count)} of ${escape_html(game.players[1])} seats filled · ${escape_html(r.code)}</span></span></span> <span class="btn primary">Join →</span></a>`);
			}
		} else $$renderer.push(`<!--[!--><p class="muted svelte-15lm20w">${escape_html(status)}</p>`);
		$$renderer.push(`<!--]--></section>`);
	});
}
export { OpenRooms as t };

//# sourceMappingURL=OpenRooms.js.map