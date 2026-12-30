import { At as escape_html, St as attr, i as derived, l as stringify, o as ensure_array_like, s as head } from "../../../chunks/server2.js";
import { t as BASE } from "../../../chunks/base.js";
import "../../../chunks/index-server.js";
import { n as CATALOG_BY_ID, t as CATALOG } from "../../../chunks/catalog.js";
import { n as canPlay } from "../../../chunks/access.js";
// src/routes/leaderboard/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data: pageData } = $$props;
		let game = "";
		let data = null;
		async function load() {
			data = await (await fetch(`${BASE}/api/stats`)).json();
		}
		const roomGames = derived(() => CATALOG.filter((g) => g.kind === "room" && canPlay(g, pageData.user)));
		head("c59208", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Leaderboard · orpulus.com/games</title>`);
			});
		});
		$$renderer.push(`<div class="container"><div class="row between"><h1>🏆 Leaderboard</h1> `);
		$$renderer.select({
			value: game,
			onchange: load,
			"aria-label": "Leaderboard for",
			style: "width:auto;max-width:100%"
		}, ($$renderer) => {
			$$renderer.option({ value: "" }, ($$renderer) => {
				$$renderer.push(`All games (household)`);
			});
			$$renderer.push(`<!--[-->`);
			const each_array = ensure_array_like(roomGames());
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let g = each_array[$$index];
				$$renderer.option({ value: g.id }, ($$renderer) => {
					$$renderer.push(`${escape_html(g.emoji)} ${escape_html(g.name)}`);
				});
			}
			$$renderer.push(`<!--]-->`);
		});
		$$renderer.push(`</div> `);
		if (data) {
			$$renderer.push(`<!--[0--><div class="grid two mt"><div class="panel"><h3>${escape_html("Most wins")}</h3> <table><thead><tr><th>#</th><th>Player</th><th>Wins</th><th>Games</th>`);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></tr></thead><tbody>`);
			const each_array_1 = ensure_array_like(data.leaderboard);
			if (each_array_1.length !== 0) {
				$$renderer.push("<!--[-->");
				for (let i = 0, $$length = each_array_1.length; i < $$length; i++) {
					var _i, _r$avatar;
					let r = each_array_1[i];
					$$renderer.push(`<tr><td>${escape_html((_i = [
						"🥇",
						"🥈",
						"🥉"
					][i]) !== null && _i !== void 0 ? _i : i + 1)}</td><td>${escape_html((_r$avatar = r.avatar) !== null && _r$avatar !== void 0 ? _r$avatar : "")} ${escape_html(r.name)}</td><td>${escape_html(r.wins)}</td><td>${escape_html(r.games)}</td>`);
					$$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></tr>`);
				}
			} else $$renderer.push(`<!--[!--><tr><td colspan="5" class="muted">No results yet — go play something!</td></tr>`);
			$$renderer.push(`<!--]--></tbody></table></div> <div class="panel"><h3>🔥 Most played</h3> `);
			const each_array_2 = ensure_array_like(data.popular);
			if (each_array_2.length !== 0) {
				$$renderer.push("<!--[-->");
				for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
					let p = each_array_2[$$index_2];
					$$renderer.push(`<div class="row between"><a${attr("href", `${stringify(BASE)}/play/${stringify(p.game_id)}`)}>${escape_html(CATALOG_BY_ID[p.game_id].emoji)} ${escape_html(CATALOG_BY_ID[p.game_id].name)}</a><span class="muted">${escape_html(p.n)} plays</span></div>`);
				}
			} else $$renderer.push(`<!--[!--><p class="muted">Nothing yet.</p>`);
			$$renderer.push(`<!--]--></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map