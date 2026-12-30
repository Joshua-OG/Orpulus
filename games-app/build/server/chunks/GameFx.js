import { t as BASE } from "./base.js";
import { n as CATALOG_BY_ID } from "./catalog.js";
import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import "./index-server.js";
import "./state.js";
import "./fx.js";
import { r as room } from "./room.svelte.js";
import "./access.js";
import "./families.js";
import { t as Num } from "./Num.js";
import "./GameIntro.js";
import "qrcode";
// src/lib/games/ui/index.js
var ROOM_UIS = {
	quests: () => import("./Quests.js"),
	ocho: () => import("./Ocho.js"),
	dateplan: () => import("./DatePlan.js"),
	deck: () => import("./Deck.js"),
	royal: () => import("./Royal.js"),
	cards: () => import("./Cards.js"),
	pyramid: () => import("./Pyramid.js"),
	dice: () => import("./Dice.js"),
	pathboard: () => import("./Pathboard.js"),
	quiz: () => import("./Quiz.js"),
	bluff: () => import("./SubmitVote.js"),
	write: () => import("./SubmitVote.js"),
	twotruths: () => import("./TwoTruths.js"),
	hottakes: () => import("./HotTakes.js"),
	spectrum: () => import("./Spectrum.js"),
	debate: () => import("./Debate.js"),
	categories: () => import("./Categories.js"),
	survey: () => import("./Survey.js"),
	howwell: () => import("./HowWell.js"),
	selfquiz: () => import("./SelfQuiz.js"),
	paranoia: () => import("./Paranoia.js"),
	spy: () => import("./Spy.js"),
	werewolf: () => import("./Werewolf.js"),
	undercover: () => import("./Undercover.js"),
	cluegrid: () => import("./ClueGrid.js"),
	describe: () => import("./Describe.js"),
	draw: () => import("./Draw.js"),
	telephone: () => import("./Telephone.js"),
	match: () => import("./Match.js"),
	fantasy: () => import("./Fantasy.js"),
	storychain: () => import("./StoryChain.js"),
	escape: () => import("./Escape.js"),
	reaction: () => import("./Reaction.js"),
	auction: () => import("./Auction.js"),
	bingo: () => import("./Bingo.js"),
	memory: () => import("./Memory.js"),
	typing: () => import("./Typing.js"),
	tictactoe: () => import("./TicTacToe.js"),
	connect4: () => import("./Connect4.js"),
	dots: () => import("./Dots.js"),
	checkers: () => import("./Checkers.js"),
	ludo: () => import("./Ludo.js"),
	chess: () => import("./Chess.js"),
	pong: () => import("./Pong.js"),
	imposter: () => import("./Imposter.js")
};
// src/lib/components/room/GameView.svelte
function GameView($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const game = derived(() => CATALOG_BY_ID[room.data.gameId]);
		if (!ROOM_UIS[game().engine]) $$renderer.push(`<!--[0--><div class="alert svelte-gueior">This game's screen is missing.</div>`);
		else $$renderer.push(`<!--[-1--><div class="center mt2 loading svelte-gueior"><div class="huge spin svelte-gueior">${escape_html(game().emoji)}</div><div class="muted pulse svelte-gueior">Loading ${escape_html(game().name)}…</div></div>`);
		$$renderer.push(`<!--]-->`);
	});
}
// src/lib/client/roomQrUrl.js
function roomQrUrl(code) {
	return new URL(BASE + "/r/" + encodeURIComponent(code), location.origin).href;
}
// src/lib/components/room/Invite.svelte
function Invite($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { code, big = false } = $$props;
		let url = "";
		$$renderer.push(`<div${attr_class("inv svelte-7biv39", void 0, { "big": big })}>`);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="txt svelte-7biv39"><div class="muted small svelte-7biv39">Join at <b class="svelte-7biv39">${escape_html(url.replace(/^https?:\/\//, "").replace(/\/r\/.*/, ""))}/join</b> with code</div> <div class="code svelte-7biv39"${attr("aria-label", code)}><!--[-->`);
		const each_array = ensure_array_like(code.split(""));
		for (let i = 0, $$length = each_array.length; i < $$length; i++) {
			let ch = each_array[i];
			$$renderer.push(`<span${attr_style(`--k:${stringify(i)}`)} class="svelte-7biv39">${escape_html(ch)}</span>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (!big) $$renderer.push(`<!--[0--><button class="btn small svelte-7biv39">${escape_html("🔗 Share link")}</button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div>`);
	});
}
// src/lib/components/room/GameNight.svelte
function GameNight($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** compact: fewer rows (lobby); big: TV sizing */
		let { compact = false, big = false } = $$props;
		const night = derived(() => {
			var _room$data;
			return (_room$data = room.data) === null || _room$data === void 0 ? void 0 : _room$data.night;
		});
		const rows = derived(() => night() ? night().standings.filter((s) => s.here || s.points > 0).slice(0, compact ? 5 : 10) : []);
		const medal = (r) => {
			var _ref;
			return (_ref = [
				"🥇",
				"🥈",
				"🥉"
			][r - 1]) !== null && _ref !== void 0 ? _ref : `${r}.`;
		};
		const games = derived(() => night() ? night().history.map((g) => {
			var _CATALOG_BY_ID$g$game, _CATALOG_BY_ID$g$game2;
			return (_CATALOG_BY_ID$g$game = (_CATALOG_BY_ID$g$game2 = CATALOG_BY_ID[g.gameId]) === null || _CATALOG_BY_ID$g$game2 === void 0 ? void 0 : _CATALOG_BY_ID$g$game2.emoji) !== null && _CATALOG_BY_ID$g$game !== void 0 ? _CATALOG_BY_ID$g$game : "🎮";
		}).join(" ") : "");
		if (night()) {
			$$renderer.push(`<!--[0--><div${attr_class("night svelte-9p6zes", void 0, { "big": big })}><div class="row between head svelte-9p6zes"><h3 style="margin:0">🌙 Game Night <span class="dim small">· ${escape_html(night().games)} game${escape_html(night().games === 1 ? "" : "s")}</span></h3> `);
			if (room.isHost && !big) $$renderer.push(`<!--[0--><button class="btn small ghost" title="Start the scores again">Reset</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <div class="games dim small svelte-9p6zes" title="Games played tonight">${escape_html(games())}</div> <div class="list svelte-9p6zes"><!--[-->`);
			const each_array = ensure_array_like(rows());
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let s = each_array[$$index];
				$$renderer.push(`<div${attr_class("r svelte-9p6zes", void 0, {
					"me": s.id === room.me,
					"gone": !s.here
				})}><span class="m svelte-9p6zes">${escape_html(medal(s.rank))}</span> <span class="av svelte-9p6zes">${escape_html(s.avatar)}</span> <span class="nm svelte-9p6zes">${escape_html(s.name)}`);
				if (s.id === room.me) $$renderer.push(`<!--[0--><span class="dim small">(you)</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></span> <span class="dim small w">${escape_html(s.wins ? `${s.wins} win${s.wins === 1 ? "" : "s"}` : "")}</span> <b class="pts svelte-9p6zes">${escape_html(s.points)}</b></div>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (!compact) $$renderer.push(`<!--[0--><p class="tiny dim">Each game: 🥇 3 pts · 🥈 2 · 🥉 1 · last place 0</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// src/lib/client/turn.js
/** Player id whose turn it is, or null for simultaneous / finished phases. */
function turnOf(v, players) {
	var _seatTurn$id, _ids$find;
	if (!v || v.over || v.phase === "over" || v.winner) return null;
	const seatTurn = Array.isArray(v.seats) && typeof v.turn === "number" ? v.seats[v.turn] : null;
	return (_ids$find = [
		v.actor,
		v.speaker,
		v.writer,
		typeof v.current === "string" ? v.current : null,
		typeof v.turn === "string" ? v.turn : null,
		(_seatTurn$id = seatTurn === null || seatTurn === void 0 ? void 0 : seatTurn.id) !== null && _seatTurn$id !== void 0 ? _seatTurn$id : seatTurn,
		v.upId
	].find((id) => typeof id === "string" && (players === null || players === void 0 ? void 0 : players.some((p) => p.id === id)))) !== null && _ids$find !== void 0 ? _ids$find : null;
}
/** Ids of players who've done this phase's thing (voted, answered, ready, submitted…). */
function doneOf(v) {
	if (!v) return /* @__PURE__ */ new Set();
	return new Set([
		v.voted,
		v.answered,
		v.ready,
		v.submitted,
		Array.isArray(v.done) ? v.done : null
	].filter(Array.isArray).flat());
}
/** Scores keyed by player id, if the game keeps them. */
function scoresOf(v) {
	return (v === null || v === void 0 ? void 0 : v.scores) && typeof v.scores === "object" && !Array.isArray(v.scores) ? v.scores : null;
}
// src/lib/client/sound.svelte.js
var browser = typeof window !== "undefined";
var KEY = "gjl_sound";
var soundOn = () => {
	if (!browser) return false;
	try {
		return localStorage.getItem(KEY) !== "off";
	} catch {
		return true;
	}
};
var ctx = null;
function audio() {
	if (!browser) return null;
	const AC = window.AudioContext || window.webkitAudioContext;
	if (!AC) return null;
	if (!ctx) try {
		ctx = new AC();
	} catch {
		return null;
	}
	return ctx;
}
/** Browsers only allow sound after a tap or key press: resume the audio on the first one. */
function unlock() {
	const a = audio();
	if ((a === null || a === void 0 ? void 0 : a.state) === "suspended") a.resume().catch(() => {});
}
if (browser) for (const ev of [
	"pointerdown",
	"keydown",
	"touchend"
]) window.addEventListener(ev, unlock, {
	capture: true,
	passive: true
});
/**
* Watch the room and make the right noises. Call once from the room page (phone) or the TV.
* Also flags the tab title and buzzes when it's this player's turn.
*/
function useRoomSounds({ tv = false } = {}) {
	if (!browser) return;
}
// src/lib/components/room/Results.svelte
function Results($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var _room$data4;
		let { results } = $$props;
		const recap = derived(() => {
			var _room$data;
			return (_room$data = room.data) === null || _room$data === void 0 ? void 0 : _room$data.recap;
		});
		let ideas = [];
		const podium = derived(() => results.slice(0, 3));
		const mine = derived(() => results.filter((r) => {
			var _room$seats;
			return (_room$seats = room.seats) === null || _room$seats === void 0 ? void 0 : _room$seats.includes(r.playerId);
		}));
		const ord = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : {
			1: "st",
			2: "nd",
			3: "rd"
		}[n % 10] || "th");
		const teams = derived(() => {
			var _room$data3;
			return (_room$data3 = room.data) === null || _room$data3 === void 0 ? void 0 : _room$data3.teamResults;
		});
		const next = derived(() => {
			var _room$data$playlist;
			return ((_room$data$playlist = room.data.playlist) === null || _room$data$playlist === void 0 ? void 0 : _room$data$playlist[0]) ? CATALOG_BY_ID[room.data.playlist[0]] : null;
		});
		$$renderer.push(`<div class="res panel pad-lg glow center svelte-zvi7dm">`);
		if (recap()) {
			$$renderer.push(`<!--[0--><div class="huge pop svelte-zvi7dm">🎬</div> <h2 class="svelte-zvi7dm">That's a wrap!</h2> `);
			if (recap().text) $$renderer.push(`<!--[0--><p class="big recap svelte-zvi7dm">${escape_html(recap().text)}</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="cast svelte-zvi7dm"><!--[-->`);
			const each_array = ensure_array_like(results);
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				let r = each_array[i];
				$$renderer.push(`<span class="castp svelte-zvi7dm"${attr_style(`--d:${stringify(.25 + i * .07)}s`)}><span class="av svelte-zvi7dm">${escape_html(r.avatar)}</span><b class="svelte-zvi7dm">${escape_html(r.name)}</b></span>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else {
			var _teams;
			$$renderer.push(`<!--[-1--><div class="huge pop svelte-zvi7dm">🏆</div> <h2 class="svelte-zvi7dm">Final results</h2> `);
			if (mine().length === 1) {
				$$renderer.push("<!--[0-->");
				const m = mine()[0];
				$$renderer.push(`<div${attr_class("you svelte-zvi7dm", void 0, { "win": m.rank === 1 })}>${escape_html(m.rank === 1 ? "🎉 You won!" : m.rank <= 3 ? `You came ${ord(m.rank)}, nice!` : `You came ${ord(m.rank)} of ${results.length}`)}</div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if ((_teams = teams()) === null || _teams === void 0 ? void 0 : _teams.length) {
				$$renderer.push("<!--[0-->");
				const win = teams().filter((t) => t.rank === 1);
				$$renderer.push(`<div class="tw svelte-zvi7dm"${attr_style(`--c:${stringify(win[0].color)}`)}><div class="big svelte-zvi7dm">${escape_html(win.map((t) => t.emoji).join(" "))}</div> <h2 class="gradient-text svelte-zvi7dm" style="margin:0.2rem 0">${escape_html(win.length > 1 ? `It's a tie: ${win.map((t) => t.name).join(" & ")}!` : `${win[0].name} win!`)}</h2></div> <div class="tlist svelte-zvi7dm"><!--[-->`);
				const each_array_1 = ensure_array_like(teams());
				for (let i = 0, $$length = each_array_1.length; i < $$length; i++) {
					var _ref;
					let t = each_array_1[i];
					$$renderer.push(`<div class="trow svelte-zvi7dm"${attr_style(`--c:${stringify(t.color)};--d:${stringify(.15 + i * .12)}s`)}><span class="tr svelte-zvi7dm">${escape_html((_ref = [
						"🥇",
						"🥈",
						"🥉",
						"4"
					][t.rank - 1]) !== null && _ref !== void 0 ? _ref : t.rank)}</span> <span class="svelte-zvi7dm">${escape_html(t.emoji)}</span><b class="tn svelte-zvi7dm">${escape_html(t.name)}</b> <span class="dim small tm svelte-zvi7dm">${escape_html(t.members.map((id) => {
						var _results$find;
						return (_results$find = results.find((r) => r.playerId === id)) === null || _results$find === void 0 ? void 0 : _results$find.avatar;
					}).join(""))}</span> <b class="svelte-zvi7dm">`);
					Num($$renderer, {
						value: 0,
						duration: 1200,
						delta: false
					});
					$$renderer.push(`<!----></b></div>`);
				}
				$$renderer.push(`<!--]--></div> <h3 class="muted mt svelte-zvi7dm">Players</h3>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="podium svelte-zvi7dm"><!--[-->`);
			const each_array_2 = ensure_array_like(podium());
			for (let i = 0, $$length = each_array_2.length; i < $$length; i++) {
				var _room$seats2;
				let r = each_array_2[i];
				$$renderer.push(`<div${attr_class(`pod p${stringify(i + 1)}`, "svelte-zvi7dm", { "me": (_room$seats2 = room.seats) === null || _room$seats2 === void 0 ? void 0 : _room$seats2.includes(r.playerId) })}${attr_style(`--d:${stringify(.2 + (2 - i) * .18)}s`)}><div class="av svelte-zvi7dm">${escape_html(r.avatar)}</div> <div class="nm svelte-zvi7dm">${escape_html(r.name)}</div> <div class="sc svelte-zvi7dm">`);
				Num($$renderer, {
					value: 0,
					duration: 1200,
					delta: false
				});
				$$renderer.push(`<!----></div> <div class="blk svelte-zvi7dm"><span class="svelte-zvi7dm">${escape_html([
					"🥇",
					"🥈",
					"🥉"
				][i])}</span></div></div>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (results.length > 3) {
				$$renderer.push(`<!--[0--><div class="rest svelte-zvi7dm"><!--[-->`);
				const each_array_3 = ensure_array_like(results.slice(3));
				for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
					var _room$seats3;
					let r = each_array_3[$$index_3];
					$$renderer.push(`<div${attr_class("row between rrow svelte-zvi7dm", void 0, { "me": (_room$seats3 = room.seats) === null || _room$seats3 === void 0 ? void 0 : _room$seats3.includes(r.playerId) })}><span class="svelte-zvi7dm">${escape_html(r.rank)}. ${escape_html(r.avatar)} ${escape_html(r.name)}</span><b class="svelte-zvi7dm">${escape_html(r.score)}</b></div>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--> `);
		if (((_room$data4 = room.data) === null || _room$data4 === void 0 || (_room$data4 = _room$data4.night) === null || _room$data4 === void 0 ? void 0 : _room$data4.games) > 1) {
			$$renderer.push(`<!--[0--><div class="nightbox mt svelte-zvi7dm">`);
			GameNight($$renderer, {});
			$$renderer.push(`<!----></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (room.isHost) {
			$$renderer.push(`<!--[0--><div class="row center mt svelte-zvi7dm"><button class="btn primary large svelte-zvi7dm">🔁 Play again</button> <button class="btn large svelte-zvi7dm">🏠 Back to lobby</button> `);
			if (next()) $$renderer.push(`<!--[0--><button class="btn large svelte-zvi7dm">⏭️ Next: ${escape_html(next().emoji)} ${escape_html(next().name)}</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			if (!next() && ideas.length) {
				$$renderer.push(`<!--[0--><div class="ideas svelte-zvi7dm"><div class="small muted svelte-zvi7dm">Or keep the night going with</div> <div class="row center svelte-zvi7dm"><!--[-->`);
				const each_array_4 = ensure_array_like(ideas);
				for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
					let g = each_array_4[$$index_4];
					$$renderer.push(`<button class="btn svelte-zvi7dm">${escape_html(g.emoji)} ${escape_html(g.name)}</button>`);
				}
				$$renderer.push(`<!--]--></div></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push(`<!--[-1--><p class="muted mt svelte-zvi7dm">The host can start another round.</p>`);
		$$renderer.push(`<!--]--></div>`);
	});
}
// src/lib/components/fx/GameFx.svelte
function GameFx($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		let floats = [];
		$$renderer.push(`<div class="fxlayer svelte-5469n3" aria-hidden="true"><!--[-->`);
		const each_array = ensure_array_like(floats);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let f = each_array[$$index];
			$$renderer.push(`<span${attr_class("plus svelte-5469n3", void 0, { "tv": tv })}${attr_style(`left:${stringify(f.x * 100)}%`)}>+${escape_html(f.gain)}`);
			if (f.who) $$renderer.push(`<!--[0--><small class="svelte-5469n3">${escape_html(f.who)}</small>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></span>`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}
export { doneOf as a, GameNight as c, GameView as d, useRoomSounds as i, Invite as l, Results as n, scoresOf as o, soundOn as r, turnOf as s, GameFx as t, roomQrUrl as u };

//# sourceMappingURL=GameFx.js.map