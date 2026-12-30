import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, r as bind_props, s as head, t as attr_class } from "../../chunks/server2.js";
import { t as BASE } from "../../chunks/base.js";
import { t as OpenRooms } from "../../chunks/OpenRooms.js";
import { n as goto } from "../../chunks/navigation.js";
import "../../chunks/index-server.js";
import { r as CATEGORIES, t as CATALOG } from "../../chunks/catalog.js";
import { t as RatingBadge } from "../../chunks/RatingBadge.js";
import { i as visible, n as canPlay, r as lockReason } from "../../chunks/access.js";
import { t as CodeInput } from "../../chunks/CodeInput.js";
import { n as localSave } from "../../chunks/api.js";
import { n as familyOf, t as collapse } from "../../chunks/families.js";
import { i as reducedMotion, t as confetti } from "../../chunks/fx.js";
// src/lib/components/GameCard.svelte
function GameCard($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var _cat;
		let { game, user, fav = false, onfav, index = 0, versions = 1 } = $$props;
		const cat = derived(() => CATEGORIES.find((c) => c.id === game.category));
		const lock = derived(() => lockReason(game, user));
		const players = derived(() => game.players[0] === game.players[1] ? `${game.players[0]}` : `${game.players[0]}–${game.players[1]}`);
		$$renderer.push(`<div class="cell svelte-n3ft5o"><a${attr_class("card svelte-n3ft5o", void 0, { "locked": !!lock() })}${attr("href", BASE + (game.kind === "tool" ? game.href : `/play/${game.id}`))}${attr_style(`--c:${stringify((_cat = cat()) === null || _cat === void 0 ? void 0 : _cat.color)};--i:${stringify(Math.min(index, 11))}`)}><span class="emoji svelte-n3ft5o">${escape_html(game.emoji)}</span> <h3 class="svelte-n3ft5o">${escape_html(game.name)}</h3> <p class="small muted svelte-n3ft5o">${escape_html(game.tagline)}</p> <div class="meta row svelte-n3ft5o">`);
		RatingBadge($$renderer, {
			rating: game.rating,
			age: game.age
		});
		$$renderer.push(`<!----> `);
		if (game.kind !== "tool") $$renderer.push(`<!--[0--><span class="badge svelte-n3ft5o">👥 ${escape_html(players())}</span> <span class="badge kind svelte-n3ft5o">${escape_html(game.kind === "room" ? "📱 Multi" : "🧍 Solo")}</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (versions > 1) $$renderer.push(`<!--[0--><span class="badge vers svelte-n3ft5o">🔀 ${escape_html(versions)} versions</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> `);
		if (lock()) $$renderer.push(`<!--[0--><div class="lock small svelte-n3ft5o">🔒 ${escape_html(lock())}</div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></a> `);
		if (onfav) $$renderer.push(`<!--[0--><button class="fav svelte-n3ft5o"${attr("aria-label", `${fav ? "Remove" : "Add"} ${stringify(game.name)} ${fav ? "from" : "to"} favorites`)}${attr("aria-pressed", fav)}>${escape_html(fav ? "★" : "☆")}</button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}
// src/lib/client/library.svelte.js
var lib = {
	search: "",
	category: "all",
	players: 0,
	kind: "all",
	open: {}
};
// src/lib/components/SurpriseMe.svelte
function SurpriseMe($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { pool = [] } = $$props;
		let current = null;
		let phase = "idle";
		let n = 0;
		let timer = 0;
		const color = derived(() => {
			var _CATEGORIES$find$colo, _CATEGORIES$find;
			return (_CATEGORIES$find$colo = (_CATEGORIES$find = CATEGORIES.find((c) => c.id === (current === null || current === void 0 ? void 0 : current.category))) === null || _CATEGORIES$find === void 0 ? void 0 : _CATEGORIES$find.color) !== null && _CATEGORIES$find$colo !== void 0 ? _CATEGORIES$find$colo : "#a78bfa";
		});
		function roll() {
			if (!pool.length) return;
			clearTimeout(timer);
			const others = pool.filter((g) => g !== current);
			const from = others.length ? others : pool;
			const winner = from[Math.floor(Math.random() * from.length)];
			if (reducedMotion() || from.length === 1) return land(winner);
			phase = "rolling";
			let step = 0;
			const STEPS = 16;
			const next = () => {
				if (step === STEPS) return land(winner);
				let g = pool[Math.floor(Math.random() * pool.length)];
				if (g === current) g = pool[(pool.indexOf(g) + 1) % pool.length];
				current = g;
				n++;
				step++;
				timer = setTimeout(next, 45 + step * step * .9);
			};
			next();
		}
		function land(g) {
			current = g;
			n++;
			phase = "landed";
			confetti({
				power: .35,
				x: .5,
				y: .4
			});
		}
		$$renderer.push(`<div class="wrap svelte-jp650v">`);
		if (phase === "idle") $$renderer.push(`<!--[0--><button class="btn primary svelte-jp650v"${attr("disabled", !pool.length, true)}>🎲 Surprise me</button> <span class="small muted svelte-jp650v">Can't decide? Let the dice pick from ${escape_html(pool.length)} game${escape_html(pool.length === 1 ? "" : "s")} that fit.</span>`);
		else if (current) {
			$$renderer.push(`<!--[1--><div${attr_class(`reel ${stringify(phase)}`, "svelte-jp650v")}${attr_style(`--c:${stringify(color())}`)}><!---->`);
			$$renderer.push(`<span class="e svelte-jp650v" aria-hidden="true">${escape_html(current.emoji)}</span>`);
			$$renderer.push(`<!----> <div class="t svelte-jp650v"><b class="svelte-jp650v">${escape_html(current.name)}</b> <span class="small muted svelte-jp650v">${escape_html(phase === "rolling" ? "Rolling…" : current.tagline)}</span></div> <div${attr_class("row acts svelte-jp650v", void 0, { "wait": phase === "rolling" })}><a class="btn primary svelte-jp650v"${attr("href", `${stringify(BASE)}/play/${stringify(current.id)}`)}${attr("tabindex", phase === "rolling" ? -1 : 0)}>Play it →</a> <button class="btn svelte-jp650v"${attr("disabled", phase === "rolling", true)}>🎲 Again</button></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <span class="sr svelte-jp650v" aria-live="polite">${escape_html(phase === "landed" ? `Your game: ${current === null || current === void 0 ? void 0 : current.name}` : "")}</span></div>`);
		bind_props($$props, { roll });
	});
}
// src/routes/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const user = derived(() => data.user);
		let code = "";
		let favs = [];
		let recent = [];
		let popular = [];
		let vibe = "party";
		let crowd = 4;
		function toggleFav(id) {
			favs = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id];
			localSave("favs", favs);
		}
		const shown = derived(() => CATALOG.filter((g) => visible(g, user())));
		const filtered = derived(() => shown().filter((g) => {
			if (lib.category === "favs" && !favs.includes(g.id)) return false;
			if (lib.category !== "all" && lib.category !== "favs" && g.category !== lib.category) return false;
			if (lib.players && (g.kind === "tool" || lib.players < g.players[0] || lib.players > g.players[1])) return false;
			if (lib.kind === "multi" && g.kind !== "room") return false;
			if (lib.kind === "solo" && g.kind !== "local") return false;
			if (lib.search) {
				const hay = haystack(g);
				return lib.search.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
			}
			return true;
		}));
		const hayCache = /* @__PURE__ */ new Map();
		function haystack(g) {
			if (!hayCache.has(g.id)) {
				const c = CATEGORIES.find((x) => x.id === g.category);
				hayCache.set(g.id, [
					g.name,
					g.tagline,
					g.category,
					c === null || c === void 0 ? void 0 : c.name,
					...g.howTo || []
				].join(" ").toLowerCase());
			}
			return hayCache.get(g.id);
		}
		const filtering = derived(() => lib.category !== "all" || !!lib.search.trim() || !!lib.players || lib.kind !== "all");
		const playable = (g) => canPlay(g, user());
		const versionsOf = (g) => {
			const f = familyOf(g.id);
			return f ? shown().filter((x) => familyOf(x.id) === f).length : 1;
		};
		const cards = (list) => lib.search.trim() || lib.category === "favs" ? list : collapse(list, playable).map((x) => x.game);
		const total = derived(() => shown().filter((g) => g.kind !== "tool").length);
		const SHORT = 10;
		const cats = derived(() => CATEGORIES.filter((c) => shown().some((g) => g.category === c.id)));
		const VIBES = [
			{
				id: "party",
				label: "🎉 Loud party",
				cats: ["party", "social"]
			},
			{
				id: "drinks",
				label: "🍻 Drinks out",
				cats: ["drinking"]
			},
			{
				id: "date",
				label: "💑 Date night",
				cats: ["couples", "intimate"]
			},
			{
				id: "family",
				label: "👨‍👩‍👧 With family",
				cats: ["family"]
			},
			{
				id: "chill",
				label: "🛋️ Chill",
				cats: [
					"social",
					"adventure",
					"arcade"
				]
			},
			{
				id: "brainy",
				label: "🧠 Brainy",
				cats: ["party", "family"],
				ids: [
					"quiz-night",
					"spectrum",
					"clue-grid",
					"chess",
					"bluff-words",
					"category-clash",
					"geography"
				]
			}
		];
		const matches = derived(() => {
			const v = VIBES.find((x) => x.id === vibe);
			let list = shown().filter((g) => g.kind !== "tool" && canPlay(g, user()) && crowd >= g.players[0] && crowd <= g.players[1]);
			list = v.ids ? list.filter((g) => v.ids.includes(g.id)) : list.filter((g) => v.cats.includes(g.category));
			return collapse(list).map((x) => x.game);
		});
		const picks = derived(() => {
			const day = Math.floor(Date.now() / 864e5);
			const rank = (g) => g.kind !== "room" ? 1 : 0;
			return matches().map((g, i) => ({
				g,
				k: ((i + 1) * 9301 + day * 49297) % 233280
			})).sort((a, b) => rank(a.g) - rank(b.g) || a.k - b.k).slice(0, 6).map((x) => x.g);
		});
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("1uha8ag", $$renderer, ($$renderer) => {
				$$renderer.title(($$renderer) => {
					$$renderer.push(`<title>orpulus.com/games — game night, sorted</title>`);
				});
			});
			$$renderer.push(`<div class="container">`);
			if (data.setupNeeded) $$renderer.push(`<!--[0--><div class="alert info mb">Hosting starts after the site owner <a${attr("href", `${stringify(BASE)}/register`)}>finishes setup</a>.</div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <section class="hero svelte-1uha8ag"><div class="svelte-1uha8ag"><h1 class="svelte-1uha8ag">Game night, <span class="gradient-text svelte-1uha8ag">sorted.</span></h1> <p class="muted big svelte-1uha8ag">${escape_html(total())} games for parties, couples, families and solo adventures. Join an open game below or use a room code. Play on your phone, with an optional TV board.</p> `);
			if (!user()) $$renderer.push(`<!--[0--><div class="row"><a class="btn primary large"${attr("href", `${stringify(BASE)}/login`)}>Sign in to host</a><a class="btn large hide-sm"${attr("href", `${stringify(BASE)}/join`)}>Join a game</a></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <form class="panel glow join svelte-1uha8ag"><label for="code">Got a room code?</label> `);
			CodeInput($$renderer, {
				oncomplete: () => goto(`${BASE}/r/${code}`),
				get value() {
					return code;
				},
				set value($$value) {
					code = $$value;
					$$settled = false;
				}
			});
			$$renderer.push(`<!----> <button class="btn primary block large"${attr("disabled", code.length !== 4, true)}>Join game →</button></form></section> `);
			OpenRooms($$renderer, {});
			$$renderer.push(`<!----> <section class="panel picks svelte-1uha8ag"><div class="row between"><h2>✨ Tonight's picks</h2> <div class="row"><div class="stepper svelte-1uha8ag" role="group" aria-label="How many of you are playing?"><button aria-label="One fewer"${attr("disabled", false, true)} class="svelte-1uha8ag">−</button> <span aria-live="polite" class="svelte-1uha8ag"><!---->`);
			$$renderer.push(`<b class="svelte-1uha8ag">${escape_html(crowd)}</b>`);
			$$renderer.push(`<!----> ${escape_html("people")}</span> <button aria-label="One more"${attr("disabled", false, true)} class="svelte-1uha8ag">+</button></div></div></div> <div class="row scroll-x mb vibes svelte-1uha8ag"><!--[-->`);
			const each_array = ensure_array_like(VIBES);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let v = each_array[$$index];
				$$renderer.push(`<button${attr_class("chip", void 0, { "active": vibe === v.id })}${attr("aria-pressed", vibe === v.id)}>${escape_html(v.label)}</button>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (picks().length) {
				$$renderer.push("<!--[0-->");
				SurpriseMe($$renderer, { pool: matches() });
				$$renderer.push(`<!----> <div class="grid cards svelte-1uha8ag"><!--[-->`);
				const each_array_1 = ensure_array_like(picks());
				for (let i = 0, $$length = each_array_1.length; i < $$length; i++) {
					let g = each_array_1[i];
					$$renderer.push(`<div class="cellwrap svelte-1uha8ag">`);
					GameCard($$renderer, {
						game: g,
						user: user(),
						index: i,
						versions: versionsOf(g)
					});
					$$renderer.push(`<!----></div>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push(`<!--[-1--><p class="muted">No unlocked games match that crowd + vibe. Try another vibe or check your profile's content settings.</p>`);
			$$renderer.push(`<!--]--></section> `);
			if (recent.length) {
				$$renderer.push(`<!--[0--><section class="mt2"><h2>🕘 Jump back in</h2> <div class="row scroll-x strip svelte-1uha8ag"><!--[-->`);
				const each_array_2 = ensure_array_like(recent);
				for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
					let g = each_array_2[$$index_2];
					$$renderer.push(`<a class="mini svelte-1uha8ag"${attr("href", `${stringify(BASE)}/play/${stringify(g.id)}`)}><span class="svelte-1uha8ag">${escape_html(g.emoji)}</span>${escape_html(g.name)}</a>`);
				}
				$$renderer.push(`<!--]--></div></section>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (popular.length) {
				$$renderer.push(`<!--[0--><section class="mt"><h2>🔥 Popular here</h2> <div class="row scroll-x strip svelte-1uha8ag"><!--[-->`);
				const each_array_3 = ensure_array_like(popular);
				for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
					let g = each_array_3[$$index_3];
					$$renderer.push(`<a class="mini svelte-1uha8ag"${attr("href", `${stringify(BASE)}/play/${stringify(g.id)}`)}><span class="svelte-1uha8ag">${escape_html(g.emoji)}</span>${escape_html(g.name)}</a>`);
				}
				$$renderer.push(`<!--]--></div></section>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <section class="mt2" id="library"><h2>📚 The library <span class="dim small">(${escape_html(filtered().length)}${escape_html(filtering() ? ` of ${shown().length}` : "")})</span></h2> <div class="toolbar svelte-1uha8ag"><div class="row nowrap-row svelte-1uha8ag"><div class="searchbox svelte-1uha8ag"><span class="si svelte-1uha8ag" aria-hidden="true">🔎</span> <input class="search svelte-1uha8ag" type="search" placeholder="Search games…" aria-label="Search games"${attr("value", lib.search)}/> `);
			if (lib.search) $$renderer.push(`<!--[0--><button class="sx svelte-1uha8ag" aria-label="Clear search">✕</button>`);
			else $$renderer.push(`<!--[-1--><kbd class="kbd hide-sm svelte-1uha8ag">/</kbd>`);
			$$renderer.push(`<!--]--></div> `);
			$$renderer.select({
				value: lib.players,
				"aria-label": "Player count",
				class: ""
			}, ($$renderer) => {
				$$renderer.option({ value: 0 }, ($$renderer) => {
					$$renderer.push(`👥 Any`);
				});
				$$renderer.push(`<!--[-->`);
				const each_array_4 = ensure_array_like([
					1,
					2,
					3,
					4,
					5,
					6,
					8,
					10,
					12,
					16
				]);
				for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
					let n = each_array_4[$$index_4];
					$$renderer.option({ value: n }, ($$renderer) => {
						$$renderer.push(`👥 ${escape_html(n)}`);
					});
				}
				$$renderer.push(`<!--]-->`);
			}, "svelte-1uha8ag", { set: lib.players });
			$$renderer.push(` `);
			$$renderer.select({
				value: lib.kind,
				"aria-label": "How you play",
				class: ""
			}, ($$renderer) => {
				$$renderer.option({ value: "all" }, ($$renderer) => {
					$$renderer.push(`📱🧍 All`);
				});
				$$renderer.option({ value: "multi" }, ($$renderer) => {
					$$renderer.push(`📱 Rooms`);
				});
				$$renderer.option({ value: "solo" }, ($$renderer) => {
					$$renderer.push(`🧍 Solo`);
				});
			}, "svelte-1uha8ag", { set: lib.kind !== "all" });
			$$renderer.push(`</div> <div class="row scroll-x filters svelte-1uha8ag"><button${attr_class("chip", void 0, { "active": lib.category === "all" })}${attr("aria-pressed", lib.category === "all")}>All</button> <button${attr_class("chip", void 0, { "active": lib.category === "favs" })}${attr("aria-pressed", lib.category === "favs")}>★ Favorites${escape_html(favs.length ? ` (${favs.length})` : "")}</button> <!--[-->`);
			const each_array_5 = ensure_array_like(cats());
			for (let $$index_5 = 0, $$length = each_array_5.length; $$index_5 < $$length; $$index_5++) {
				let c = each_array_5[$$index_5];
				$$renderer.push(`<button${attr_class("chip", void 0, { "active": lib.category === c.id })}${attr("aria-pressed", lib.category === c.id)}>${escape_html(c.emoji)} ${escape_html(c.name)}</button>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (filtering()) $$renderer.push(`<!--[0--><div class="row small active-f svelte-1uha8ag"><span class="muted">${escape_html(filtered().length)} match${escape_html(filtered().length === 1 ? "" : "es")}</span> <button class="btn small ghost">✕ Clear filters</button></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			if (!filtering()) {
				$$renderer.push(`<!--[0--><!--[-->`);
				const each_array_6 = ensure_array_like(cats());
				for (let $$index_7 = 0, $$length = each_array_6.length; $$index_7 < $$length; $$index_7++) {
					let c = each_array_6[$$index_7];
					const list = cards(filtered().filter((g) => g.category === c.id));
					const open = !!lib.open[c.id];
					$$renderer.push(`<div class="cat-head svelte-1uha8ag"><h3 class="svelte-1uha8ag">${escape_html(c.emoji)} ${escape_html(c.name)}</h3> <span class="muted small">${escape_html(c.blurb)}</span></div> <div${attr_class("grid cards svelte-1uha8ag", void 0, { "short": !open })}><!--[-->`);
					const each_array_7 = ensure_array_like(open ? list : list.slice(0, SHORT));
					for (let i = 0, $$length = each_array_7.length; i < $$length; i++) {
						let g = each_array_7[i];
						GameCard($$renderer, {
							game: g,
							user: user(),
							fav: favs.includes(g.id),
							onfav: toggleFav,
							index: i < SHORT ? i : i - SHORT,
							versions: versionsOf(g)
						});
					}
					$$renderer.push(`<!--]--></div> `);
					if (list.length > 6) $$renderer.push(`<!--[0--><button${attr_class("btn small more svelte-1uha8ag", void 0, { "only-sm": list.length <= SHORT })}${attr("aria-expanded", open)}>${escape_html(open ? "Show fewer" : `Show all ${list.length} ${c.name.toLowerCase()} games`)} <span${attr_class("chev svelte-1uha8ag", void 0, { "up": open })} aria-hidden="true">⌄</span></button>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				}
				$$renderer.push(`<!--]-->`);
			} else {
				$$renderer.push(`<!--[-1--><div class="grid cards">`);
				const each_array_8 = ensure_array_like(cards(filtered()));
				if (each_array_8.length !== 0) {
					$$renderer.push("<!--[-->");
					for (let i = 0, $$length = each_array_8.length; i < $$length; i++) {
						let g = each_array_8[i];
						GameCard($$renderer, {
							game: g,
							user: user(),
							fav: favs.includes(g.id),
							onfav: toggleFav,
							index: i,
							versions: lib.search.trim() || lib.category === "favs" ? 1 : versionsOf(g)
						});
					}
				} else {
					$$renderer.push(`<!--[!--><div class="empty panel center svelte-1uha8ag"><div class="huge svelte-1uha8ag">${escape_html(lib.category === "favs" && !favs.length ? "☆" : "🔍")}</div> `);
					if (lib.category === "favs" && !favs.length) $$renderer.push(`<!--[0--><p class="muted">No favorites yet. Tap the ☆ on any game to keep it here.</p>`);
					else $$renderer.push(`<!--[-1--><p class="muted">Nothing matches${escape_html(lib.search ? ` "${lib.search}"` : "")}.</p>`);
					$$renderer.push(`<!--]--> <button class="btn">Show all games</button></div>`);
				}
				$$renderer.push(`<!--]--></div>`);
			}
			$$renderer.push(`<!--]--></section></div>`);
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map