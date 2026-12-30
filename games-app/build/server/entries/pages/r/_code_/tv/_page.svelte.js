import { At as escape_html, i as derived, l as stringify, n as attr_style, o as ensure_array_like, s as head, t as attr_class } from "../../../../../chunks/server2.js";
import "../../../../../chunks/index-server.js";
import { t as page } from "../../../../../chunks/state.js";
import { r as room } from "../../../../../chunks/room.svelte.js";
import { a as doneOf, c as GameNight, d as GameView, i as useRoomSounds, l as Invite, n as Results, o as scoresOf, r as soundOn, s as turnOf, t as GameFx } from "../../../../../chunks/GameFx.js";
import { n as ThemeLayer, t as GameIntro } from "../../../../../chunks/GameIntro.js";
import { n as CATALOG_BY_ID } from "../../../../../chunks/catalog.js";
import "qrcode";
import { t as Num } from "../../../../../chunks/Num.js";
import { t as TeamTotals } from "../../../../../chunks/TeamTotals.js";
import { t as PlayerChip } from "../../../../../chunks/PlayerChip.js";
// src/lib/components/tv/TvShell.svelte
function TvShell($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		soundOn();
		let { children } = $$props;
		let open = false;
		$$renderer.push(`<div class="tvshell svelte-1a37vgv">`);
		children($$renderer);
		$$renderer.push(`<!----></div> <button${attr_class("gear btn small ghost svelte-1a37vgv", void 0, { "show": open })} aria-label="TV settings">⚙️</button> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// src/lib/components/room/TvStatus.svelte
function TvStatus($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { game } = $$props;
		const d = derived(() => room.data);
		const v = derived(() => room.view);
		const players = derived(() => d().players.filter((p) => !p.spectator));
		const turn = derived(() => turnOf(v(), d().players));
		const done = derived(() => doneOf(v()));
		const scores = derived(() => scoresOf(v()));
		const sorted = derived(() => scores() ? [...players()].sort((a, b) => {
			var _scores$b$id, _scores$a$id;
			return ((_scores$b$id = scores()[b.id]) !== null && _scores$b$id !== void 0 ? _scores$b$id : 0) - ((_scores$a$id = scores()[a.id]) !== null && _scores$a$id !== void 0 ? _scores$a$id : 0);
		}) : players());
		const turnP = derived(() => players().find((p) => p.id === turn()));
		const phase = derived(() => {
			var _v;
			return typeof ((_v = v()) === null || _v === void 0 ? void 0 : _v.phase) === "string" && v().phase !== "over" ? v().phase : null;
		});
		const round = derived(() => {
			var _v2, _v3, _v4;
			return ((_v2 = v()) === null || _v2 === void 0 ? void 0 : _v2.round) && ((_v3 = v()) === null || _v3 === void 0 ? void 0 : _v3.totalRounds) ? `Round ${v().round} / ${v().totalRounds}` : ((_v4 = v()) === null || _v4 === void 0 ? void 0 : _v4.round) ? `Round ${v().round}` : null;
		});
		if (scores() && d().teamCount) {
			$$renderer.push("<!--[0-->");
			TeamTotals($$renderer, {
				scores: scores(),
				big: true
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="strip svelte-xqsjkw"><div class="title svelte-xqsjkw"><span class="ge svelte-xqsjkw">${escape_html(game.emoji)}</span> <div><b>${escape_html(game.name)}</b> <div class="small muted">${escape_html([round(), phase() && phase()[0].toUpperCase() + phase().slice(1)].filter(Boolean).join(" · "))}</div></div></div> <!---->`);
		if (turnP()) $$renderer.push(`<!--[0--><div class="turn svelte-xqsjkw"><span class="tav svelte-xqsjkw"${attr_style(`border-color:${stringify(turnP().color)}`)}>${escape_html(turnP().avatar)}</span> <span><span class="small muted">Up now</span><br/><b>${escape_html(turnP().name)}</b></span></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		$$renderer.push(`<!----> <div class="ppl svelte-xqsjkw"><!--[-->`);
		const each_array = ensure_array_like(sorted());
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let p = each_array[$$index];
			$$renderer.push(`<div${attr_class("p svelte-xqsjkw", void 0, {
				"up": p.id === turn(),
				"away": !p.connected
			})}><span class="av svelte-xqsjkw"${attr_style(`border-color:${stringify(p.color)}`)}>${escape_html(p.avatar)}`);
			if (done().has(p.id)) $$renderer.push(`<!--[0--><span class="ok svelte-xqsjkw">✓</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></span> <span class="nm svelte-xqsjkw">${escape_html(p.name)}</span> `);
			if (scores()) {
				var _scores$p$id;
				$$renderer.push(`<!--[0--><span class="sc svelte-xqsjkw">`);
				Num($$renderer, { value: (_scores$p$id = scores()[p.id]) !== null && _scores$p$id !== void 0 ? _scores$p$id : 0 });
				$$renderer.push(`<!----></span>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--></div> <div class="join svelte-xqsjkw">`);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="small"><span class="muted">Join</span><br/><b class="code svelte-xqsjkw">${escape_html(d().code)}</b></div></div></div>`);
	});
}
// src/lib/components/tv/TvRoom.svelte
function TvRoom($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		useRoomSounds({ tv: true });
		const d = derived(() => room.data);
		const game = derived(() => d() ? CATALOG_BY_ID[d().gameId] : null);
		if (d() && game()) {
			$$renderer.push("<!--[0-->");
			ThemeLayer($$renderer, {
				game: game(),
				tv: true
			});
			$$renderer.push(`<!----> `);
			GameIntro($$renderer, {
				game: game(),
				tv: true,
				active: d().status === "playing" && !d().results
			});
			$$renderer.push(`<!----> `);
			GameFx($$renderer, { tv: true });
			$$renderer.push(`<!---->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="tv svelte-tigilu">`);
		if (!d() || !game()) $$renderer.push(`<!--[0--><div class="center mt2 huge pulse">📺</div>`);
		else if (d().status === "lobby") {
			$$renderer.push(`<!--[1--><div class="lobby svelte-tigilu"><div class="center"><!---->`);
			$$renderer.push(`<div class="ge svelte-tigilu">${escape_html(game().emoji)}</div>`);
			$$renderer.push(`<!----> <h1 class="huge">${escape_html(game().name)}</h1> <p class="muted big">${escape_html(game().tagline)}</p> <div class="players svelte-tigilu"><!--[-->`);
			const each_array = ensure_array_like(d().players.filter((p) => !p.spectator));
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let p = each_array[$$index];
				$$renderer.push(`<div class="pl">`);
				PlayerChip($$renderer, {
					id: p.id,
					size: "lg"
				});
				$$renderer.push(`<!----></div>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (d().night) {
				$$renderer.push(`<!--[0--><div class="tvnight svelte-tigilu">`);
				GameNight($$renderer, {
					big: true,
					compact: true
				});
				$$renderer.push(`<!----></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <!---->`);
			Invite($$renderer, {
				code: d().code,
				big: true
			});
			$$renderer.push(`<!----></div>`);
		} else if (d().results) {
			$$renderer.push(`<!--[2--><div>`);
			Results($$renderer, { results: d().results });
			$$renderer.push(`<!----></div>`);
		} else {
			$$renderer.push(`<!--[-1--><div class="playing svelte-tigilu"><!---->`);
			TvStatus($$renderer, { game: game() });
			$$renderer.push(`<!----> `);
			GameView($$renderer, { tv: true });
			$$renderer.push(`<!----></div>`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}
// src/routes/r/[code]/tv/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const code = derived(() => page.params.code.toUpperCase());
		head("c96dts", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>📺 ${escape_html(code())}</title>`);
			});
		});
		TvShell($$renderer, {
			children: ($$renderer) => {
				$$renderer.push("<!--[-1-->");
				TvRoom($$renderer, {});
				$$renderer.push(`<!--]-->`);
			},
			$$slots: { default: true }
		});
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map