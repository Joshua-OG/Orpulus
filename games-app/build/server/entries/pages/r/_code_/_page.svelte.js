import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, s as head, t as attr_class } from "../../../../chunks/server2.js";
import { t as BASE } from "../../../../chunks/base.js";
import "../../../../chunks/index-server.js";
import "../../../../chunks/navigation.js";
import { t as page } from "../../../../chunks/state.js";
import { r as room } from "../../../../chunks/room.svelte.js";
import { n as CATALOG_BY_ID, r as CATEGORIES, t as CATALOG } from "../../../../chunks/catalog.js";
import { n as canPlay } from "../../../../chunks/access.js";
import { a as doneOf, c as GameNight, d as GameView, i as useRoomSounds, l as Invite, n as Results, r as soundOn, s as turnOf, t as GameFx } from "../../../../chunks/GameFx.js";
import { t as OptionsForm } from "../../../../chunks/OptionsForm.js";
import { t as RatingBadge } from "../../../../chunks/RatingBadge.js";
import { t as PlayerChip } from "../../../../chunks/PlayerChip.js";
import { i as supportsTeams, n as TEAM_COUNTS, t as TEAMS } from "../../../../chunks/teams.js";
import "../../../../chunks/AvatarPicker.js";
import { n as ThemeLayer, r as effects, t as GameIntro } from "../../../../chunks/GameIntro.js";
// src/lib/components/room/GamePicker.svelte
function GamePicker($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { user, onpick } = $$props;
		const d = derived(() => room.data);
		const crowd = derived(() => d().players.filter((p) => !p.spectator).length);
		const mine = derived(() => CATALOG.filter((g) => g.kind === "room" && canPlay(g, user)));
		const cats = derived(() => CATEGORIES.filter((c) => mine().some((g) => g.category === c.id)));
		let cat = "party";
		let search = "";
		const fits = (g) => crowd() >= g.players[0] && crowd() <= g.players[1];
		const games = derived(() => {
			const words = search.toLowerCase().split(/\s+/).filter(Boolean);
			return [...words.length ? mine().filter((g) => words.every((w) => `${g.name} ${g.tagline} ${g.category}`.toLowerCase().includes(w))) : mine().filter((g) => g.category === cat)].sort((a, b) => fits(b) - fits(a));
		});
		const queued = (id) => d().playlist.includes(id);
		$$renderer.push(`<input type="search" placeholder="Search all games…" aria-label="Search games to play"${attr("value", search)}/> `);
		if (!search.trim()) {
			$$renderer.push(`<!--[0--><div class="row scroll-x cats svelte-1hynrvo"><!--[-->`);
			const each_array = ensure_array_like(cats());
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let c = each_array[$$index];
				$$renderer.push(`<button${attr_class("chip", void 0, { "active": cat === c.id })}${attr("aria-pressed", cat === c.id)}>${escape_html(c.emoji)} ${escape_html(c.name)}</button>`);
			}
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--> <div class="picks svelte-1hynrvo">`);
		const each_array_1 = ensure_array_like(games());
		if (each_array_1.length !== 0) {
			$$renderer.push("<!--[-->");
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let g = each_array_1[$$index_1];
				$$renderer.push(`<div${attr_class("pick svelte-1hynrvo", void 0, {
					"cur": g.id === d().gameId,
					"nofit": !fits(g)
				})}><button class="pickbtn svelte-1hynrvo"><span class="pe svelte-1hynrvo">${escape_html(g.emoji)}</span><b class="svelte-1hynrvo">${escape_html(g.name)}</b> <span class="tiny muted">${escape_html(g.players[0])}–${escape_html(g.players[1])} players${escape_html(fits(g) ? "" : crowd() < g.players[0] ? ` · need ${g.players[0] - crowd()} more` : " · too many of you")}</span></button> <button class="q svelte-1hynrvo"${attr("aria-pressed", queued(g.id))}${attr("aria-label", `${queued(g.id) ? "Remove" : "Add"} ${stringify(g.name)} ${queued(g.id) ? "from" : "to"} up next`)}${attr("title", queued(g.id) ? "Remove from up next" : "Play next")}>${escape_html(queued(g.id) ? "✓" : "+")}</button></div>`);
			}
		} else $$renderer.push(`<!--[!--><p class="muted small">${escape_html((search.trim(), "No multiplayer games you can host in this category."))}</p>`);
		$$renderer.push(`<!--]--></div>`);
	});
}
// src/lib/components/room/LocalSeats.svelte
function LocalSeats($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { adult = false } = $$props;
		const AVATARS = [
			"🦊",
			"🐼",
			"🐸",
			"🦁",
			"🐙",
			"🦄",
			"🐯",
			"🐵",
			"🐧",
			"🐨",
			"🦖",
			"🐝"
		];
		const d = derived(() => room.data);
		const mine = derived(() => room.seats.slice(1).map((id) => d().players.find((p) => p.id === id)).filter(Boolean));
		let open = false;
		AVATARS[0];
		$$renderer.push(`<div class="local"><div class="row between"><div><h3 style="margin:0">📱 Playing on one device?</h3> <div class="small muted">Add everyone here and pass the `);
		if (typeof navigator !== "undefined" && /Mobi/.test(navigator.userAgent)) $$renderer.push(`<!--[0-->phone`);
		else $$renderer.push(`<!--[-1-->device`);
		$$renderer.push(`<!--]--> round. Secret screens are hidden between turns.</div></div> <button${attr_class("btn small", void 0, { "primary": true })}${attr("aria-expanded", open)}>${escape_html("➕ Add player")}</button></div> `);
		if (mine().length) {
			$$renderer.push(`<!--[0--><div class="mine svelte-pyxfcv"><!--[-->`);
			const each_array = ensure_array_like(mine());
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let p = each_array[$$index];
				$$renderer.push(`<span class="seat svelte-pyxfcv"><span>${escape_html(p.avatar)}</span>${escape_html(p.name)} <button class="x svelte-pyxfcv"${attr("title", `Remove ${stringify(p.name)}`)}>✕</button></span>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}
// src/lib/components/room/TeamsPanel.svelte
function TeamsPanel($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const d = derived(() => room.data);
		const count = derived(() => d().teamCount || 0);
		const players = derived(() => d().players.filter((p) => !p.spectator));
		const teams = derived(() => TEAMS.slice(0, count()).map((t) => ({
			...t,
			members: players().filter((p) => p.team === t.id)
		})));
		const mine = derived(() => {
			var _d$players$find$team, _d$players$find;
			return (_d$players$find$team = (_d$players$find = d().players.find((p) => p.id === room.me)) === null || _d$players$find === void 0 ? void 0 : _d$players$find.team) !== null && _d$players$find$team !== void 0 ? _d$players$find$team : null;
		});
		$$renderer.push(`<div class="teams"><div class="row between"><h3 style="margin:0">👥 Group play</h3> `);
		if (room.isHost) {
			$$renderer.push(`<!--[0--><div class="seg svelte-261ysw" role="group" aria-label="Number of teams"><!--[-->`);
			const each_array = ensure_array_like(TEAM_COUNTS);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let n = each_array[$$index];
				$$renderer.push(`<button${attr_class("svelte-261ysw", void 0, { "on": count() === n })}>${escape_html(n ? `${n} teams` : "Solo")}</button>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push(`<!--[-1--><span class="small muted">${escape_html(count() ? `${count()} teams` : "Everyone for themselves")}</span>`);
		$$renderer.push(`<!--]--></div> `);
		if (!count()) $$renderer.push(`<!--[0--><p class="small muted">Play in teams: everyone still takes their own turns, and points add up for the team.</p>`);
		else {
			$$renderer.push(`<!--[-1--><div class="cols svelte-261ysw"${attr_style(`--n:${stringify(count())}`)}><!--[-->`);
			const each_array_1 = ensure_array_like(teams());
			for (let $$index_2 = 0, $$length = each_array_1.length; $$index_2 < $$length; $$index_2++) {
				let t = each_array_1[$$index_2];
				$$renderer.push(`<div${attr_class("col svelte-261ysw", void 0, { "mine": mine() === t.id })}${attr_style(`--c:${stringify(t.color)}`)}><div class="th svelte-261ysw"><span class="te svelte-261ysw">${escape_html(t.emoji)}</span><b class="svelte-261ysw">${escape_html(t.name)}</b><span class="dim small">${escape_html(t.members.length)}</span></div> <div class="mem svelte-261ysw"><!--[-->`);
				const each_array_2 = ensure_array_like(t.members);
				for (let $$index_1 = 0, $$length = each_array_2.length; $$index_1 < $$length; $$index_1++) {
					let p = each_array_2[$$index_1];
					$$renderer.push(`<button class="pm svelte-261ysw"${attr("disabled", !room.isHost, true)}${attr("title", room.isHost ? "Tap to move to the next team" : "")}><span>${escape_html(p.avatar)}</span>${escape_html(p.name)}</button>`);
				}
				$$renderer.push(`<!--]--></div> `);
				if (mine() !== t.id) $$renderer.push(`<!--[0--><button class="btn small join svelte-261ysw">Join ${escape_html(t.emoji)}</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (room.isHost) $$renderer.push(`<!--[0--><div class="row mt"><button class="btn small ghost">🔀 Shuffle teams</button><span class="small dim">Tap a player to move them.</span></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}
// src/lib/components/room/Lobby.svelte
function Lobby($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { user } = $$props;
		const d = derived(() => room.data);
		const game = derived(() => CATALOG_BY_ID[d().gameId]);
		const players = derived(() => d().players.filter((p) => !p.spectator));
		const spectators = derived(() => d().players.filter((p) => p.spectator));
		const adult = derived(() => game().rating === "adult" || game().rating === "intimate");
		const needAge = derived(() => adult() ? players().filter((p) => !p.ageOk) : []);
		const enough = derived(() => players().length >= game().players[0] && players().length <= game().players[1]);
		const missing = derived(() => Math.max(0, game().players[0] - players().length));
		const over = derived(() => Math.max(0, players().length - game().players[1]));
		let picking = false;
		let err = "";
		let values = {};
		async function setOptions(v) {
			const r = await room.host("options", { options: v });
			if (!r.ok) err = r.error;
		}
		async function pick(id) {
			const g = CATALOG_BY_ID[id];
			const r = await room.host("setGame", {
				gameId: id,
				options: Object.fromEntries((g.options || []).map((o) => [o.key, o.default]))
			});
			if (r.ok) picking = false;
			else err = r.error;
		}
		const upNext = derived(() => (d().playlist || []).map((id) => CATALOG_BY_ID[id]).filter(Boolean));
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			var _game$options;
			$$renderer.push(`<div class="lobby svelte-z4jbuw"><div class="panel pad-lg glow gamebox svelte-z4jbuw"><div class="row between svelte-z4jbuw"><div class="row svelte-z4jbuw"><!---->`);
			$$renderer.push(`<span class="ge svelte-z4jbuw">${escape_html(game().emoji)}</span>`);
			$$renderer.push(`<!----> <div class="svelte-z4jbuw"><h2 style="margin:0" class="svelte-z4jbuw">${escape_html(game().name)}</h2> <div class="row small svelte-z4jbuw">`);
			RatingBadge($$renderer, {
				rating: game().rating,
				age: game().age
			});
			$$renderer.push(`<!----><span class="muted svelte-z4jbuw">${escape_html(game().players[0])}–${escape_html(game().players[1])} players · ~${escape_html(game().minutes)} min</span></div></div></div> `);
			if (room.isHost) $$renderer.push(`<!--[0--><button class="btn small svelte-z4jbuw"${attr("aria-expanded", picking)}>${escape_html(picking ? "✕ Close" : "🔄 Change game")}</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <p class="muted mt svelte-z4jbuw">${escape_html(game().tagline)}</p> <ol class="how small svelte-z4jbuw"><!--[-->`);
			const each_array = ensure_array_like(game().howTo);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let s = each_array[$$index];
				$$renderer.push(`<li class="svelte-z4jbuw">${escape_html(s)}</li>`);
			}
			$$renderer.push(`<!--]--></ol> `);
			if (picking) {
				$$renderer.push(`<!--[0--><div class="panel mt svelte-z4jbuw">`);
				GamePicker($$renderer, {
					user,
					onpick: pick
				});
				$$renderer.push(`<!----></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (upNext().length) {
				$$renderer.push(`<!--[0--><div class="next row small svelte-z4jbuw"><b class="svelte-z4jbuw">⏭️ Up next</b> <!--[-->`);
				const each_array_1 = ensure_array_like(upNext());
				for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
					let g = each_array_1[$$index_1];
					$$renderer.push(`<span class="badge svelte-z4jbuw">${escape_html(g.emoji)} ${escape_html(g.name)}`);
					if (room.isHost) $$renderer.push(`<!--[0--><button class="unq svelte-z4jbuw"${attr("aria-label", `Remove ${stringify(g.name)} from up next`)}>✕</button>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></span>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if ((_game$options = game().options) === null || _game$options === void 0 ? void 0 : _game$options.length) {
				$$renderer.push(`<!--[0--><h3 class="mt svelte-z4jbuw">Settings `);
				if (!room.isHost) $$renderer.push(`<!--[0--><span class="dim small svelte-z4jbuw">(host decides)</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></h3> `);
				OptionsForm($$renderer, {
					options: game().options,
					disabled: !room.isHost,
					onchange: setOptions,
					get values() {
						return values;
					},
					set values($$value) {
						values = $$value;
						$$settled = false;
					}
				});
				$$renderer.push(`<!---->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <div class="stack svelte-z4jbuw"><div class="panel svelte-z4jbuw">`);
			Invite($$renderer, { code: d().code });
			$$renderer.push(`<!----> `);
			if (room.isHost && user && !adult()) $$renderer.push(`<!--[0--><label class="inline svelte-z4jbuw"><input type="checkbox"${attr("checked", d().listed, true)} class="svelte-z4jbuw"/> List in open games</label> <p class="small muted svelte-z4jbuw">Anyone can join until the game starts or the room fills. Anyone who sees the code can reuse it later.</p>`);
			else if (d().listed) $$renderer.push(`<!--[1--><p class="small svelte-z4jbuw">Listed in open games</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <div class="panel svelte-z4jbuw"><div class="row between svelte-z4jbuw"><h3 style="margin:0" class="svelte-z4jbuw">Players (${escape_html(players().length)})</h3><a class="btn small ghost svelte-z4jbuw"${attr("href", `${stringify(BASE)}/r/${stringify(d().code)}/tv`)} target="_blank">📺 TV mode</a></div> <div class="plist svelte-z4jbuw"><!--[-->`);
			const each_array_2 = ensure_array_like(players());
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let p = each_array_2[$$index_2];
				$$renderer.push(`<div class="prow svelte-z4jbuw">`);
				PlayerChip($$renderer, {
					id: p.id,
					dim: !p.connected,
					extra: p.id === d().hostId ? "👑 host" : p.ownerId ? `📱 on ${room.nameOf(p.ownerId)}'s device` : !p.connected ? "(away)" : ""
				});
				$$renderer.push(`<!----> `);
				if (adult() && !p.ageOk) $$renderer.push(`<!--[0--><span class="badge adult svelte-z4jbuw">18+?</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (room.isHost && p.id !== room.me && p.id !== room.ownId && !p.ownerId) {
					$$renderer.push(`<!--[0--><span class="spacer svelte-z4jbuw"></span> <button class="btn small ghost svelte-z4jbuw" title="Make spectator"${attr("aria-label", `Make ${stringify(p.name)} a spectator`)}>👀</button> `);
					if (!p.isGuest) $$renderer.push(`<!--[0--><button class="btn small ghost svelte-z4jbuw" title="Make host"${attr("aria-label", `Make ${stringify(p.name)} the host`)}>👑</button>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> <button class="btn small ghost svelte-z4jbuw" title="Remove"${attr("aria-label", `Remove ${stringify(p.name)}`)}>✕</button>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			}
			$$renderer.push(`<!--]--> <!--[-->`);
			const each_array_3 = ensure_array_like(Array(Math.min(missing(), 6)));
			for (let i = 0, $$length = each_array_3.length; i < $$length; i++) {
				each_array_3[i];
				$$renderer.push(`<div class="prow slot svelte-z4jbuw"><span class="sav svelte-z4jbuw">?</span><span class="dim small svelte-z4jbuw">Waiting for a player…</span></div>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (spectators().length) {
				$$renderer.push(`<!--[0--><div class="small muted mt svelte-z4jbuw">Watching:</div> <!--[-->`);
				const each_array_4 = ensure_array_like(spectators());
				for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
					let p = each_array_4[$$index_4];
					$$renderer.push(`<div class="prow svelte-z4jbuw">`);
					PlayerChip($$renderer, {
						id: p.id,
						size: "sm",
						dim: !p.connected
					});
					$$renderer.push(`<!----> `);
					if (room.isHost) $$renderer.push(`<!--[0--><button class="btn small ghost svelte-z4jbuw">Seat</button>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></div>`);
				}
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			if (d().night) {
				$$renderer.push(`<!--[0--><div class="panel svelte-z4jbuw">`);
				GameNight($$renderer, { compact: true });
				$$renderer.push(`<!----></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (supportsTeams(game())) {
				$$renderer.push(`<!--[0--><div class="panel svelte-z4jbuw">`);
				TeamsPanel($$renderer, {});
				$$renderer.push(`<!----></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (room.seats.length) {
				$$renderer.push(`<!--[0--><div class="panel svelte-z4jbuw">`);
				LocalSeats($$renderer, { adult: adult() });
				$$renderer.push(`<!----></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <div class="panel stack startbox svelte-z4jbuw">`);
			if (needAge().length) $$renderer.push(`<!--[0--><div class="alert warn small svelte-z4jbuw">Waiting for 18+ confirmation: ${escape_html(needAge().map((p) => p.name).join(", "))}</div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (room.isHost) {
				$$renderer.push(`<!--[0--><button${attr_class("btn primary xl svelte-z4jbuw", void 0, { "glow-pulse": enough() && !needAge().length })}${attr("disabled", !enough() || needAge().length > 0, true)}>▶ Start game</button> `);
				if (missing()) $$renderer.push(`<!--[0--><div class="small muted center svelte-z4jbuw">Need ${escape_html(missing())} more player${escape_html(missing() === 1 ? "" : "s")} · share the code ${escape_html(d().code)}</div>`);
				else if (over()) $$renderer.push(`<!--[1--><div class="small muted center svelte-z4jbuw">Too many players: ${escape_html(game().name)} takes up to ${escape_html(game().players[1])}. Make ${escape_html(over())} a spectator (👀).</div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push(`<!--[-1--><div class="center muted waiting svelte-z4jbuw">Waiting for the host to start<span class="dots svelte-z4jbuw"><span class="svelte-z4jbuw">.</span><span class="svelte-z4jbuw">.</span><span class="svelte-z4jbuw">.</span></span></div>`);
			$$renderer.push(`<!--]--> `);
			if (err) $$renderer.push(`<!--[0--><div class="alert small svelte-z4jbuw">${escape_html(err)}</div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div></div>`);
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
	});
}
// src/lib/components/room/SeatBar.svelte
function SeatBar($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const d = derived(() => room.data);
		const seats = derived(() => room.seats);
		const holder = derived(() => {
			var _room$active;
			return (_room$active = room.active) !== null && _room$active !== void 0 ? _room$active : room.ownId;
		});
		const v = derived(() => room.view);
		const P = (id) => {
			var _d;
			return (_d = d()) === null || _d === void 0 ? void 0 : _d.players.find((p) => p.id === id);
		};
		const turnId = derived(() => {
			var _d2;
			return turnOf(v(), (_d2 = d()) === null || _d2 === void 0 ? void 0 : _d2.players);
		});
		const doneSet = derived(() => doneOf(v()));
		const nextSeat = derived(() => seats().length > 1 ? seats()[(seats().indexOf(holder()) + 1) % seats().length] : null);
		if (seats().length > 1) {
			$$renderer.push(`<!--[0--><div class="seatbar svelte-ji35ea"><span class="lbl small muted svelte-ji35ea">📱 On this device</span> <div class="chips svelte-ji35ea"><!--[-->`);
			const each_array = ensure_array_like(seats());
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let id = each_array[$$index];
				const p = P(id);
				$$renderer.push(`<button${attr_class("seat svelte-ji35ea", void 0, {
					"on": id === holder(),
					"turn": id === turnId()
				})}${attr("title", id === holder() ? "Holding the device" : `Pass to ${p === null || p === void 0 ? void 0 : p.name}`)}><span class="av svelte-ji35ea"${attr_style(`border-color:${stringify(p === null || p === void 0 ? void 0 : p.color)}`)}>${escape_html(p === null || p === void 0 ? void 0 : p.avatar)}</span> <span class="nm svelte-ji35ea">${escape_html(p === null || p === void 0 ? void 0 : p.name)}</span> `);
				if (id === turnId()) $$renderer.push(`<!--[0--><span class="tag svelte-ji35ea">turn</span>`);
				else if (doneSet().has(id)) $$renderer.push(`<!--[1--><span class="tick svelte-ji35ea">✓</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></button>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (nextSeat()) {
				var _P;
				$$renderer.push(`<!--[0--><button class="btn small primary svelte-ji35ea">Pass to ${escape_html((_P = P(nextSeat())) === null || _P === void 0 ? void 0 : _P.name)} ➜</button>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// src/routes/r/[code]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const code = derived(() => page.params.code.toUpperCase());
		let tools = false;
		const d = derived(() => room.data);
		const game = derived(() => d() ? CATALOG_BY_ID[d().gameId] : null);
		const meP = derived(() => {
			var _d;
			return (_d = d()) === null || _d === void 0 ? void 0 : _d.players.find((p) => p.id === d().me);
		});
		const adult = derived(() => game() && (game().rating === "adult" || game().rating === "intimate"));
		useRoomSounds();
		let sound = soundOn();
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("760l", $$renderer, ($$renderer) => {
				$$renderer.title(($$renderer) => {
					$$renderer.push(`<title>${escape_html(game() ? `${game().emoji} ${game().name}` : "Room")} · ${escape_html(code())}</title>`);
				});
			});
			$$renderer.push(`<div class="container">`);
			if (room.kicked) $$renderer.push(`<!--[0--><div class="panel pad-lg center narrow"><h2>You were removed from the room</h2><a class="btn primary"${attr("href", `${stringify(BASE)}/`)}>Back to library</a></div>`);
			else if (!d() || d().code !== code()) {
				$$renderer.push(`<!--[2--><div class="center mt2">`);
				$$renderer.push(`<!--[-1--><div class="huge pulse">🎲</div> <p class="muted">Connecting to room ${escape_html(code())}…</p>`);
				$$renderer.push(`<!--]--></div>`);
			} else {
				var _meP;
				$$renderer.push("<!--[-1-->");
				if (game()) {
					$$renderer.push("<!--[0-->");
					ThemeLayer($$renderer, { game: game() });
					$$renderer.push(`<!----> `);
					GameIntro($$renderer, {
						game: game(),
						active: d().status === "playing" && !d().results
					});
					$$renderer.push(`<!----> `);
					GameFx($$renderer, {});
					$$renderer.push(`<!---->`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="bar row between svelte-760l"><div class="row svelte-760l"><span class="code svelte-760l">${escape_html(d().code)}</span> <span class="muted small hide-sm">${escape_html(game().emoji)} ${escape_html(game().name)}</span> `);
				if (!room.connected) $$renderer.push(`<!--[0--><span class="badge adult pulse">reconnecting…</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div> <div class="row tools-wrap svelte-760l"><button class="btn small ghost"${attr("aria-pressed", sound)}${attr("title", sound ? "Sound on: your-turn chime (tap to mute)" : "Sound off (tap to turn on)")}>${escape_html(sound ? "🔊" : "🔇")}</button> <button class="btn small ghost more svelte-760l" aria-label="Room menu"${attr("aria-expanded", tools)}>${escape_html("⋯")}</button> <div${attr_class("tools svelte-760l", void 0, { "open": tools })}>`);
				if (room.isHost && d().status === "playing") $$renderer.push(`<!--[0--><button class="btn small svelte-760l">⚙️ Host</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <a class="btn small ghost svelte-760l"${attr("href", `${stringify(BASE)}/r/${stringify(code())}/tv`)} target="_blank">📺 TV view</a> <button${attr_class("btn small ghost fxbtn svelte-760l", void 0, { "off": !effects.on })}${attr("aria-pressed", effects.on)} aria-label="Themed effects"${attr("title", effects.on ? "Themed animations on (tap to turn off)" : "Themed animations off (tap to turn on)")}>✨<span class="lbl svelte-760l">Effects ${escape_html(effects.on ? "on" : "off")}</span></button> `);
				$$renderer.push(`<!--[-1--><button class="btn small ghost svelte-760l">🚪 Leave</button>`);
				$$renderer.push(`<!--]--></div></div></div> `);
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (adult() && meP() && !meP().ageOk) {
					$$renderer.push(`<!--[0--><div class="panel pad-lg narrow center stack"><h2>🔞 This is an 18+ game</h2> <p class="muted">Confirm you're 18 or older to play. Otherwise ask the host to switch games.</p> <button class="btn primary">I'm 18+, let me in</button> <button class="btn ghost">Leave room</button> `);
					$$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></div>`);
				} else if (d().status === "lobby") {
					$$renderer.push(`<!--[1--><div>`);
					Lobby($$renderer, { user: data.user });
					$$renderer.push(`<!----></div>`);
				} else if (d().results) {
					$$renderer.push(`<!--[2--><div>`);
					Results($$renderer, { results: d().results });
					$$renderer.push(`<!----></div>`);
				} else if ((_meP = meP()) === null || _meP === void 0 ? void 0 : _meP.spectator) {
					$$renderer.push(`<!--[3--><div><div class="alert info mb">👀 You're watching this round — you'll be seated next game.</div> `);
					GameView($$renderer, { tv: true });
					$$renderer.push(`<!----></div>`);
				} else {
					$$renderer.push("<!--[-1-->");
					SeatBar($$renderer, {});
					$$renderer.push(`<!----> <!---->`);
					$$renderer.push(`<div>`);
					GameView($$renderer, {});
					$$renderer.push(`<!----></div>`);
					$$renderer.push(`<!---->`);
				}
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]--></div>`);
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