import "socket.io";
import crypto from "node:crypto";
import { O as recordResults, T as listCustom, n as canAccess, x as getCustom } from "./auth.js";
import { A as TYPING, C as MEMORY_THEMES, D as SPY_LOCATIONS, E as SPECTRUMS, F as freshOrder, I as markSeen, M as DECKS, N as SPELLING, O as STORY_STARTERS, P as TRIVIA, S as HUMAN_BINGO, T as PUNCHLINES, _ as FACTS, b as HOT_TAKES, c as BINGO_PICTURES, d as CATEGORIES_LIST, f as CHARADES, g as DRAW_WORDS, h as DESIRES, j as UNDERCOVER_PAIRS, k as SURVEYS, l as BLUFF_WORDS, m as DEBATES, p as CLUE_WORDS, s as AUCTION_ITEMS, u as CAPTIONS, v as FANTASY, w as PARANOIA, x as HOWWELL, y as FORBIDDEN } from "./questionbank.js";
import { a as aiStream, i as aiJSON, n as aiEnabled, r as aiErrorMessage } from "./ai.js";
import { n as CATALOG_BY_ID } from "./catalog.js";
import { n as ROYAL_RULES, t as DICE_SETS } from "./rules.js";
import { Chess } from "chess.js";
import path from "node:path";
import { a as teamStandings, i as supportsTeams, n as TEAM_COUNTS, r as smallestTeam } from "./teams.js";
// src/lib/server/gamenight.js
var NIGHT_POINTS = [
	3,
	2,
	1
];
var newNight = () => ({
	games: [],
	tally: {}
});
/**
* Add one finished game. `results` are the room's final standings ([{playerId, name, avatar, rank}]).
* Solo games (fewer than 2 players) don't count.
*/
function addGame(night, gameId, results) {
	if (!Array.isArray(results) || results.length < 2) return night;
	const lastRank = Math.max(...results.map((r) => r.rank));
	const pts = {};
	for (const r of results) {
		var _night$tally, _r$playerId, _night$tally$_r$playe, _NIGHT_POINTS;
		const t = (_night$tally$_r$playe = (_night$tally = night.tally)[_r$playerId = r.playerId]) !== null && _night$tally$_r$playe !== void 0 ? _night$tally$_r$playe : _night$tally[_r$playerId] = {
			name: r.name,
			avatar: r.avatar,
			points: 0,
			wins: 0,
			played: 0
		};
		t.name = r.name;
		t.avatar = r.avatar;
		t.played++;
		pts[r.playerId] = r.rank === lastRank && lastRank > 1 ? 0 : (_NIGHT_POINTS = NIGHT_POINTS[r.rank - 1]) !== null && _NIGHT_POINTS !== void 0 ? _NIGHT_POINTS : 0;
		t.points += pts[r.playerId];
		if (r.rank === 1) t.wins++;
	}
	night.games.push({
		gameId,
		at: Date.now(),
		winners: results.filter((r) => r.rank === 1).map((r) => r.playerId),
		pts
	});
	return night;
}
/**
* Take back the most recent game. Some games (tic-tac-toe, four in a row…) report a result after
* every round and again when the host ends them: only the latest result of a game should count.
*/
function undoLast(night) {
	const g = night === null || night === void 0 ? void 0 : night.games.pop();
	if (!g) return;
	for (const [id, p] of Object.entries(g.pts)) {
		const t = night.tally[id];
		if (!t) continue;
		t.points -= p;
		t.played--;
		if (g.winners.includes(id)) t.wins--;
		if (t.played <= 0) delete night.tally[id];
	}
}
/** What clients see: standings (best first, players who left marked here:false) and recent games. */
function nightView(night, players = []) {
	if (!(night === null || night === void 0 ? void 0 : night.games.length)) return null;
	const here = new Set(players.map((p) => p.id));
	const standings = Object.entries(night.tally).map(([id, t]) => ({
		id,
		...t,
		here: here.has(id)
	})).sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name));
	let rank = 0;
	standings.forEach((s, i) => {
		const prev = standings[i - 1];
		if (!prev || prev.points !== s.points || prev.wins !== s.wins) rank = i + 1;
		s.rank = rank;
	});
	return {
		games: night.games.length,
		history: night.games.slice(-12).map((g) => ({
			gameId: g.gameId,
			winners: g.winners
		})),
		standings
	};
}
// src/lib/games/engines/_util.js
var HEAT = [
	"mild",
	"medium",
	"hot",
	"xxx"
];
/** Normalize free text for comparisons. */
function norm(s) {
	return String(s !== null && s !== void 0 ? s : "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/^(the|a|an)\s+/, "").replace(/[^a-z0-9]+/g, " ").trim();
}
function levenshtein(a, b) {
	if (a === b) return 0;
	const m = a.length;
	const n = b.length;
	if (!m) return n;
	if (!n) return m;
	let prev = Array.from({ length: n + 1 }, (_, i) => i);
	for (let i = 1; i <= m; i++) {
		const cur = [i];
		for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		prev = cur;
	}
	return prev[n];
}
/** Lenient answer match: exact after normalization, or small typo distance. */
function fuzzyMatch(guess, answers) {
	const g = norm(guess);
	if (!g) return false;
	for (const a of [].concat(answers)) {
		const t = norm(a);
		if (!t) continue;
		if (g === t) return true;
		const tol = t.length <= 4 ? 0 : t.length <= 8 ? 1 : 2;
		if (levenshtein(g, t) <= tol) return true;
		if (t.length > 5 && (g.includes(t) || g.length > 5 && t.includes(g))) return true;
	}
	return false;
}
function clampText(s, n = 280) {
	return String(s !== null && s !== void 0 ? s : "").replace(/[<>]/g, "").trim().slice(0, n);
}
/** Initialize a {playerId: 0} score map. */
function zeroScores(players) {
	return Object.fromEntries(players.map((p) => [p.id, 0]));
}
function scoreList(scores) {
	return Object.entries(scores).map(([playerId, score]) => ({
		playerId,
		score
	}));
}
/** Players present in state that are still in the room. */
function activeIds(ctx) {
	return ctx.players.map((p) => p.id);
}
function nameOf(ctx, id) {
	var _ctx$players$find$nam, _ctx$players$find;
	return (_ctx$players$find$nam = (_ctx$players$find = ctx.players.find((p) => p.id === id)) === null || _ctx$players$find === void 0 ? void 0 : _ctx$players$find.name) !== null && _ctx$players$find$nam !== void 0 ? _ctx$players$find$nam : "Someone";
}
/** Replace {player}, {other}, {random} placeholders in prompts. */
function fillPrompt(text, ctx, currentId) {
	const others = ctx.players.filter((p) => p.id !== currentId);
	const pick = () => others.length ? others[ctx.randInt(others.length)].name : "someone";
	return String(text).replaceAll("{player}", nameOf(ctx, currentId)).replaceAll("{other}", pick()).replaceAll("{random}", pick());
}
/** Filter items by heat ceiling: items with heat <= chosen heat. */
function byHeat(items, heat) {
	const max = HEAT.indexOf(heat !== null && heat !== void 0 ? heat : "medium");
	return items.filter((it) => {
		var _it$heat;
		return HEAT.indexOf((_it$heat = it.heat) !== null && _it$heat !== void 0 ? _it$heat : "mild") <= (max < 0 ? 1 : max);
	});
}
/** Parse "one card per line" custom text into prompt items. */
function parseLines(text, extra = {}) {
	return String(text !== null && text !== void 0 ? text : "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 300).map((t) => ({
		text: clampText(t, 300),
		...extra
	}));
}
/** Seconds -> absolute deadline. */
var deadline = (ctx, secs) => ctx.now() + secs * 1e3;
/** Next index in a rotating turn order, skipping ids no longer present. */
function nextTurn(order, currentIndex, ctx) {
	const present = new Set(activeIds(ctx));
	for (let k = 1; k <= order.length; k++) {
		const i = (currentIndex + k) % order.length;
		if (present.has(order[i])) return i;
	}
	return currentIndex;
}
/**
* Order a content pool for a new game so questions don't repeat between games: unseen first,
* then least recently seen. Marks the first `markN` as seen. (Plain shuffle in unit tests.)
*/
function fresh(ctx, pool, items, markN = 0) {
	return typeof ctx.fresh === "function" ? ctx.fresh(pool, items, markN) : ctx.shuffle(items);
}
/** Pick `n` fresh items and remember them as played. */
function freshPick(ctx, pool, items, n) {
	return fresh(ctx, pool, items, n).slice(0, n);
}
/** Remember a single card as shown (decks that draw one at a time). */
function markShown(ctx, pool, item) {
	if (item && typeof ctx.seen === "function") ctx.seen(pool, item);
}
function assert(cond, msg) {
	if (!cond) throw new Error(msg);
}
// src/lib/games/engines/deck.js
var FORFEITS = [
	"Do 10 squats",
	"Speak in an accent until your next turn",
	"Let the group pick your next profile emoji",
	"Hold a plank for 20 seconds",
	"Sing the chorus of any song",
	"Do your best celebrity impression",
	"Tell a joke — if nobody laughs, do another",
	"Drink a full glass of water",
	"Compliment every player",
	"Show the last photo in your camera roll (or skip with a dance)"
];
function buildPile(ctx) {
	const cfg = ctx.config;
	const opts = ctx.options;
	let items = [];
	if (!opts.onlyCustom) {
		const decks = opts.deck && DECKS[opts.deck] ? [opts.deck] : cfg.decks;
		for (const key of decks) items.push(...DECKS[key] || []);
		items = byHeat(items, opts.heat || cfg.defaultHeat || "hot");
		if (opts.level && opts.level !== "all") items = items.filter((it) => {
			var _it$level;
			return String((_it$level = it.level) !== null && _it$level !== void 0 ? _it$level : 1) === String(opts.level);
		});
	}
	if (opts.customDeck) {
		var _c$data;
		const c = ctx.custom(opts.customDeck);
		if (c === null || c === void 0 || (_c$data = c.data) === null || _c$data === void 0 ? void 0 : _c$data.cards) items.push(...c.data.cards.map((card) => normalizeCustom(card, cfg.mode)));
	}
	if (opts.custom) items.push(...parseLines(opts.custom).map((it) => normalizeCustom(it.text, cfg.mode)));
	return cfg.sequential ? items : fresh(ctx, "deck", items);
}
/** Custom cards are plain text; adapt them to the mode. */
function normalizeCustom(card, mode) {
	const text = typeof card === "string" ? card : card.text;
	if (mode === "choice") {
		const [a, b] = String(text).split(/\s+(?:or|\|)\s+/i);
		return {
			a: clampText(a || text),
			b: clampText(b || "…the other option"),
			custom: true
		};
	}
	if (mode === "truthdare") return {
		type: /^dare[:\s]/i.test(text) ? "dare" : "truth",
		text: clampText(text.replace(/^(truth|dare)[:\s]+/i, "")),
		custom: true
	};
	return {
		text: clampText(text),
		custom: true,
		...typeof card === "object" ? card : {}
	};
}
function draw$2(state, ctx, kind) {
	let pile = state.pile;
	if (state.limits.length) pile = pile.filter((it) => !state.limits.some((w) => JSON.stringify(it).toLowerCase().includes(w)));
	let candidates = pile;
	if (kind) candidates = pile.filter((it) => it.type === kind);
	if (!candidates.length) {
		state.pile = buildPile(ctx);
		state.reshuffles++;
		candidates = kind ? state.pile.filter((it) => it.type === kind) : state.pile;
		if (!candidates.length) return null;
	}
	const item = candidates[0];
	state.pile = state.pile.filter((it) => it !== item);
	if (!item.custom) markShown(ctx, "deck", item);
	return item;
}
function present$1(item, state, ctx) {
	var _state$spin;
	const cur = state.turnOrder[state.turn];
	const out = { ...item };
	if (out.text) out.text = fillPrompt(out.text, ctx, cur);
	if (out.a) out.a = fillPrompt(out.a, ctx, cur);
	if (out.b) out.b = fillPrompt(out.b, ctx, cur);
	if ((_state$spin = state.spin) === null || _state$spin === void 0 ? void 0 : _state$spin.target) {
		const t = nameOf(ctx, state.spin.target);
		for (const k of [
			"text",
			"a",
			"b"
		]) if (out[k]) out[k] = out[k].replaceAll("{target}", t);
	}
	if (ctx.config.drink) out.forfeit = ctx.pick(FORFEITS);
	return out;
}
function resetRound(state) {
	state.votes = {};
	state.revealed = false;
	state.result = null;
}
function advance$1(state, ctx, { kind, advanceTurn = true } = {}) {
	resetRound(state);
	if (ctx.config.turns && advanceTurn && state.count > 0) state.turn = nextTurn(state.turnOrder, state.turn, ctx);
	const cfg = ctx.config;
	if (cfg.checkin && state.count > 0 && state.count % cfg.checkin === 0 && state.checkedAt !== state.count) {
		state.checkedAt = state.count;
		state.phase = "checkin";
		state.checkins = {};
		return;
	}
	if (cfg.mode === "truthdare" && !kind) {
		state.phase = "choose";
		state.current = null;
		return;
	}
	if (cfg.display === "bottle" || cfg.display === "wheel") {
		state.phase = "spin";
		state.current = null;
		state.spin = null;
		return;
	}
	const item = draw$2(state, ctx, kind);
	state.current = item ? present$1(item, state, ctx) : { text: "Out of cards! Add your own in the lobby." };
	state.count++;
	state.phase = "card";
	state.deadline = cfg.timer ? deadline(ctx, cfg.timer) : null;
	if (cfg.drink && state.count % 12 === 0) state.water = true;
	else state.water = false;
}
function reveal$6(state, ctx) {
	state.revealed = true;
	const mode = ctx.config.mode;
	const votes = state.votes;
	if (mode === "tally") {
		const guilty = Object.entries(votes).filter(([, v]) => v === true).map(([id]) => id);
		for (const id of guilty) state.sips[id] = (state.sips[id] || 0) + 1;
		state.result = { guilty };
	} else if (mode === "who") {
		const counts = {};
		for (const target of Object.values(votes)) counts[target] = (counts[target] || 0) + 1;
		const max = Math.max(0, ...Object.values(counts));
		const winners = Object.keys(counts).filter((k) => counts[k] === max);
		for (const id of winners) state.sips[id] = (state.sips[id] || 0) + (ctx.config.drink ? max : 1);
		state.result = {
			counts,
			winners
		};
	} else if (mode === "choice") {
		const a = Object.values(votes).filter((v) => v === "a").length;
		const b = Object.values(votes).filter((v) => v === "b").length;
		const vals = Object.values(votes);
		const matched = vals.length >= 2 && vals.every((v) => v === vals[0]);
		if (matched) state.matches++;
		const minority = a === b ? null : a < b ? "a" : "b";
		if (ctx.config.drink && minority) {
			for (const [id, v] of Object.entries(votes)) if (v === minority) state.sips[id] = (state.sips[id] || 0) + 1;
		}
		state.result = {
			a,
			b,
			matched,
			minority
		};
	}
}
function allVoted(state, ctx) {
	return ctx.players.every((p) => state.votes[p.id] !== void 0);
}
var deck_default = {
	setup(ctx) {
		const state = {
			pile: [],
			current: null,
			phase: "card",
			count: 0,
			turnOrder: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			votes: {},
			revealed: false,
			result: null,
			sips: {},
			matches: 0,
			limits: [],
			reshuffles: 0,
			paused: false,
			checkins: {},
			spin: null,
			water: false,
			deadline: null
		};
		state.pile = buildPile(ctx);
		advance$1(state, ctx, { advanceTurn: false });
		return state;
	},
	join(state, player) {
		state.turnOrder.push(player.id);
	},
	leave(state, playerId) {
		delete state.votes[playerId];
	},
	action(state, a, ctx) {
		const cfg = ctx.config;
		const current = state.turnOrder[state.turn];
		const isTurnOwner = !cfg.turns || a.playerId === current || a.playerId === ctx.hostId || a.playerId === "system";
		switch (a.type) {
			case "next":
				assert(!state.paused, "Game is paused");
				assert(isTurnOwner, `It's ${nameOf(ctx, current)}'s turn`);
				if ([
					"tally",
					"who",
					"choice"
				].includes(cfg.mode) && !state.revealed && Object.keys(state.votes).length) reveal$6(state, ctx);
				else advance$1(state, ctx);
				break;
			case "skip":
				assert(isTurnOwner, "Only the current player can pass");
				if (cfg.mode === "truthdare" && state.current) advance$1(state, ctx, {
					kind: state.current.type,
					advanceTurn: false
				});
				else {
					state.phase = state.phase === "spun" ? "spun" : "card";
					const item = draw$2(state, ctx);
					resetRound(state);
					state.current = item ? present$1(item, state, ctx) : state.current;
				}
				break;
			case "choose":
				assert(isTurnOwner, `It's ${nameOf(ctx, current)}'s turn to choose`);
				assert(state.phase === "choose", "Not choosing right now");
				advance$1(state, ctx, {
					kind: a.kind === "random" ? ctx.rand() < .5 ? "truth" : "dare" : a.kind === "dare" ? "dare" : "truth",
					advanceTurn: false
				});
				break;
			case "spin": {
				assert(state.phase === "spin", "Not spinning now");
				assert(isTurnOwner, `It's ${nameOf(ctx, current)}'s spin`);
				if (cfg.display === "bottle") {
					const others = ctx.players.filter((p) => p.id !== current);
					state.spin = {
						target: (others.length ? ctx.pick(others) : ctx.players[0]).id,
						turns: 3 + ctx.randInt(3),
						at: ctx.now()
					};
				} else state.spin = {
					turns: 3 + ctx.randInt(3),
					at: ctx.now()
				};
				state.phase = "spun";
				const item = draw$2(state, ctx);
				resetRound(state);
				state.current = item ? present$1(item, state, ctx) : { text: "Out of cards!" };
				state.count++;
				break;
			}
			case "spinDone": break;
			case "vote":
				assert(!state.revealed, "Already revealed");
				if (cfg.mode === "tally") state.votes[a.playerId] = !!a.value;
				else if (cfg.mode === "choice") state.votes[a.playerId] = a.value === "b" ? "b" : "a";
				else if (cfg.mode === "who") {
					assert(ctx.players.some((p) => p.id === a.value), "Pick a player");
					state.votes[a.playerId] = a.value;
				}
				if (allVoted(state, ctx)) reveal$6(state, ctx);
				break;
			case "reveal":
				reveal$6(state, ctx);
				break;
			case "addLimit": {
				const w = clampText(a.word, 40).toLowerCase();
				if (w && !state.limits.includes(w)) state.limits.push(w);
				break;
			}
			case "clearLimits":
				assert(a.playerId === ctx.hostId, "Host only");
				state.limits = [];
				break;
			case "pause":
				state.paused = !state.paused;
				if (!state.paused && state.phase === "checkin") advance$1(state, ctx, { advanceTurn: false });
				state.pausedBy = state.paused ? a.playerId : null;
				break;
			case "checkin": {
				assert(state.phase === "checkin", "No check-in now");
				const v = [
					"green",
					"yellow",
					"red"
				].includes(a.value) ? a.value : "green";
				state.checkins[a.playerId] = v;
				if (v === "red") {
					state.paused = true;
					state.pausedBy = a.playerId;
				}
				if (ctx.players.every((p) => state.checkins[p.id])) {
					const vals = Object.values(state.checkins);
					if (vals.includes("yellow")) {
						const i = HEAT.indexOf(ctx.options.heat);
						if (i > 0) {
							ctx.options.heat = HEAT[i - 1];
							state.pile = byHeat(state.pile.filter((it) => !it.custom), ctx.options.heat).concat(state.pile.filter((it) => it.custom));
						}
					}
					if (!vals.includes("red")) {
						state.phase = "card";
						advance$1(state, ctx, { advanceTurn: false });
					}
				}
				break;
			}
			case "sip":
				if (ctx.players.some((p) => p.id === a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				{
					const counted = cfg.mode !== "choice" || cfg.drink;
					const cards = `${state.count} card${state.count === 1 ? "" : "s"}`;
					const recap = cfg.match ? `You matched on ${state.matches} of ${cards}` : !counted || !Object.values(state.sips).some((n) => n > 0) ? `${cards} played together` : null;
					ctx.finish(ctx.players.map((p) => ({
						playerId: p.id,
						score: counted ? state.sips[p.id] || 0 : 0
					})), { recap });
				}
				state.over = true;
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, playerId, ctx) {
		var _state$checkins;
		const cfg = ctx.config;
		const voted = Object.keys(state.votes);
		return {
			mode: cfg.mode,
			display: cfg.display || "card",
			drink: !!cfg.drink,
			turns: !!cfg.turns,
			phase: state.phase,
			current: state.current,
			currentPlayer: cfg.turns ? state.turnOrder[state.turn] : null,
			count: state.count,
			left: state.pile.length,
			voted,
			myVote: playerId ? state.votes[playerId] : void 0,
			votes: state.revealed ? state.votes : null,
			revealed: state.revealed,
			result: state.result,
			sips: state.sips,
			matches: state.matches,
			limits: state.limits,
			paused: state.paused,
			pausedBy: state.pausedBy,
			checkins: state.phase === "checkin" ? Object.keys(state.checkins) : null,
			myCheckin: playerId ? (_state$checkins = state.checkins) === null || _state$checkins === void 0 ? void 0 : _state$checkins[playerId] : null,
			spin: state.spin,
			water: state.water,
			deadline: state.deadline,
			over: !!state.over
		};
	}
};
// src/lib/games/engines/_cards.js
var RANKS = [
	"A",
	"2",
	"3",
	"4",
	"5",
	"6",
	"7",
	"8",
	"9",
	"10",
	"J",
	"Q",
	"K"
];
var SUITS = [
	"♠",
	"♥",
	"♦",
	"♣"
];
var rankValue = (c) => RANKS.indexOf(c.r) + 1;
var isRed = (c) => c.s === "♥" || c.s === "♦";
function newDeck(ctx, decks = 1) {
	const d = [];
	for (let k = 0; k < decks; k++) for (const s of SUITS) for (const r of RANKS) d.push({
		r,
		s
	});
	return ctx.shuffle(d);
}
// src/lib/games/engines/royal.js
function rulesFor(ctx) {
	const rules = { ...ROYAL_RULES };
	if (ctx.options.rules) {
		var _c$data;
		const c = ctx.custom(ctx.options.rules);
		for (const [k, v] of Object.entries((c === null || c === void 0 || (_c$data = c.data) === null || _c$data === void 0 ? void 0 : _c$data.rules) || {})) if (rules[k] && (v === null || v === void 0 ? void 0 : v.rule)) rules[k] = {
			title: v.title || rules[k].title,
			rule: v.rule
		};
	}
	return rules;
}
var royal_default = {
	setup(ctx) {
		return {
			deck: newDeck(ctx),
			rules: rulesFor(ctx),
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			current: null,
			drawnBy: null,
			kings: 0,
			cup: [],
			madeRules: [],
			mates: [],
			sips: {},
			drawn: 0,
			history: [],
			over: false
		};
	},
	join(state, p) {
		state.order.push(p.id);
	},
	action(state, a, ctx) {
		switch (a.type) {
			case "draw": {
				assert(!state.over, "The deck is finished");
				const up = state.current ? nextTurn(state.order, state.turn, ctx) : state.turn;
				const upId = state.order[up];
				assert(a.playerId === upId || a.playerId === ctx.hostId, `It's ${nameOf(ctx, upId)}'s turn`);
				state.turn = up;
				const drawer = state.order[state.turn];
				const card = state.deck.pop();
				state.current = card;
				state.drawnBy = drawer;
				state.drawn++;
				state.history.unshift({
					card,
					by: drawer
				});
				state.history = state.history.slice(0, 12);
				if (card.r === "K") {
					state.kings++;
					state.cup.push(drawer);
				}
				if (!state.deck.length || state.kings >= 4) state.over = true;
				break;
			}
			case "makeRule": {
				var _state$current;
				assert(((_state$current = state.current) === null || _state$current === void 0 ? void 0 : _state$current.r) === "J" && a.playerId === state.drawnBy, "Only the Jack drawer makes a rule");
				const text = clampText(a.text, 120);
				assert(text, "Write a rule");
				state.madeRules.push({
					text,
					by: a.playerId
				});
				break;
			}
			case "dropRule":
				assert(a.playerId === ctx.hostId, "Host only");
				state.madeRules.splice(Number(a.index), 1);
				break;
			case "mate":
				var _state$current2;
				assert(((_state$current2 = state.current) === null || _state$current2 === void 0 ? void 0 : _state$current2.r) === "8" && a.playerId === state.drawnBy, "Only the 8 drawer picks a mate");
				assert(ctx.players.some((p) => p.id === a.target) && a.target !== a.playerId, "Pick someone else");
				state.mates = state.mates.filter((m) => m.a !== a.playerId);
				state.mates.push({
					a: a.playerId,
					b: a.target
				});
				break;
			case "sip":
				if (ctx.players.some((p) => p.id === a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
				break;
			case "end":
				assert(a.playerId === ctx.hostId || state.over, "Host only");
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.sips[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me, ctx) {
		const next = state.current ? state.order[nextTurn(state.order, state.turn, ctx)] : state.order[state.turn];
		return {
			current: state.current,
			rule: state.current ? state.rules[state.current.r] : null,
			drawnBy: state.drawnBy,
			next,
			left: state.deck.length,
			kings: state.kings,
			cup: state.cup,
			madeRules: state.madeRules,
			mates: state.mates,
			sips: state.sips,
			history: state.history,
			rules: state.rules,
			over: state.over
		};
	}
};
// src/lib/games/engines/cards.js
var BUS_STAGES = [
	{
		q: "Red or black?",
		choices: [["red", "🟥 Red"], ["black", "⬛ Black"]]
	},
	{
		q: "Higher or lower than your first card?",
		choices: [["higher", "⬆️ Higher"], ["lower", "⬇️ Lower"]]
	},
	{
		q: "Inside or outside your first two?",
		choices: [["inside", "↔️ Inside"], ["outside", "⇔ Outside"]]
	},
	{
		q: "Which suit?",
		choices: [
			["♠", "♠ Spades"],
			["♥", "♥ Hearts"],
			["♦", "♦ Diamonds"],
			["♣", "♣ Clubs"]
		]
	}
];
function draw$1(state, ctx) {
	if (!state.deck.length) {
		state.deck = newDeck(ctx);
		state.reshuffles++;
	}
	return state.deck.pop();
}
function judgeBus(stage, guess, card, hand) {
	const v = rankValue(card);
	if (stage === 0) return guess === "red" === isRed(card);
	if (stage === 1) {
		const f = rankValue(hand[0]);
		return guess === "higher" ? v > f : v < f;
	}
	if (stage === 2) {
		const [lo, hi] = [rankValue(hand[0]), rankValue(hand[1])].sort((a, b) => a - b);
		return guess === "inside" ? v > lo && v < hi : v < lo || v > hi;
	}
	return card.s === guess;
}
var cards_default = {
	setup(ctx) {
		const state = {
			mode: ctx.config.mode || "higherlower",
			deck: newDeck(ctx),
			reshuffles: 0,
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			sips: {},
			last: null,
			current: null,
			streak: 0,
			best: {},
			hand: [],
			stage: 0,
			finished: [],
			attempts: 0,
			over: false
		};
		if (state.mode === "higherlower") state.current = draw$1(state, ctx);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
	},
	action(state, a, ctx) {
		const cur = state.order[state.turn];
		const mine = a.playerId === cur || a.playerId === ctx.hostId;
		switch (a.type) {
			case "guess": {
				assert(!state.over, "Game over");
				assert(mine, `It's ${nameOf(ctx, cur)}'s turn`);
				const card = draw$1(state, ctx);
				if (state.mode === "higherlower") {
					const prev = state.current;
					const dv = rankValue(card) - rankValue(prev);
					const right = a.guess === "same" ? dv === 0 : a.guess === "higher" ? dv > 0 : dv < 0;
					let sips = 0;
					if (right) {
						state.streak++;
						state.best[cur] = Math.max(state.best[cur] || 0, state.streak);
					} else {
						sips = Math.max(1, state.streak);
						state.sips[cur] = (state.sips[cur] || 0) + sips;
						state.streak = 0;
					}
					state.last = {
						prev,
						card,
						guess: a.guess,
						right,
						sips,
						by: cur,
						same: a.guess === "same" && right
					};
					state.current = card;
					if (!right) state.turn = nextTurn(state.order, state.turn, ctx);
				} else {
					const right = judgeBus(state.stage, a.guess, card, state.hand);
					state.attempts++;
					state.hand.push(card);
					state.last = {
						card,
						guess: a.guess,
						right,
						stage: state.stage,
						by: cur
					};
					if (right) {
						state.stage++;
						if (state.stage >= 4) {
							state.finished.push({
								id: cur,
								attempts: state.attempts
							});
							state.last.done = true;
						}
					} else {
						state.sips[cur] = (state.sips[cur] || 0) + state.stage + 1;
						state.last.sips = state.stage + 1;
						state.stage = 0;
						state.last.reset = true;
					}
				}
				break;
			}
			case "continue":
				var _state$last, _state$last2;
				assert(state.mode === "bus", "Bus only");
				assert(mine, "Not your turn");
				if ((_state$last = state.last) === null || _state$last === void 0 ? void 0 : _state$last.reset) state.hand = [];
				if ((_state$last2 = state.last) === null || _state$last2 === void 0 ? void 0 : _state$last2.done) {
					state.hand = [];
					state.stage = 0;
					state.attempts = 0;
					const left = state.order.filter((id) => !state.finished.some((f) => f.id === id) && ctx.players.some((p) => p.id === id));
					if (!left.length) state.over = true;
					else {
						let i = state.turn;
						do
							i = (i + 1) % state.order.length;
						while (!left.includes(state.order[i]));
						state.turn = i;
					}
				}
				state.last = null;
				break;
			case "pass":
				assert(state.mode === "higherlower" && mine, "Not your turn");
				assert(state.streak >= 3, "Get 3 right before passing");
				state.streak = 0;
				state.last = {
					passed: true,
					by: cur
				};
				state.turn = nextTurn(state.order, state.turn, ctx);
				break;
			case "sip":
				if (ctx.players.some((p) => p.id === a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
				break;
			case "end":
				assert(a.playerId === ctx.hostId || state.over, "Host only");
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: -(state.sips[p.id] || 0)
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state) {
		return {
			mode: state.mode,
			current: state.current,
			player: state.order[state.turn],
			streak: state.streak,
			best: state.best,
			last: state.last,
			sips: state.sips,
			hand: state.hand,
			stage: state.stage,
			question: state.mode === "bus" ? BUS_STAGES[Math.min(state.stage, 3)] : null,
			finished: state.finished,
			left: state.deck.length,
			over: state.over
		};
	}
};
// src/lib/games/engines/pyramid.js
var MEMO_SECS = 20;
var pyramid_default = {
	setup(ctx) {
		const deck = newDeck(ctx);
		const hands = {};
		for (const p of ctx.players) hands[p.id] = deck.splice(0, 4);
		const state = {
			deck,
			hands,
			pyramid: deck.splice(0, 15),
			flipped: 0,
			phase: "memorize",
			memoUntil: ctx.now() + MEMO_SECS * 1e3,
			peeks: Object.fromEntries(ctx.players.map((p) => [p.id, 2])),
			peeking: {},
			claims: [],
			sips: {},
			log: []
		};
		ctx.schedule(MEMO_SECS * 1e3, { type: "startFlip" });
		return state;
	},
	action(state, a, ctx) {
		const isHost = a.playerId === ctx.hostId || a.playerId === "system";
		const card = state.pyramid[state.flipped - 1];
		const row = (i) => [
			1,
			1,
			1,
			1,
			1,
			2,
			2,
			2,
			2,
			3,
			3,
			3,
			4,
			4,
			5
		][i];
		switch (a.type) {
			case "startFlip":
				if (state.phase === "memorize") state.phase = "flip";
				break;
			case "flip":
				assert(isHost, "Host flips the cards");
				assert(state.phase === "flip", "Not yet");
				assert(!state.claims.some((c) => c.status === "pending"), "Resolve open claims first");
				if (state.flipped >= 15) {
					state.phase = "done";
					break;
				}
				state.flipped++;
				state.claims = [];
				break;
			case "claim": {
				assert(state.phase === "flip" && card, "Nothing to claim");
				assert(state.hands[a.playerId], "You have no cards");
				assert(ctx.players.some((p) => p.id === a.target) && a.target !== a.playerId, "Pick someone else");
				const slot = Number(a.slot);
				assert(slot >= 0 && slot < 4, "Pick one of your cards");
				assert(!state.claims.some((c) => c.by === a.playerId), "One claim per card");
				state.claims.push({
					by: a.playerId,
					target: a.target,
					slot,
					status: "pending",
					sips: row(state.flipped - 1)
				});
				break;
			}
			case "respond": {
				const c = state.claims.find((x) => x.target === a.playerId && x.status === "pending" && x.by === a.by);
				assert(c, "No claim for you");
				const truthful = state.hands[c.by][c.slot].r === card.r;
				if (a.accept) {
					c.status = "drank";
					state.sips[c.target] = (state.sips[c.target] || 0) + c.sips;
					state.log.unshift(`${nameOf(ctx, c.target)} drank ${c.sips}`);
				} else {
					c.status = truthful ? "bluff-wrong" : "caught";
					c.revealed = state.hands[c.by][c.slot];
					const loser = truthful ? c.target : c.by;
					state.sips[loser] = (state.sips[loser] || 0) + c.sips * 2;
					state.log.unshift(truthful ? `${nameOf(ctx, c.target)} called bluff wrongly: drinks ${c.sips * 2}` : `${nameOf(ctx, c.by)} was caught bluffing: drinks ${c.sips * 2}`);
				}
				if (truthful || !a.accept) {
					if (!state.deck.length) state.deck = newDeck(ctx);
					state.hands[c.by][c.slot] = state.deck.pop();
				}
				state.log = state.log.slice(0, 8);
				break;
			}
			case "peek":
				assert(state.phase === "flip", "Not now");
				assert((state.peeks[a.playerId] || 0) > 0, "No peeks left");
				state.peeks[a.playerId]--;
				state.peeking[a.playerId] = ctx.now() + 4e3;
				ctx.schedule(4100, { type: "tick" });
				break;
			case "tick": break;
			case "end":
				assert(isHost || state.phase === "done", "Host only");
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: -(state.sips[p.id] || 0)
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me, ctx) {
		const showHand = me && state.hands[me] && (state.phase === "memorize" || (state.peeking[me] || 0) > ctx.now() || state.phase === "done");
		return {
			phase: state.phase,
			memoUntil: state.memoUntil,
			pyramid: state.pyramid.map((c, i) => i < state.flipped ? c : null),
			flipped: state.flipped,
			hand: me && state.hands[me] ? showHand ? state.hands[me] : [
				null,
				null,
				null,
				null
			] : null,
			peeks: me ? state.peeks[me] : 0,
			peekUntil: me ? state.peeking[me] || 0 : 0,
			claims: state.claims,
			sips: state.sips,
			log: state.log,
			ranks: RANKS
		};
	}
};
// src/lib/games/engines/dice.js
function destinyRule(d1, d2, rules) {
	const t = d1 + d2;
	const keys = [];
	if (d1 === 1 && d2 === 1) keys.push("snake-eyes");
	else if (d1 === 6 && d2 === 6) keys.push("boxcars");
	else if (d1 === d2) keys.push("doubles");
	if (t === 7) keys.push("seven");
	if (t === 11) keys.push("eleven");
	if (!keys.length) {
		if (d1 === 1 || d2 === 1) keys.push("has-one");
		if (d1 === 3 || d2 === 3) keys.push("has-three");
		if (d1 === 5 || d2 === 5) keys.push("has-five");
		if (t < 6) keys.push("low");
		if (t > 9) keys.push("high");
	}
	if (!keys.length) keys.push("other");
	return keys.map((k) => ({
		key: k,
		...rules[k]
	})).filter((r) => r.rule);
}
var dice_default = {
	setup(ctx) {
		const set = ctx.config.set || "destiny";
		const state = {
			set,
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			roll: null,
			rolls: 0,
			history: [],
			sips: {}
		};
		if (set === "destiny") {
			state.rules = structuredClone(DICE_SETS.destiny.rules);
			if (ctx.options.rules) {
				var _c$data;
				const c = ctx.custom(ctx.options.rules);
				for (const [k, v] of Object.entries((c === null || c === void 0 || (_c$data = c.data) === null || _c$data === void 0 ? void 0 : _c$data.rules) || {})) if (state.rules[k] && (v === null || v === void 0 ? void 0 : v.rule)) state.rules[k] = {
					title: v.title || state.rules[k].title,
					rule: v.rule
				};
			}
		} else {
			const heat = ctx.options.heat || "medium";
			state.actions = [...DICE_SETS.romance.actions[heat]];
			state.places = [...DICE_SETS.romance.places[heat]];
			state.times = [...DICE_SETS.romance.times];
		}
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
	},
	action(state, a, ctx) {
		switch (a.type) {
			case "roll": {
				const up = state.roll ? nextTurn(state.order, state.turn, ctx) : state.turn;
				const upId = state.order[up];
				assert(a.playerId === upId || a.playerId === ctx.hostId || ctx.players.length === 1, `It's ${nameOf(ctx, upId)}'s turn`);
				state.turn = up;
				const by = state.order[state.turn];
				const d1 = 1 + ctx.randInt(6);
				const d2 = 1 + ctx.randInt(6);
				state.rolls++;
				if (state.set === "destiny") state.roll = {
					d1,
					d2,
					by,
					n: state.rolls,
					rules: destinyRule(d1, d2, state.rules)
				};
				else {
					var _partner$id;
					const d3 = 1 + ctx.randInt(6);
					const partner = ctx.players.find((p) => p.id !== by);
					state.roll = {
						d1,
						d2,
						d3,
						by,
						n: state.rolls,
						action: state.actions[d1 - 1],
						place: state.places[d2 - 1],
						secs: state.times[d3 - 1],
						partner: (_partner$id = partner === null || partner === void 0 ? void 0 : partner.id) !== null && _partner$id !== void 0 ? _partner$id : null,
						until: null
					};
				}
				state.history.unshift(state.roll);
				state.history = state.history.slice(0, 10);
				break;
			}
			case "startTimer":
				var _state$roll;
				assert((_state$roll = state.roll) === null || _state$roll === void 0 ? void 0 : _state$roll.secs, "Nothing to time");
				state.roll.until = ctx.now() + state.roll.secs * 1e3;
				break;
			case "sip":
				if (ctx.players.some((p) => p.id === a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.set === "destiny" ? -(state.sips[p.id] || 0) : state.rolls
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me, ctx) {
		const next = state.roll ? state.order[nextTurn(state.order, state.turn, ctx)] : state.order[state.turn];
		return {
			set: state.set,
			roll: state.roll,
			next,
			history: state.history,
			sips: state.sips,
			rules: state.rules,
			actions: state.actions,
			places: state.places
		};
	}
};
// src/lib/games/content/boards.js
var BARCRAWL = [
	{
		t: "🚪 Start — the night begins!",
		k: "start"
	},
	{
		t: "Pre-game: take a sip.",
		k: "drink"
	},
	{
		t: "Toast to the person on your left. Both sip.",
		k: "drink"
	},
	{
		t: "Taxi! Skip ahead 2.",
		k: "jump",
		move: 2
	},
	{
		t: "Tell the group your worst bar story.",
		k: "dare"
	},
	{
		t: "Social! Everybody drinks.",
		k: "drink"
	},
	{
		t: "Lost your ID… go back 3.",
		k: "jump",
		move: -3
	},
	{
		t: "Order for someone else: they sip, you pick who.",
		k: "drink"
	},
	{
		t: "🍹 Bar #1 — Happy hour: hand out 3 sips.",
		k: "bar"
	},
	{
		t: "Do your best bartender impression.",
		k: "dare"
	},
	{
		t: "Water break 💧 — everyone hydrates.",
		k: "safe"
	},
	{
		t: "Dance-off with the player of your choice. Loser sips.",
		k: "dare"
	},
	{
		t: "Shortcut through the alley: jump ahead 3.",
		k: "jump",
		move: 3
	},
	{
		t: "Spilled your drink. Sip twice.",
		k: "drink"
	},
	{
		t: "Truth: who here would you call at 3am?",
		k: "dare"
	},
	{
		t: "Wrong turn — back 2.",
		k: "jump",
		move: -2
	},
	{
		t: "🍺 Bar #2 — karaoke night: sing a line or sip 3.",
		k: "bar"
	},
	{
		t: "Everyone younger than you sips.",
		k: "drink"
	},
	{
		t: "Make a rule that lasts until someone lands here again.",
		k: "dare"
	},
	{
		t: "Snack stop 🍟 — safe square.",
		k: "safe"
	},
	{
		t: "Phone check: show your last text or sip 2.",
		k: "dare"
	},
	{
		t: "Bouncer says no. Back 4!",
		k: "jump",
		move: -4
	},
	{
		t: "Cheers! Pick a drinking buddy for the rest of the game.",
		k: "drink"
	},
	{
		t: "Speak in an accent until your next turn.",
		k: "dare"
	},
	{
		t: "🍷 Bar #3 — rooftop views: everyone else sips.",
		k: "bar"
	},
	{
		t: "Tell a joke. No laughs = sip.",
		k: "dare"
	},
	{
		t: "Free ride home? Jump ahead 2.",
		k: "jump",
		move: 2
	},
	{
		t: "Last call! Finish what is in your glass (or drink a full water).",
		k: "drink"
	},
	{
		t: "Compliment every player.",
		k: "dare"
	},
	{
		t: "Kebab shop 🌯 — refuel, safe square.",
		k: "safe"
	},
	{
		t: "Group photo! Everyone poses.",
		k: "dare"
	},
	{
		t: "🏁 Home! You survived the crawl.",
		k: "finish"
	}
];
var LADDERS = {
	1: 38,
	4: 14,
	9: 31,
	21: 42,
	28: 84,
	36: 44,
	51: 67,
	71: 91,
	80: 100
};
var SNAKES = {
	16: 6,
	47: 26,
	49: 11,
	56: 53,
	62: 19,
	64: 60,
	87: 24,
	93: 73,
	95: 75,
	98: 78
};
// src/lib/games/engines/pathboard.js
var BOT_ID = "bot:Robo";
function seatsNext(state) {
	const n = state.seats.length;
	for (let k = 1; k <= n; k++) {
		const i = (state.turn + k) % n;
		if (!state.finished.includes(state.seats[i])) return i;
	}
	return state.turn;
}
function doRoll(state, ctx, by) {
	const die = 1 + ctx.randInt(6);
	const from = state.pos[by];
	let to = from + die;
	let note = null;
	if (state.board === "ladders") {
		if (to > 100) {
			to = from;
			note = "Need an exact roll to land on 100";
		} else if (LADDERS[to]) {
			note = `🪜 Ladder! ${to} → ${LADDERS[to]}`;
			to = LADDERS[to];
		} else if (SNAKES[to]) {
			note = `🐍 Snake! ${to} → ${SNAKES[to]}`;
			to = SNAKES[to];
		}
		if (to === 100) state.finished.push(by);
	} else {
		const last = BARCRAWL.length - 1;
		to = Math.min(last, to);
		const sq = BARCRAWL[to];
		if (sq.k === "jump") {
			const j = Math.max(0, Math.min(last, to + sq.move));
			note = sq.t;
			to = j;
		}
		if (to === last) state.finished.push(by);
	}
	state.pos[by] = to;
	state.last = {
		by,
		die,
		from,
		to,
		note,
		square: state.board === "barcrawl" ? BARCRAWL[to] : null,
		n: ++state.rolls
	};
	const again = die === 6 && !state.finished.includes(by);
	if (!again) state.turn = seatsNext(state);
	state.last.again = again;
	if (state.seats.filter((s) => !state.finished.includes(s)).length <= (state.seats.length > 1 ? 1 : 0) || state.board === "barcrawl" && state.finished.length) state.over = true;
	if (state.board === "ladders" && state.finished.length && state.seats.includes(BOT_ID) && state.seats.length === 2) state.over = true;
}
function maybeBot(state, ctx) {
	var _state$seats$state$tu;
	if (!state.over && ((_state$seats$state$tu = state.seats[state.turn]) === null || _state$seats$state$tu === void 0 ? void 0 : _state$seats$state$tu.startsWith("bot"))) ctx.schedule(1400, { type: "botRoll" });
}
var pathboard_default = {
	setup(ctx) {
		const board = ctx.config.board || "ladders";
		const seats = ctx.shuffle(ctx.players.map((p) => p.id));
		if (board === "ladders" && seats.length === 1) seats.push(BOT_ID);
		const state = {
			board,
			seats,
			turn: 0,
			pos: Object.fromEntries(seats.map((s) => [s, board === "ladders" ? 0 : 0])),
			finished: [],
			last: null,
			rolls: 0,
			over: false
		};
		maybeBot(state, ctx);
		return state;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case "roll": {
				assert(!state.over, "Game over");
				const cur = state.seats[state.turn];
				assert(!cur.startsWith("bot"), "Wait for the bot");
				assert(a.playerId === cur || a.playerId === ctx.hostId, `It's ${nameOf(ctx, cur)}'s turn`);
				doRoll(state, ctx, cur);
				maybeBot(state, ctx);
				break;
			}
			case "botRoll": {
				const cur = state.seats[state.turn];
				if (state.over || !cur.startsWith("bot")) break;
				doRoll(state, ctx, cur);
				maybeBot(state, ctx);
				break;
			}
			case "end": {
				assert(a.playerId === ctx.hostId || state.over, "Host only");
				const max = state.board === "ladders" ? 100 : BARCRAWL.length - 1;
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.finished.includes(p.id) ? max + 10 - state.finished.indexOf(p.id) : state.pos[p.id] || 0
				})));
				break;
			}
			default: throw new Error("Unknown action");
		}
	},
	view(state) {
		return {
			board: state.board,
			squares: state.board === "barcrawl" ? BARCRAWL : null,
			ladders: state.board === "ladders" ? LADDERS : null,
			snakes: state.board === "ladders" ? SNAKES : null,
			seats: state.seats,
			turn: state.seats[state.turn],
			pos: state.pos,
			finished: state.finished,
			last: state.last,
			over: state.over
		};
	}
};
// src/lib/games/engines/quiz.js
var REVEAL_SECS$10 = 7;
var STRIP_FORFEITS = [
	"Remove one item of clothing",
	"Give a 30-second massage instead",
	"Let your partner pick: a kiss or an item of clothing",
	"Do a slow, teasing spin instead",
	"Whisper something you love about them instead"
];
function shuffleChoices(q, ctx) {
	const order = ctx.shuffle(q.choices.map((_, i) => i));
	return {
		...q,
		choices: order.map((i) => q.choices[i]),
		answer: order.indexOf(q.answer)
	};
}
function mathQuestion(ctx, diff) {
	const r = (a, b) => a + ctx.randInt(b - a + 1);
	let text, ans;
	const ops = diff === "easy" ? ["+", "-"] : diff === "medium" ? [
		"+",
		"-",
		"×"
	] : [
		"×",
		"÷",
		"+",
		"-",
		"mix"
	];
	const op = ctx.pick(ops);
	if (op === "+") {
		const m = diff === "easy" ? 10 : diff === "medium" ? 60 : 500;
		const a = r(1, m), b = r(1, m);
		text = `${a} + ${b}`;
		ans = a + b;
	} else if (op === "-") {
		const a = r(1, diff === "easy" ? 10 : diff === "medium" ? 60 : 500), b = r(0, a);
		text = `${a} − ${b}`;
		ans = a - b;
	} else if (op === "×") {
		const m = diff === "medium" ? 10 : 15;
		const a = r(2, m), b = r(2, m);
		text = `${a} × ${b}`;
		ans = a * b;
	} else if (op === "÷") {
		const b = r(2, 12), ansv = r(2, 12);
		text = `${b * ansv} ÷ ${b}`;
		ans = ansv;
	} else {
		const a = r(2, 9), b = r(2, 9), c = r(1, 20);
		text = `${a} × ${b} + ${c}`;
		ans = a * b + c;
	}
	const set = /* @__PURE__ */ new Set([ans]);
	let guard = 0;
	while (set.size < 4 && guard++ < 50) {
		const d = ans + (ctx.randInt(2) ? 1 : -1) * r(1, Math.max(3, Math.round(Math.abs(ans) * .2)));
		if (d >= 0) set.add(d);
	}
	const choices = ctx.shuffle([...set]).map(String);
	return {
		q: `${text} = ?`,
		choices,
		answer: choices.indexOf(String(ans)),
		category: "math",
		big: true
	};
}
function spellingQuestion(ctx, diff, used) {
	const list = SPELLING[diff] || SPELLING.medium;
	const pool = list.filter((w) => !used.has(w));
	const item = (pool.length ? freshPick(ctx, "spelling", pool, 1) : [ctx.pick(list)])[0];
	used.add(item);
	const [word, sentence] = item.split("|");
	const re = new RegExp(word, "i");
	return {
		type: "type",
		q: "Spell the word you hear",
		say: `${word}. ${sentence} ${word}.`,
		hint: sentence.replace(re, "_".repeat(word.length)),
		text: word,
		category: "spelling",
		letters: word.length
	};
}
function buildQuestions(ctx) {
	const cfg = ctx.config;
	const o = ctx.options;
	const n = Number(o.rounds) || 10;
	if (cfg.generator === "math") return Array.from({ length: n }, () => mathQuestion(ctx, o.difficulty || "medium"));
	if (cfg.generator === "spelling") {
		const used = /* @__PURE__ */ new Set();
		return Array.from({ length: n }, () => spellingQuestion(ctx, o.difficulty || "medium", used));
	}
	let pool = [];
	if (o.customQuiz) {
		var _c$data;
		const c = ctx.custom(o.customQuiz);
		if (c === null || c === void 0 || (_c$data = c.data) === null || _c$data === void 0 || (_c$data = _c$data.questions) === null || _c$data === void 0 ? void 0 : _c$data.length) return c.data.questions.slice(0, Math.max(n, c.data.questions.length)).map((q) => shuffleChoices(q, ctx));
	}
	const packs = o.category && o.category !== "all" ? [o.category] : cfg.packs || ["general"];
	for (const p of packs) pool.push(...(TRIVIA[p] || []).map((q) => ({
		...q,
		category: p
	})));
	if (!pool.length) pool = TRIVIA.general.map((q) => ({
		...q,
		category: "general"
	}));
	return freshPick(ctx, "trivia", pool, n).map((q) => shuffleChoices(q, ctx));
}
function openQuestion(state, ctx) {
	state.phase = "question";
	state.answers = {};
	const secs = Number(ctx.options.timer) || 20;
	state.startedAt = ctx.now();
	state.deadline = ctx.now() + secs * 1e3;
	state.secs = secs;
	ctx.schedule(secs * 1e3 + 150, {
		type: "timeout",
		i: state.i
	});
}
function reveal$5(state, ctx) {
	if (state.phase !== "question") return;
	state.phase = "reveal";
	state.questions[state.i];
	const cfg = ctx.config;
	const outcomes = {};
	const minScore = Math.min(...ctx.players.map((p) => {
		var _state$scores$p$id;
		return (_state$scores$p$id = state.scores[p.id]) !== null && _state$scores$p$id !== void 0 ? _state$scores$p$id : 0;
	}));
	for (const p of ctx.players) {
		const a = state.answers[p.id];
		const correct = !!(a === null || a === void 0 ? void 0 : a.correct);
		let pts = 0;
		if (correct) {
			var _state$scores$p$id2;
			const frac = Math.max(0, 1 - (a.at - state.startedAt) / (state.secs * 1e3));
			pts = 500 + Math.round(500 * frac);
			state.streaks[p.id] = (state.streaks[p.id] || 0) + 1;
			if (state.streaks[p.id] > 1) pts += Math.min(500, (state.streaks[p.id] - 1) * 100);
			if (cfg.easing && ctx.players.length > 2 && ((_state$scores$p$id2 = state.scores[p.id]) !== null && _state$scores$p$id2 !== void 0 ? _state$scores$p$id2 : 0) === minScore) pts = Math.round(pts * 1.5);
		} else {
			var _state$forfeits$p$id;
			state.streaks[p.id] = 0;
			if (cfg.drink) state.sips[p.id] = (state.sips[p.id] || 0) + 1;
			if (cfg.forfeit) state.forfeits[p.id] = {
				text: ctx.pick(STRIP_FORFEITS),
				n: (((_state$forfeits$p$id = state.forfeits[p.id]) === null || _state$forfeits$p$id === void 0 ? void 0 : _state$forfeits$p$id.n) || 0) + 1
			};
		}
		state.scores[p.id] = (state.scores[p.id] || 0) + pts;
		outcomes[p.id] = {
			correct,
			pts,
			answered: !!a,
			choice: a === null || a === void 0 ? void 0 : a.choice,
			text: a === null || a === void 0 ? void 0 : a.text,
			streak: state.streaks[p.id] || 0,
			forfeit: !correct && cfg.forfeit ? state.forfeits[p.id].text : null
		};
	}
	state.outcomes = outcomes;
	state.revealUntil = ctx.now() + REVEAL_SECS$10 * 1e3;
	ctx.schedule(REVEAL_SECS$10 * 1e3, {
		type: "auto",
		i: state.i
	});
}
function next$5(state, ctx) {
	if (state.phase !== "reveal") return;
	state.i++;
	if (state.i >= state.questions.length) {
		state.phase = "done";
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: state.scores[p.id] || 0
		})));
		return;
	}
	openQuestion(state, ctx);
}
var quiz_default = {
	setup(ctx) {
		const state = {
			questions: buildQuestions(ctx),
			i: 0,
			phase: "question",
			answers: {},
			outcomes: null,
			scores: zeroScores(ctx.players),
			streaks: {},
			sips: {},
			forfeits: {},
			deadline: 0
		};
		openQuestion(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case "answer": {
				assert(state.phase === "question", "Too late!");
				assert(!state.answers[a.playerId], "Already answered");
				assert(ctx.players.some((p) => p.id === a.playerId), "Spectators cannot answer");
				const q = state.questions[state.i];
				if (q.type === "type") {
					const text = clampText(a.text, 60);
					assert(text, "Type an answer");
					state.answers[a.playerId] = {
						text,
						at: ctx.now(),
						correct: text.trim().toLowerCase() === q.text.toLowerCase()
					};
				} else {
					const choice = Number(a.choice);
					assert(choice >= 0 && choice < q.choices.length, "Pick an answer");
					state.answers[a.playerId] = {
						choice,
						at: ctx.now(),
						correct: choice === q.answer
					};
				}
				if (ctx.players.every((p) => state.answers[p.id])) reveal$5(state, ctx);
				break;
			}
			case "timeout":
				if (a.i === state.i) reveal$5(state, ctx);
				break;
			case "auto":
				if (a.i === state.i) next$5(state, ctx);
				break;
			case "reveal":
				assert(a.playerId === ctx.hostId, "Host only");
				reveal$5(state, ctx);
				break;
			case "next":
				assert(a.playerId === ctx.hostId, "Host only");
				next$5(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me, ctx) {
		var _state$answers$me;
		const q = state.questions[Math.min(state.i, state.questions.length - 1)];
		const showAnswer = state.phase !== "question";
		const fuzzy = q.type === "type" && showAnswer ? q.text : void 0;
		return {
			phase: state.phase,
			index: state.i,
			total: state.questions.length,
			question: {
				q: q.q,
				type: q.type || "choice",
				choices: q.choices,
				category: q.category,
				say: q.say,
				hint: q.hint,
				letters: q.letters,
				big: q.big,
				answer: showAnswer ? q.answer : void 0,
				text: fuzzy
			},
			deadline: state.phase === "question" ? state.deadline : state.revealUntil,
			secs: state.phase === "question" ? state.secs : REVEAL_SECS$10,
			answered: Object.keys(state.answers),
			myAnswer: me ? (_state$answers$me = state.answers[me]) !== null && _state$answers$me !== void 0 ? _state$answers$me : null : null,
			outcomes: showAnswer ? state.outcomes : null,
			scores: state.scores,
			streaks: state.streaks,
			sips: ctx.config.drink ? state.sips : null,
			forfeits: ctx.config.forfeit ? state.forfeits : null,
			kids: !!ctx.config.kids,
			speak: !!ctx.config.speak,
			drink: !!ctx.config.drink,
			forfeitMode: ctx.config.forfeit || null
		};
	}
};
// src/lib/games/engines/_phase.js
function setPhase(state, ctx, phase, secs = 0) {
	state.phase = phase;
	state.phaseN = (state.phaseN || 0) + 1;
	state.deadline = secs ? ctx.now() + secs * 1e3 : 0;
	state.secs = secs;
	if (secs) ctx.schedule(secs * 1e3 + 150, {
		type: "timeout",
		n: state.phaseN
	});
}
/** True if this action is a timeout for the current phase. */
var isCurrentTimeout = (state, a) => a.type === "timeout" && a.playerId === "system" && a.n === state.phaseN;
var everyone = (ctx, map, exclude = []) => ctx.players.filter((p) => !exclude.includes(p.id)).every((p) => map[p.id] !== void 0);
var isPlayer = (ctx, id) => ctx.players.some((p) => p.id === id);
// src/lib/games/engines/bluff.js
var VOTE_SECS$7 = 40;
var REVEAL_SECS$9 = 12;
function startRound$3(state, ctx) {
	state.prompt = state.prompts[state.round];
	state.fakes = {};
	state.votes = {};
	state.options = null;
	state.reveal = null;
	setPhase(state, ctx, "write", Number(ctx.options.timer) || 75);
}
function startVote$1(state, ctx) {
	const opts = Object.entries(state.fakes).map(([by, text]) => ({
		text,
		by
	}));
	opts.push({
		text: state.prompt.answer,
		by: null
	});
	state.options = ctx.shuffle(opts).map((o, i) => ({
		...o,
		id: i
	}));
	setPhase(state, ctx, "vote", VOTE_SECS$7);
}
function doReveal$2(state, ctx) {
	const truthId = state.options.find((o) => o.by === null).id;
	const gained = {};
	for (const [voter, optId] of Object.entries(state.votes)) {
		const opt = state.options[optId];
		if (opt.by === null) gained[voter] = (gained[voter] || 0) + 1e3;
		else gained[opt.by] = (gained[opt.by] || 0) + 500;
	}
	for (const [id, g] of Object.entries(gained)) state.scores[id] = (state.scores[id] || 0) + g;
	state.reveal = {
		truthId,
		gained
	};
	setPhase(state, ctx, "reveal", REVEAL_SECS$9);
}
function nextRound$1(state, ctx) {
	state.round++;
	if (state.round >= state.prompts.length) {
		state.phase = "done";
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: state.scores[p.id] || 0
		})));
	} else startRound$3(state, ctx);
}
var bluff_default = {
	setup(ctx) {
		const src = ctx.config.pack === "facts" ? FACTS : BLUFF_WORDS;
		const n = Number(ctx.options.rounds) || 6;
		const state = {
			pack: ctx.config.pack || "words",
			prompts: freshPick(ctx, "bluff", src, n),
			round: 0,
			scores: zeroScores(ctx.players)
		};
		startRound$3(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "write") startVote$1(state, ctx);
			else if (state.phase === "vote") doReveal$2(state, ctx);
			else if (state.phase === "reveal") nextRound$1(state, ctx);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "submit": {
				assert(state.phase === "write", "Writing time is over");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot play");
				const text = clampText(a.text, 160);
				assert(text, "Write something");
				assert(!fuzzyMatch(text, state.prompt.answer), "That's the real answer! Write a convincing fake instead 😉");
				state.fakes[a.playerId] = text;
				if (everyone(ctx, state.fakes)) startVote$1(state, ctx);
				break;
			}
			case "vote": {
				assert(state.phase === "vote", "Not voting now");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot vote");
				const opt = state.options[Number(a.option)];
				assert(opt, "Pick an answer");
				assert(opt.by !== a.playerId, "You can't pick your own fake!");
				state.votes[a.playerId] = opt.id;
				if (everyone(ctx, state.votes)) doReveal$2(state, ctx);
				break;
			}
			case "skip":
				assert(a.playerId === ctx.hostId, "Host only");
				if (state.phase === "write") startVote$1(state, ctx);
				else if (state.phase === "vote") doReveal$2(state, ctx);
				else if (state.phase === "reveal") nextRound$1(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		var _state$prompt, _state$fakes$me, _state$options;
		const showBy = state.phase === "reveal";
		return {
			pack: state.pack,
			phase: state.phase,
			round: state.round,
			rounds: state.prompts.length,
			prompt: (_state$prompt = state.prompt) === null || _state$prompt === void 0 ? void 0 : _state$prompt.prompt,
			answer: showBy ? state.prompt.answer : null,
			deadline: state.deadline,
			secs: state.secs,
			submitted: Object.keys(state.fakes),
			myFake: me ? (_state$fakes$me = state.fakes[me]) !== null && _state$fakes$me !== void 0 ? _state$fakes$me : null : null,
			options: (_state$options = state.options) === null || _state$options === void 0 ? void 0 : _state$options.map((o) => ({
				id: o.id,
				text: o.text,
				mine: o.by === me && me != null,
				by: showBy ? o.by : void 0
			})),
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : void 0,
			votes: showBy ? state.votes : null,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
// src/lib/games/engines/write.js
var VOTE_SECS$6 = 35;
var REVEAL_SECS$8 = 10;
function startRound$2(state, ctx) {
	state.prompt = state.prompts[state.round];
	state.answers = {};
	state.votes = {};
	state.options = null;
	state.reveal = null;
	setPhase(state, ctx, "write", Number(ctx.options.timer) || 60);
}
function startVote(state, ctx) {
	const entries = Object.entries(state.answers);
	if (entries.length < 2) {
		state.options = entries.map(([by, text], id) => ({
			id,
			by,
			text
		}));
		return doReveal$1(state, ctx);
	}
	state.options = ctx.shuffle(entries.map(([by, text]) => ({
		by,
		text
	}))).map((o, id) => ({
		...o,
		id
	}));
	setPhase(state, ctx, "vote", VOTE_SECS$6);
}
function doReveal$1(state, ctx) {
	const counts = {};
	for (const optId of Object.values(state.votes)) counts[optId] = (counts[optId] || 0) + 1;
	const max = Math.max(0, ...Object.values(counts));
	const gained = {};
	for (const o of state.options) {
		const c = counts[o.id] || 0;
		let g = c * 100;
		if (c && c === max) g += 200;
		if (c && c === Object.keys(state.votes).length && c > 1) g += 300;
		gained[o.by] = g;
		state.scores[o.by] = (state.scores[o.by] || 0) + g;
	}
	state.reveal = {
		counts,
		max,
		gained
	};
	setPhase(state, ctx, "reveal", REVEAL_SECS$8);
}
function nextRound(state, ctx) {
	state.round++;
	if (state.round >= state.prompts.length) {
		state.phase = "done";
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: state.scores[p.id] || 0
		})));
	} else startRound$2(state, ctx);
}
var write_default = {
	setup(ctx) {
		const src = ctx.config.pack === "captions" ? CAPTIONS : PUNCHLINES;
		const n = Number(ctx.options.rounds) || 6;
		const state = {
			pack: ctx.config.pack,
			prompts: freshPick(ctx, "write", src, n),
			round: 0,
			scores: zeroScores(ctx.players)
		};
		startRound$2(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "write") startVote(state, ctx);
			else if (state.phase === "vote") doReveal$1(state, ctx);
			else if (state.phase === "reveal") nextRound(state, ctx);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "submit": {
				assert(state.phase === "write", "Writing time is over");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot play");
				const text = clampText(a.text, 140);
				assert(text, "Write something");
				state.answers[a.playerId] = text;
				if (everyone(ctx, state.answers)) startVote(state, ctx);
				break;
			}
			case "vote": {
				assert(state.phase === "vote", "Not voting now");
				const opt = state.options[Number(a.option)];
				assert(opt, "Pick one");
				assert(opt.by !== a.playerId, "No voting for yourself!");
				state.votes[a.playerId] = opt.id;
				if (everyone(ctx, state.votes)) doReveal$1(state, ctx);
				break;
			}
			case "skip":
				assert(a.playerId === ctx.hostId, "Host only");
				if (state.phase === "write") startVote(state, ctx);
				else if (state.phase === "vote") doReveal$1(state, ctx);
				else if (state.phase === "reveal") nextRound(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		var _state$answers$me, _state$options;
		const showBy = state.phase === "reveal";
		return {
			pack: state.pack,
			phase: state.phase,
			round: state.round,
			rounds: state.prompts.length,
			prompt: state.prompt,
			deadline: state.deadline,
			secs: state.secs,
			submitted: Object.keys(state.answers),
			myAnswer: me ? (_state$answers$me = state.answers[me]) !== null && _state$answers$me !== void 0 ? _state$answers$me : null : null,
			options: (_state$options = state.options) === null || _state$options === void 0 ? void 0 : _state$options.map((o) => ({
				id: o.id,
				text: o.text,
				mine: o.by === me && me != null,
				by: showBy ? o.by : void 0
			})),
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : void 0,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
// src/lib/games/engines/twotruths.js
var WRITE_SECS$2 = 150;
var VOTE_SECS$5 = 45;
var REVEAL_SECS$7 = 10;
function startJudging(state, ctx) {
	state.queue = ctx.shuffle(Object.keys(state.entries));
	state.qi = -1;
	nextSubject(state, ctx);
}
function nextSubject(state, ctx) {
	state.qi++;
	state.votes = {};
	state.reveal = null;
	if (state.qi >= state.queue.length) {
		state.phase = "done";
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: state.scores[p.id] || 0
		})));
		return;
	}
	const e = state.entries[state.queue[state.qi]];
	const order = ctx.shuffle([
		0,
		1,
		2
	]);
	state.shown = order.map((i) => e.items[i]);
	state.lieShown = order.indexOf(e.lie);
	setPhase(state, ctx, "vote", VOTE_SECS$5);
}
function doReveal(state, ctx) {
	const subject = state.queue[state.qi];
	const voters = Object.keys(state.votes);
	const right = voters.filter((v) => state.votes[v] === state.lieShown);
	const fooled = voters.filter((v) => state.votes[v] !== state.lieShown);
	for (const id of right) state.scores[id] = (state.scores[id] || 0) + 500;
	state.scores[subject] = (state.scores[subject] || 0) + fooled.length * 500;
	if (ctx.config.drink) {
		for (const id of fooled) state.sips[id] = (state.sips[id] || 0) + 1;
		if (voters.length && !fooled.length) state.sips[subject] = (state.sips[subject] || 0) + 2;
	}
	state.reveal = {
		right,
		fooled,
		lie: state.lieShown
	};
	setPhase(state, ctx, "reveal", REVEAL_SECS$7);
}
var twotruths_default = {
	setup(ctx) {
		const state = {
			entries: {},
			scores: zeroScores(ctx.players),
			sips: {},
			queue: [],
			qi: -1,
			votes: {},
			shown: null,
			reveal: null
		};
		setPhase(state, ctx, "write", WRITE_SECS$2);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "write") Object.keys(state.entries).length ? startJudging(state, ctx) : setPhase(state, ctx, "write", WRITE_SECS$2);
			else if (state.phase === "vote") doReveal(state, ctx);
			else if (state.phase === "reveal") nextSubject(state, ctx);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "submit": {
				assert(state.phase === "write", "Writing is over");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot play");
				const items = (a.items || []).map((t) => clampText(t, 160));
				assert(items.length === 3 && items.every(Boolean), "Write all three");
				const lie = Number(a.lie);
				assert(lie >= 0 && lie < 3, "Mark which one is the lie");
				state.entries[a.playerId] = {
					items,
					lie
				};
				if (everyone(ctx, state.entries)) startJudging(state, ctx);
				break;
			}
			case "vote": {
				assert(state.phase === "vote", "Not voting now");
				const subject = state.queue[state.qi];
				assert(a.playerId !== subject, "You know the answer!");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot vote");
				const c = Number(a.choice);
				assert(c >= 0 && c < 3, "Pick one");
				state.votes[a.playerId] = c;
				if (everyone(ctx, state.votes, [subject])) doReveal(state, ctx);
				break;
			}
			case "skip":
				assert(a.playerId === ctx.hostId, "Host only");
				if (state.phase === "write") {
					assert(Object.keys(state.entries).length, "Nobody has written yet");
					startJudging(state, ctx);
				} else if (state.phase === "vote") doReveal(state, ctx);
				else if (state.phase === "reveal") nextSubject(state, ctx);
				break;
			case "sip":
				if (isPlayer(ctx, a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me, ctx) {
		var _state$entries$me, _state$queue$state$qi;
		return {
			phase: state.phase,
			deadline: state.deadline,
			secs: state.secs,
			submitted: Object.keys(state.entries),
			mine: me ? (_state$entries$me = state.entries[me]) !== null && _state$entries$me !== void 0 ? _state$entries$me : null : null,
			subject: (_state$queue$state$qi = state.queue[state.qi]) !== null && _state$queue$state$qi !== void 0 ? _state$queue$state$qi : null,
			index: state.qi,
			total: state.queue.length,
			shown: state.shown,
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : void 0,
			votes: state.phase === "reveal" ? state.votes : null,
			reveal: state.reveal,
			scores: state.scores,
			sips: ctx.config.drink ? state.sips : null
		};
	}
};
// src/lib/games/engines/hottakes.js
var VOTE_SECS$4 = 30;
var REVEAL_SECS$6 = 10;
function start$6(state, ctx) {
	state.take = state.takes[state.round];
	state.votes = {};
	state.reveal = null;
	setPhase(state, ctx, "vote", VOTE_SECS$4);
}
function reveal$4(state, ctx) {
	const vs = Object.entries(state.votes);
	const agree = vs.filter(([, v]) => v.agree).length;
	const pct = vs.length ? Math.round(agree / vs.length * 100) : 0;
	const gained = {};
	for (const [id, v] of vs) {
		const g = Math.max(0, 1e3 - Math.abs(v.guess - pct) * 20);
		gained[id] = g;
		state.scores[id] = (state.scores[id] || 0) + g;
	}
	const lone = vs.filter(([, v]) => vs.filter(([, w]) => w.agree === v.agree).length === 1 && vs.length > 2).map(([id]) => id);
	for (const id of lone) {
		state.scores[id] += 250;
		gained[id] += 250;
	}
	state.reveal = {
		agree,
		total: vs.length,
		pct,
		gained,
		lone
	};
	setPhase(state, ctx, "reveal", REVEAL_SECS$6);
}
function next$4(state, ctx) {
	state.round++;
	if (state.round >= state.takes.length) {
		state.phase = "done";
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: state.scores[p.id] || 0
		})));
	} else start$6(state, ctx);
}
var hottakes_default = {
	setup(ctx) {
		const state = {
			takes: freshPick(ctx, "hottakes", HOT_TAKES, Number(ctx.options.rounds) || 8),
			round: 0,
			scores: zeroScores(ctx.players)
		};
		start$6(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) return state.phase === "vote" ? reveal$4(state, ctx) : state.phase === "reveal" ? next$4(state, ctx) : void 0;
		switch (a.type) {
			case "timeout": return;
			case "vote": {
				assert(state.phase === "vote", "Too late");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot vote");
				const guess = Math.max(0, Math.min(100, Math.round(Number(a.guess) || 0)));
				state.votes[a.playerId] = {
					agree: !!a.agree,
					guess
				};
				if (everyone(ctx, state.votes)) reveal$4(state, ctx);
				break;
			}
			case "skip":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase === "vote" ? reveal$4(state, ctx) : next$4(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.takes.length,
			take: state.take,
			deadline: state.deadline,
			secs: state.secs,
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : void 0,
			votes: state.phase === "reveal" ? state.votes : null,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
// src/lib/games/engines/spectrum.js
var CLUE_SECS$1 = 60;
var GUESS_SECS$2 = 40;
var REVEAL_SECS$5 = 10;
var pointsFor = (d) => d <= 4 ? 4 : d <= 10 ? 3 : d <= 17 ? 2 : 0;
function start$5(state, ctx) {
	state.pair = state.pairs[state.round % state.pairs.length];
	state.target = 5 + ctx.randInt(91);
	state.clue = null;
	state.guesses = {};
	state.reveal = null;
	setPhase(state, ctx, "clue", CLUE_SECS$1);
}
function reveal$3(state, ctx) {
	const gained = {};
	const psychic = state.order[state.turn];
	let total = 0;
	for (const [id, g] of Object.entries(state.guesses)) {
		const pts = pointsFor(Math.abs(g - state.target));
		gained[id] = pts;
		total += pts;
		state.scores[id] = (state.scores[id] || 0) + pts;
	}
	const n = Object.keys(state.guesses).length;
	const pts = n ? Math.round(total / n) : 0;
	gained[psychic] = (gained[psychic] || 0) + pts;
	state.scores[psychic] = (state.scores[psychic] || 0) + pts;
	state.reveal = {
		target: state.target,
		gained
	};
	setPhase(state, ctx, "reveal", REVEAL_SECS$5);
}
function next$3(state, ctx) {
	state.round++;
	if (state.round >= state.rounds) {
		state.phase = "done";
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: state.scores[p.id] || 0
		})));
		return;
	}
	state.turn = nextTurn(state.order, state.turn, ctx);
	start$5(state, ctx);
}
var spectrum_default = {
	setup(ctx) {
		const state = {
			pairs: fresh(ctx, "spectrum", SPECTRUMS, Number(ctx.options.rounds) || 8),
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			round: 0,
			rounds: Number(ctx.options.rounds) || 8,
			scores: zeroScores(ctx.players)
		};
		start$5(state, ctx);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const psychic = state.order[state.turn];
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "clue") {
				state.clue = "(no clue — go with your gut!)";
				setPhase(state, ctx, "guess", GUESS_SECS$2);
			} else if (state.phase === "guess") reveal$3(state, ctx);
			else if (state.phase === "reveal") next$3(state, ctx);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "clue":
				assert(state.phase === "clue", "Not now");
				assert(a.playerId === psychic, "Only the psychic gives the clue");
				state.clue = clampText(a.text, 80);
				assert(state.clue, "Write a clue");
				setPhase(state, ctx, "guess", GUESS_SECS$2);
				if (ctx.players.length < 2) reveal$3(state, ctx);
				break;
			case "guess":
				assert(state.phase === "guess", "Not guessing now");
				assert(a.playerId !== psychic, "The psychic knows already!");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot guess");
				state.guesses[a.playerId] = Math.max(0, Math.min(100, Math.round(Number(a.value) || 0)));
				if (everyone(ctx, state.guesses, [psychic])) reveal$3(state, ctx);
				break;
			case "skip":
				assert(a.playerId === ctx.hostId, "Host only");
				if (state.phase === "clue") {
					state.clue = state.clue || "(skipped)";
					setPhase(state, ctx, "guess", GUESS_SECS$2);
				} else if (state.phase === "guess") reveal$3(state, ctx);
				else next$3(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		const psychic = state.order[state.turn];
		const showTarget = me === psychic || state.phase === "reveal";
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.rounds,
			psychic,
			left: state.pair[0],
			right: state.pair[1],
			target: showTarget ? state.target : null,
			clue: state.clue,
			deadline: state.deadline,
			secs: state.secs,
			guessed: Object.keys(state.guesses),
			myGuess: me ? state.guesses[me] : void 0,
			guesses: state.phase === "reveal" ? state.guesses : null,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
// src/lib/games/engines/debate.js
var PREP_SECS = 20;
var VOTE_SECS$3 = 25;
var REVEAL_SECS$4 = 8;
function start$4(state, ctx) {
	var _ids$;
	state.topic = state.topics[state.round % state.topics.length];
	const ids = ctx.shuffle(ctx.players.map((p) => p.id)).sort((x, y) => (state.debated[x] || 0) - (state.debated[y] || 0));
	state.a = ids[0];
	state.b = (_ids$ = ids[1]) !== null && _ids$ !== void 0 ? _ids$ : ids[0];
	state.debated[state.a] = (state.debated[state.a] || 0) + 1;
	state.debated[state.b] = (state.debated[state.b] || 0) + 1;
	state.votes = {};
	state.reveal = null;
	setPhase(state, ctx, "prep", PREP_SECS);
}
function reveal$2(state, ctx) {
	const a = Object.values(state.votes).filter((v) => v === "a").length;
	const b = Object.values(state.votes).filter((v) => v === "b").length;
	const winner = a === b ? null : a > b ? state.a : state.b;
	if (winner) state.scores[winner] = (state.scores[winner] || 0) + 1e3;
	else {
		state.scores[state.a] += 400;
		state.scores[state.b] += 400;
	}
	for (const [id, v] of Object.entries(state.votes)) if ((v === "a" ? state.a : state.b) === winner) state.scores[id] = (state.scores[id] || 0) + 100;
	state.reveal = {
		a,
		b,
		winner
	};
	setPhase(state, ctx, "reveal", REVEAL_SECS$4);
}
function next$2(state, ctx) {
	state.round++;
	if (state.round >= state.rounds) {
		state.phase = "done";
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: state.scores[p.id] || 0
		})));
	} else start$4(state, ctx);
}
var debate_default = {
	setup(ctx) {
		const state = {
			topics: fresh(ctx, "debate", DEBATES, Number(ctx.options.rounds) || 4),
			round: 0,
			rounds: Number(ctx.options.rounds) || 4,
			debated: {},
			scores: zeroScores(ctx.players)
		};
		start$4(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const speech = Number(ctx.options.speech) || 45;
		const advance = () => {
			if (state.phase === "prep") setPhase(state, ctx, "speechA", speech);
			else if (state.phase === "speechA") setPhase(state, ctx, "speechB", speech);
			else if (state.phase === "speechB") setPhase(state, ctx, "vote", VOTE_SECS$3);
			else if (state.phase === "vote") reveal$2(state, ctx);
			else if (state.phase === "reveal") next$2(state, ctx);
		};
		if (isCurrentTimeout(state, a)) return advance();
		switch (a.type) {
			case "timeout": return;
			case "done":
				assert(a.playerId === ctx.hostId || state.phase === "speechA" && a.playerId === state.a || state.phase === "speechB" && a.playerId === state.b || state.phase === "prep" && [state.a, state.b].includes(a.playerId), "Not your turn to speak");
				advance();
				break;
			case "vote":
				assert(state.phase === "vote", "Not voting yet");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot vote");
				assert(![state.a, state.b].includes(a.playerId) || ctx.players.length <= 2, "Debaters cannot vote");
				state.votes[a.playerId] = a.side === "b" ? "b" : "a";
				if (everyone(ctx, state.votes, ctx.players.length > 2 ? [state.a, state.b] : [])) reveal$2(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.rounds,
			topic: state.topic,
			a: state.a,
			b: state.b,
			deadline: state.deadline,
			secs: state.secs,
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : void 0,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
// src/lib/games/engines/categories.js
var LETTERS = "ABCDEFGHIJKLMNOPRSTW".split("");
var PER_ROUND = 6;
function start$3(state, ctx) {
	const unused = LETTERS.filter((l) => !state.usedLetters.includes(l));
	state.letter = ctx.pick(unused.length ? unused : LETTERS);
	state.usedLetters.push(state.letter);
	state.cats = freshPick(ctx, "categories", CATEGORIES_LIST, PER_ROUND);
	state.answers = {};
	state.challenges = {};
	state.result = null;
	setPhase(state, ctx, "write", Number(ctx.options.timer) || 90);
}
function score(state, ctx) {
	const n = ctx.players.length;
	const result = {};
	for (let c = 0; c < state.cats.length; c++) {
		const counts = {};
		for (const [, ans] of Object.entries(state.answers)) {
			const k = norm(ans[c] || "");
			if (k) counts[k] = (counts[k] || 0) + 1;
		}
		for (const [id, ans] of Object.entries(state.answers)) {
			const k = norm(ans[c] || "");
			const key = `${id}:${c}`;
			const challengers = Object.keys(state.challenges[key] || {}).length;
			let pts = 0;
			let why = "";
			if (!k) why = "blank";
			else if (k[0] !== state.letter.toLowerCase()) why = `doesn't start with ${state.letter}`;
			else if (challengers > (n - 1) / 2) why = "vetoed";
			else if (counts[k] > 1) why = "duplicate";
			else pts = k.includes(" ") ? 2 : 1;
			result[key] = {
				pts,
				why
			};
			state.scores[id] = (state.scores[id] || 0) + pts;
		}
	}
	state.result = result;
}
var categories_default = {
	setup(ctx) {
		const state = {
			round: 0,
			rounds: Number(ctx.options.rounds) || 3,
			usedLetters: [],
			scores: zeroScores(ctx.players)
		};
		start$3(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "write") setPhase(state, ctx, "review", 0);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "save":
				assert(state.phase === "write", "Time's up!");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot play");
				state.answers[a.playerId] = (a.answers || []).slice(0, state.cats.length).map((t) => clampText(t, 40));
				if (a.final) {
					state.done = state.done || {};
					state.done[a.playerId] = true;
					if (everyone(ctx, state.done)) setPhase(state, ctx, "review", 0);
				}
				break;
			case "stop":
				var _state$answers$a$play;
				assert(state.phase === "write", "Not now");
				assert(((_state$answers$a$play = state.answers[a.playerId]) === null || _state$answers$a$play === void 0 ? void 0 : _state$answers$a$play.filter(Boolean).length) === state.cats.length, "Fill every category first");
				if (state.deadline - ctx.now() > 1e4) setPhase(state, ctx, "write", 10);
				state.stoppedBy = a.playerId;
				break;
			case "challenge": {
				assert(state.phase === "review", "Not reviewing");
				const key = String(a.key);
				assert(!key.startsWith(a.playerId + ":"), "Can't veto yourself");
				state.challenges[key] = state.challenges[key] || {};
				if (state.challenges[key][a.playerId]) delete state.challenges[key][a.playerId];
				else state.challenges[key][a.playerId] = true;
				break;
			}
			case "score":
				assert(a.playerId === ctx.hostId, "Host only");
				assert(state.phase === "review", "Not reviewing");
				score(state, ctx);
				state.phase = "scored";
				break;
			case "next":
				assert(a.playerId === ctx.hostId, "Host only");
				assert(state.phase === "scored", "Score the round first");
				state.round++;
				state.done = {};
				state.stoppedBy = null;
				if (state.round >= state.rounds) {
					state.phase = "done";
					ctx.finish(ctx.players.map((p) => ({
						playerId: p.id,
						score: state.scores[p.id] || 0
					})));
				} else start$3(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		var _state$answers$me;
		const open = state.phase !== "write";
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.rounds,
			letter: state.letter,
			cats: state.cats,
			deadline: state.deadline,
			secs: state.secs,
			mine: me ? (_state$answers$me = state.answers[me]) !== null && _state$answers$me !== void 0 ? _state$answers$me : [] : [],
			done: Object.keys(state.done || {}),
			stoppedBy: state.stoppedBy,
			answers: open ? state.answers : null,
			challenges: open ? Object.fromEntries(Object.entries(state.challenges).map(([k, v]) => [k, Object.keys(v)])) : null,
			result: state.result,
			scores: state.scores
		};
	}
};
// src/lib/games/engines/survey.js
var GUESS_SECS$1 = 45;
var MAX_GUESSES = 3;
function start$2(state, ctx) {
	state.survey = state.surveys[state.round];
	state.guesses = {};
	state.found = {};
	state.strikes = {};
	setPhase(state, ctx, "guess", GUESS_SECS$1);
}
function matchAnswer(survey, text) {
	return survey.a.findIndex(([ans, , ...aliases]) => fuzzyMatch(text, [ans, ...aliases]));
}
function finishRound(state, ctx) {
	setPhase(state, ctx, "reveal", 0);
}
var survey_default = {
	setup(ctx) {
		const state = {
			surveys: freshPick(ctx, "survey", SURVEYS, Number(ctx.options.rounds) || 5),
			round: 0,
			scores: zeroScores(ctx.players)
		};
		start$2(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "guess") finishRound(state, ctx);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "guess": {
				assert(state.phase === "guess", "Time's up");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot play");
				const mine = state.guesses[a.playerId] = state.guesses[a.playerId] || [];
				assert(mine.length < MAX_GUESSES, "No guesses left");
				const text = clampText(a.text, 40);
				assert(text, "Type a guess");
				const idx = matchAnswer(state.survey, text);
				assert(!(idx >= 0 && mine.some((g) => g.idx === idx)), "You already got that one");
				mine.push({
					text,
					idx
				});
				if (idx >= 0) {
					const pts = state.survey.a[idx][1];
					state.scores[a.playerId] = (state.scores[a.playerId] || 0) + pts;
					(state.found[idx] = state.found[idx] || []).push(a.playerId);
				} else state.strikes[a.playerId] = (state.strikes[a.playerId] || 0) + 1;
				if (ctx.players.every((p) => (state.guesses[p.id] || []).length >= MAX_GUESSES)) finishRound(state, ctx);
				break;
			}
			case "next":
				assert(a.playerId === ctx.hostId, "Host only");
				if (state.phase === "guess") return finishRound(state, ctx);
				state.round++;
				if (state.round >= state.surveys.length) {
					state.phase = "done";
					ctx.finish(ctx.players.map((p) => ({
						playerId: p.id,
						score: state.scores[p.id] || 0
					})));
				} else start$2(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		const open = state.phase !== "guess";
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.surveys.length,
			question: state.survey.q,
			board: state.survey.a.map(([ans, pts], i) => ({
				ans: open || state.found[i] ? ans : null,
				pts: open || state.found[i] ? pts : null,
				by: state.found[i] || []
			})),
			deadline: state.deadline,
			secs: state.secs,
			myGuesses: me ? state.guesses[me] || [] : [],
			maxGuesses: MAX_GUESSES,
			guessCount: Object.fromEntries(Object.entries(state.guesses).map(([k, v]) => [k, v.length])),
			strikes: state.strikes,
			scores: state.scores
		};
	}
};
// src/lib/games/engines/howwell.js
var SECS = 40;
var REVEAL_SECS$3 = 9;
function start$1(state, ctx) {
	state.q = state.questions[state.round % state.questions.length];
	state.subjectAnswer = null;
	state.guesses = {};
	state.reveal = null;
	setPhase(state, ctx, "answer", SECS);
}
function reveal$1(state, ctx) {
	const subject = state.order[state.turn];
	const right = Object.entries(state.guesses).filter(([, g]) => g === state.subjectAnswer).map(([id]) => id);
	for (const id of right) state.scores[id] = (state.scores[id] || 0) + 500;
	state.scores[subject] = (state.scores[subject] || 0) + right.length * 100;
	state.reveal = {
		right,
		answer: state.subjectAnswer
	};
	setPhase(state, ctx, "reveal", REVEAL_SECS$3);
}
function next$1(state, ctx) {
	state.round++;
	if (state.round >= state.rounds) {
		state.phase = "done";
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: state.scores[p.id] || 0
		})));
		return;
	}
	state.turn = nextTurn(state.order, state.turn, ctx);
	start$1(state, ctx);
}
var howwell_default = {
	setup(ctx) {
		const state = {
			questions: fresh(ctx, "howwell", HOWWELL, Number(ctx.options.rounds) || 10),
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			round: 0,
			rounds: Number(ctx.options.rounds) || 10,
			scores: zeroScores(ctx.players)
		};
		start$1(state, ctx);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const subject = state.order[state.turn];
		const ready = () => state.subjectAnswer !== null && everyone(ctx, state.guesses, [subject]);
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "answer") state.subjectAnswer === null ? next$1(state, ctx) : reveal$1(state, ctx);
			else if (state.phase === "reveal") next$1(state, ctx);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "pick": {
				assert(state.phase === "answer", "Too late");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot play");
				const c = Number(a.choice);
				assert(c >= 0 && c < state.q.choices.length, "Pick one");
				if (a.playerId === subject) state.subjectAnswer = c;
				else state.guesses[a.playerId] = c;
				if (ready()) reveal$1(state, ctx);
				break;
			}
			case "skip":
				assert(a.playerId === ctx.hostId, "Host only");
				if (state.phase === "answer" && state.subjectAnswer !== null) reveal$1(state, ctx);
				else next$1(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		const subject = state.order[state.turn];
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.rounds,
			subject,
			q: state.q.q,
			choices: state.q.choices,
			deadline: state.deadline,
			secs: state.secs,
			subjectDone: state.subjectAnswer !== null,
			guessed: Object.keys(state.guesses),
			myPick: me === subject ? state.subjectAnswer : me ? state.guesses[me] : void 0,
			guesses: state.phase === "reveal" ? state.guesses : null,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
// src/lib/games/engines/selfquiz.js
var WRITE_SECS$1 = 300;
var ANSWER_SECS = 25;
var REVEAL_SECS$2 = 7;
var IDEAS = [
	"What is my favorite food?",
	"Where was I born?",
	"What was my first job?",
	"What am I most afraid of?",
	"What is my dream holiday?",
	"What did I want to be as a kid?",
	"What is my favorite movie?",
	"Which song do I sing in the shower?",
	"What is my most-used emoji?",
	"What is my hidden talent?",
	"What is my go-to snack?",
	"Which chore do I hate most?"
];
function startQuiz(state, ctx) {
	const all = [];
	for (const [by, qs] of Object.entries(state.written)) for (const q of qs) all.push({
		...q,
		by
	});
	state.questions = ctx.shuffle(all);
	state.i = -1;
	nextQ(state, ctx);
}
function nextQ(state, ctx) {
	state.i++;
	state.answers = {};
	if (state.i >= state.questions.length) {
		state.phase = "done";
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: state.scores[p.id] || 0
		})));
		return;
	}
	const q = state.questions[state.i];
	const order = ctx.shuffle(q.choices.map((_, i) => i));
	state.shown = {
		q: q.q,
		choices: order.map((i) => q.choices[i]),
		answer: order.indexOf(0),
		by: q.by
	};
	state.startedAt = ctx.now();
	setPhase(state, ctx, "answer", ANSWER_SECS);
}
function reveal(state, ctx) {
	const gained = {};
	for (const [id, a] of Object.entries(state.answers)) {
		if (a.choice !== state.shown.answer) continue;
		const g = 500 + Math.round(500 * Math.max(0, 1 - (a.at - state.startedAt) / (ANSWER_SECS * 1e3)));
		gained[id] = g;
		state.scores[id] = (state.scores[id] || 0) + g;
	}
	const author = state.shown.by;
	const n = Object.keys(gained).length;
	if (n) {
		gained[author] = (gained[author] || 0) + n * 100;
		state.scores[author] = (state.scores[author] || 0) + n * 100;
	}
	state.gained = gained;
	setPhase(state, ctx, "reveal", REVEAL_SECS$2);
}
var selfquiz_default = {
	setup(ctx) {
		const state = {
			written: {},
			perPlayer: Number(ctx.options.perPlayer) || 3,
			scores: zeroScores(ctx.players),
			ideas: IDEAS,
			questions: [],
			i: -1
		};
		setPhase(state, ctx, "write", WRITE_SECS$1);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "write") Object.keys(state.written).length ? startQuiz(state, ctx) : setPhase(state, ctx, "write", WRITE_SECS$1);
			else if (state.phase === "answer") reveal(state, ctx);
			else if (state.phase === "reveal") nextQ(state, ctx);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "submit": {
				assert(state.phase === "write", "Writing is over");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot play");
				const qs = (a.questions || []).slice(0, state.perPlayer).map((q) => ({
					q: clampText(q.q, 160),
					choices: (q.choices || []).map((c) => clampText(c, 80)).filter(Boolean).slice(0, 4)
				}));
				assert(qs.length === state.perPlayer, `Write ${state.perPlayer} questions`);
				assert(qs.every((q) => q.q && q.choices.length >= 2), "Each question needs the right answer + at least one wrong one");
				state.written[a.playerId] = qs;
				if (everyone(ctx, state.written)) startQuiz(state, ctx);
				break;
			}
			case "answer": {
				assert(state.phase === "answer", "Too late");
				assert(a.playerId !== state.shown.by, "It's your question!");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot play");
				assert(state.answers[a.playerId] === void 0, "Already answered");
				const c = Number(a.choice);
				assert(c >= 0 && c < state.shown.choices.length, "Pick one");
				state.answers[a.playerId] = {
					choice: c,
					at: ctx.now()
				};
				if (everyone(ctx, state.answers, [state.shown.by])) reveal(state, ctx);
				break;
			}
			case "skip":
				assert(a.playerId === ctx.hostId, "Host only");
				if (state.phase === "write") {
					assert(Object.keys(state.written).length, "Nobody has written questions yet");
					startQuiz(state, ctx);
				} else if (state.phase === "answer") reveal(state, ctx);
				else nextQ(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		var _state$answers;
		const rev = state.phase === "reveal";
		return {
			phase: state.phase,
			deadline: state.deadline,
			secs: state.secs,
			perPlayer: state.perPlayer,
			ideas: state.ideas,
			submitted: Object.keys(state.written),
			iWrote: !!(me && state.written[me]),
			index: state.i,
			total: state.questions.length,
			shown: state.shown ? {
				q: state.shown.q,
				choices: state.shown.choices,
				by: state.shown.by,
				answer: rev ? state.shown.answer : void 0
			} : null,
			answered: Object.keys(state.answers || {}),
			myAnswer: me ? (_state$answers = state.answers) === null || _state$answers === void 0 || (_state$answers = _state$answers[me]) === null || _state$answers === void 0 ? void 0 : _state$answers.choice : void 0,
			answers: rev ? Object.fromEntries(Object.entries(state.answers).map(([k, v]) => [k, v.choice])) : null,
			gained: rev ? state.gained : null,
			scores: state.scores
		};
	}
};
// src/lib/games/engines/paranoia.js
function deal$1(state, ctx) {
	if (!state.pile.length) state.pile = fresh(ctx, "paranoia", byHeat(PARANOIA, ctx.options.heat || "medium")).reverse();
	state.question = state.pile.pop();
	markShown(ctx, "paranoia", state.question);
	state.named = null;
	state.coin = null;
	state.revealed = false;
	state.phase = "ask";
}
var paranoia_default = {
	setup(ctx) {
		const state = {
			pile: [],
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			sips: {},
			count: 0,
			history: []
		};
		deal$1(state, ctx);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
	},
	action(state, a, ctx) {
		const asker = state.order[state.turn];
		switch (a.type) {
			case "name":
				assert(state.phase === "ask", "Already answered");
				assert(a.playerId === asker, `${nameOf(ctx, asker)} is answering`);
				assert(isPlayer(ctx, a.target) && a.target !== asker, "Name someone else");
				state.named = a.target;
				state.phase = "named";
				state.count++;
				break;
			case "swap":
				assert(a.playerId === asker && state.phase === "ask", "Only the asker can swap");
				deal$1(state, ctx);
				break;
			case "flip":
				assert(state.phase === "named", "Not yet");
				assert([
					asker,
					state.named,
					ctx.hostId
				].includes(a.playerId), "Only the asker or the named player flips");
				state.coin = ctx.rand() < .5 ? "heads" : "tails";
				state.revealed = state.coin === "heads";
				state.phase = "flipped";
				break;
			case "buy":
				assert(state.phase === "flipped" && !state.revealed, "Nothing to reveal");
				assert(a.playerId === state.named, "Only the named player can do that");
				state.sips[a.playerId] = (state.sips[a.playerId] || 0) + 1;
				state.revealed = true;
				state.bought = true;
				break;
			case "next":
				assert(state.phase === "flipped", "Flip the coin first");
				assert([
					asker,
					state.named,
					ctx.hostId
				].includes(a.playerId), "Not your call");
				state.history.unshift({
					asker,
					named: state.named,
					q: state.revealed ? state.question.text : null
				});
				state.history = state.history.slice(0, 10);
				state.turn = nextTurn(state.order, state.turn, ctx);
				state.bought = false;
				deal$1(state, ctx);
				break;
			case "sip":
				if (isPlayer(ctx, a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.history.filter((h) => h.named === p.id).length
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		const asker = state.order[state.turn];
		return {
			phase: state.phase,
			asker,
			named: state.named,
			question: me === asker || state.revealed ? state.question.text : null,
			heat: state.question.heat,
			coin: state.coin,
			revealed: state.revealed,
			bought: !!state.bought,
			sips: state.sips,
			history: state.history,
			count: state.count
		};
	}
};
// src/lib/games/engines/spy.js
function end(state, ctx, winner, why) {
	state.winner = winner;
	state.why = why;
	state.phase = "over";
	const scores = ctx.players.map((p) => {
		const isSpy = state.spies.includes(p.id);
		let s = 0;
		if (winner === "spy" && isSpy) s = 4;
		if (winner === "agents" && !isSpy) s = 2 + (state.accuser === p.id ? 1 : 0);
		return {
			playerId: p.id,
			score: s
		};
	});
	ctx.finish(scores);
}
var spy_default = {
	setup(ctx) {
		const ids = ctx.players.map((p) => p.id);
		const nSpies = ids.length >= 8 ? 2 : 1;
		const loc = ctx.pick(SPY_LOCATIONS);
		const spies = ctx.shuffle(ids).slice(0, nSpies);
		const roles = {};
		const pool = ctx.shuffle(loc.roles);
		ids.filter((id) => !spies.includes(id)).forEach((id, i) => roles[id] = pool[i % pool.length]);
		const state = {
			location: loc.name,
			spies,
			roles,
			first: ctx.pick(ids),
			vote: null,
			accuser: null,
			finalVotes: {},
			winner: null,
			places: SPY_LOCATIONS.map((l) => l.name).sort()
		};
		setPhase(state, ctx, "play", (Number(ctx.options.minutes) || 7) * 60);
		return state;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "play") {
				state.vote = null;
				setPhase(state, ctx, "final", 60);
			} else if (state.phase === "final") resolveFinal(state, ctx);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "accuse":
				assert(state.phase === "play", "Not now");
				assert(!state.vote, "A vote is already happening");
				assert(isPlayer(ctx, a.target) && a.target !== a.playerId, "Accuse someone else");
				state.vote = {
					by: a.playerId,
					target: a.target,
					yes: { [a.playerId]: true },
					no: {}
				};
				checkVote(state, ctx);
				break;
			case "voteAccuse":
				assert(state.vote, "No vote open");
				assert(a.playerId !== state.vote.target, "You can't vote on yourself");
				if (a.yes) {
					state.vote.yes[a.playerId] = true;
					delete state.vote.no[a.playerId];
				} else {
					state.vote.no[a.playerId] = true;
					delete state.vote.yes[a.playerId];
				}
				checkVote(state, ctx);
				break;
			case "guessLocation":
				assert(state.phase === "play" || state.phase === "final", "Too late");
				assert(state.spies.includes(a.playerId), "Only the spy can guess");
				if (a.place === state.location) end(state, ctx, "spy", `${nameOf(ctx, a.playerId)} guessed the location!`);
				else end(state, ctx, "agents", `${nameOf(ctx, a.playerId)} guessed "${String(a.place).slice(0, 40)}" — wrong!`);
				break;
			case "finalVote":
				assert(state.phase === "final", "Not now");
				assert(isPlayer(ctx, a.target), "Pick a player");
				state.finalVotes[a.playerId] = a.target;
				if (ctx.players.every((p) => state.finalVotes[p.id])) resolveFinal(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				end(state, ctx, "spy", "The host ended the round.");
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me, ctx) {
		const isSpy = me && state.spies.includes(me);
		const over = state.phase === "over";
		return {
			phase: state.phase,
			deadline: state.deadline,
			secs: state.secs,
			first: state.first,
			isSpy: !!isSpy,
			location: over || me && !isSpy ? state.location : null,
			role: me && !isSpy ? state.roles[me] : null,
			nSpies: state.spies.length,
			spies: over ? state.spies : null,
			roles: over ? state.roles : null,
			places: state.places,
			vote: state.vote ? {
				by: state.vote.by,
				target: state.vote.target,
				yes: Object.keys(state.vote.yes),
				no: Object.keys(state.vote.no)
			} : null,
			finalVoted: Object.keys(state.finalVotes),
			myFinal: me ? state.finalVotes[me] : null,
			winner: state.winner,
			why: state.why
		};
	}
};
function checkVote(state, ctx) {
	const v = state.vote;
	const voters = ctx.players.filter((p) => p.id !== v.target);
	if (Object.keys(v.no).length) {
		if (Object.keys(v.yes).length + Object.keys(v.no).length >= voters.length || Object.keys(v.no).length) {
			state.lastVote = {
				...v,
				failed: true
			};
			state.vote = null;
		}
		return;
	}
	if (voters.every((p) => v.yes[p.id])) {
		state.accuser = v.by;
		state.vote = null;
		if (state.spies.includes(v.target)) end(state, ctx, "agents", `${nameOf(ctx, v.target)} was the spy!`);
		else end(state, ctx, "spy", `${nameOf(ctx, v.target)} was innocent. The spy escapes!`);
	}
}
function resolveFinal(state, ctx) {
	const counts = {};
	for (const t of Object.values(state.finalVotes)) counts[t] = (counts[t] || 0) + 1;
	const max = Math.max(0, ...Object.values(counts));
	const top = Object.keys(counts).filter((k) => counts[k] === max);
	if (top.length === 1 && state.spies.includes(top[0])) end(state, ctx, "agents", `Time's up — the group caught ${nameOf(ctx, top[0])}!`);
	else end(state, ctx, "spy", top.length === 1 ? `Time's up — ${nameOf(ctx, top[0])} was innocent!` : "Time's up — no agreement. The spy escapes!");
}
// src/lib/games/engines/werewolf.js
var NIGHT_SECS = 45;
var VOTE_SECS$2 = 60;
var THEMES = {
	village: {
		wolf: "Werewolf",
		wolves: "Werewolves",
		seer: "Seer",
		healer: "Healer",
		villager: "Villager",
		villagers: "Villagers",
		killed: "was found torn apart at dawn 🐺",
		saved: "The Healer saved someone tonight! 🩹",
		nobody: "Nobody died last night.",
		night: "🌙 Night falls on the village. Everyone close your eyes…",
		icon: {
			wolf: "🐺",
			seer: "🔮",
			healer: "🩹",
			villager: "🧑‍🌾"
		}
	},
	mafia: {
		wolf: "Mafia",
		wolves: "The Mafia",
		seer: "Detective",
		healer: "Doctor",
		villager: "Civilian",
		villagers: "Civilians",
		killed: "was found sleeping with the fishes 🐟",
		saved: "The Doctor saved someone tonight! 💉",
		nobody: "A quiet night. Nobody was hit.",
		night: "🌃 The city sleeps. The Mafia goes to work…",
		icon: {
			wolf: "🕴️",
			seer: "🕵️",
			healer: "🧑‍⚕️",
			villager: "🧑"
		}
	}
};
function alive(state) {
	return Object.keys(state.roles).filter((id) => state.alive[id]);
}
function winCheck$1(state, ctx) {
	const a = alive(state);
	const wolves = a.filter((id) => state.roles[id] === "wolf").length;
	const others = a.length - wolves;
	if (!wolves) return "village";
	if (wolves >= others) return "wolves";
	return null;
}
function finish$2(state, ctx, winner) {
	state.winner = winner;
	state.phase = "over";
	ctx.finish(Object.keys(state.roles).map((id) => {
		const wolf = state.roles[id] === "wolf";
		return {
			playerId: id,
			score: (winner === "wolves" === wolf ? 3 : 0) + (state.alive[id] ? 1 : 0)
		};
	}));
}
function startNight(state, ctx) {
	state.night++;
	state.nightActs = {
		kill: {},
		see: null,
		heal: null
	};
	state.seen = state.seen || {};
	state.log.unshift(THEMES[state.theme].night);
	setPhase(state, ctx, "night", NIGHT_SECS);
}
function nightDone(state) {
	const a = alive(state);
	const wolves = a.filter((id) => state.roles[id] === "wolf");
	const seer = a.find((id) => state.roles[id] === "seer");
	const healer = a.find((id) => state.roles[id] === "healer");
	return wolves.every((w) => state.nightActs.kill[w]) && (!seer || state.nightActs.see) && (!healer || state.nightActs.heal);
}
function resolveNight(state, ctx) {
	const T = THEMES[state.theme];
	const counts = {};
	for (const t of Object.values(state.nightActs.kill)) counts[t] = (counts[t] || 0) + 1;
	const max = Math.max(0, ...Object.values(counts));
	const top = Object.keys(counts).filter((k) => counts[k] === max);
	const victim = top.length ? top[ctx.randInt(top.length)] : null;
	let msg;
	if (victim && state.nightActs.heal === victim) msg = T.saved;
	else if (victim) {
		state.alive[victim] = false;
		msg = `${nameOf(ctx, victim)} ${T.killed}`;
		state.deaths.push({
			id: victim,
			night: state.night,
			how: "night"
		});
	} else msg = T.nobody;
	if (state.nightActs.see) {
		const seer = Object.keys(state.roles).find((id) => state.roles[id] === "seer");
		state.seen[state.nightActs.see] = state.roles[state.nightActs.see] === "wolf";
		state.seerId = seer;
	}
	state.dawn = {
		victim: victim && state.nightActs.heal !== victim ? victim : null,
		msg
	};
	state.log.unshift("☀️ " + msg);
	const w = winCheck$1(state, ctx);
	if (w) return finish$2(state, ctx, w);
	state.votes = {};
	setPhase(state, ctx, "day", Number(ctx.options.discussion) || 120);
}
function resolveVote$2(state, ctx) {
	const counts = {};
	for (const t of Object.values(state.votes)) counts[t] = (counts[t] || 0) + 1;
	const max = Math.max(0, ...Object.values(counts));
	const top = Object.keys(counts).filter((k) => counts[k] === max);
	let out = null;
	if (top.length === 1 && top[0] !== "skip") {
		out = top[0];
		state.alive[out] = false;
		state.deaths.push({
			id: out,
			day: state.night,
			how: "vote"
		});
		state.log.unshift(`⚖️ The town voted out ${nameOf(ctx, out)}. They were a ${THEMES[state.theme][state.roles[out]]}.`);
	} else state.log.unshift("⚖️ No majority — nobody was voted out.");
	state.verdict = {
		out,
		role: out ? state.roles[out] : null,
		counts
	};
	const w = winCheck$1(state, ctx);
	if (w) return finish$2(state, ctx, w);
	setPhase(state, ctx, "verdict", 8);
}
var werewolf_default = {
	setup(ctx) {
		const ids = ctx.shuffle(ctx.players.map((p) => p.id));
		const n = ids.length;
		const nWolves = n >= 12 ? 3 : n >= 7 ? 2 : 1;
		const roles = {};
		ids.forEach((id, i) => roles[id] = i < nWolves ? "wolf" : i === nWolves ? "seer" : i === nWolves + 1 && n >= 6 ? "healer" : "villager");
		const state = {
			theme: ctx.config.theme || "village",
			roles,
			alive: Object.fromEntries(ids.map((id) => [id, true])),
			night: 0,
			log: [],
			deaths: [],
			votes: {},
			seen: {},
			winner: null,
			ready: {}
		};
		setPhase(state, ctx, "roles", 25);
		return state;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "roles") startNight(state, ctx);
			else if (state.phase === "night") resolveNight(state, ctx);
			else if (state.phase === "day") {
				state.votes = {};
				setPhase(state, ctx, "vote", VOTE_SECS$2);
			} else if (state.phase === "vote") resolveVote$2(state, ctx);
			else if (state.phase === "verdict") startNight(state, ctx);
			return;
		}
		const me = a.playerId;
		const myRole = state.roles[me];
		const amAlive = !!state.alive[me];
		switch (a.type) {
			case "timeout": return;
			case "ready":
				assert(state.phase === "roles", "Not now");
				state.ready[me] = true;
				if (Object.keys(state.roles).every((id) => state.ready[id] || !isPlayer(ctx, id))) startNight(state, ctx);
				break;
			case "night": {
				assert(state.phase === "night", "It's not night");
				assert(amAlive, "The dead rest in peace");
				const t = a.target;
				assert(state.alive[t], "Pick someone alive");
				if (myRole === "wolf") {
					assert(state.roles[t] !== "wolf", "Don't eat your own pack!");
					state.nightActs.kill[me] = t;
				} else if (myRole === "seer") {
					assert(t !== me, "You know yourself");
					assert(!state.nightActs.see, "One vision per night");
					state.nightActs.see = t;
					state.seen[t] = state.roles[t] === "wolf";
				} else if (myRole === "healer") {
					assert(state.lastHeal !== t || alive(state).length <= 3, "You can't protect the same person two nights in a row");
					state.nightActs.heal = t;
					state.lastHeal = t;
				} else throw new Error("You have no night action — just sleep 😴");
				if (nightDone(state)) resolveNight(state, ctx);
				break;
			}
			case "callVote":
				assert(state.phase === "day", "Not now");
				assert(me === ctx.hostId || amAlive, "Only the living may call a vote");
				state.votes = {};
				setPhase(state, ctx, "vote", VOTE_SECS$2);
				break;
			case "vote":
				assert(state.phase === "vote", "No vote right now");
				assert(amAlive, "Ghosts cannot vote 👻");
				assert(a.target === "skip" || state.alive[a.target], "Pick someone alive");
				state.votes[me] = a.target;
				if (alive(state).every((id) => state.votes[id] || !isPlayer(ctx, id))) resolveVote$2(state, ctx);
				break;
			case "next":
				assert(me === ctx.hostId, "Host only");
				if (state.phase === "roles" || state.phase === "verdict") startNight(state, ctx);
				else if (state.phase === "night") resolveNight(state, ctx);
				else if (state.phase === "day") setPhase(state, ctx, "vote", VOTE_SECS$2);
				else if (state.phase === "vote") resolveVote$2(state, ctx);
				break;
			case "end":
				assert(me === ctx.hostId, "Host only");
				finish$2(state, ctx, winCheck$1(state, ctx) || "village");
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		const T = THEMES[state.theme];
		const over = state.phase === "over";
		const dead = me && state.roles[me] && !state.alive[me];
		const myRole = me ? state.roles[me] : null;
		const allKnown = over || dead || !me;
		const wolfTeam = myRole === "wolf" ? Object.keys(state.roles).filter((id) => state.roles[id] === "wolf") : null;
		const revealed = Object.fromEntries(state.deaths.map((d) => [d.id, state.roles[d.id]]));
		return {
			theme: state.theme,
			names: {
				wolf: T.wolf,
				wolves: T.wolves,
				seer: T.seer,
				healer: T.healer,
				villager: T.villager,
				villagers: T.villagers
			},
			icons: T.icon,
			phase: state.phase,
			night: state.night,
			deadline: state.deadline,
			secs: state.secs,
			myRole,
			alive: state.alive,
			wolfTeam,
			wolfVotes: myRole === "wolf" && state.phase === "night" ? state.nightActs.kill : null,
			seen: myRole === "seer" ? state.seen : null,
			myAct: state.phase === "night" && me ? myRole === "wolf" ? state.nightActs.kill[me] : myRole === "seer" ? state.nightActs.see : myRole === "healer" ? state.nightActs.heal : null : null,
			roles: allKnown && !(!me && !over) ? state.roles : revealed,
			tvMode: !me,
			dawn: state.dawn,
			votes: state.phase === "vote" ? Object.keys(state.votes) : null,
			myVote: me ? state.votes[me] : null,
			verdict: state.verdict,
			log: state.log.slice(0, 12),
			ready: Object.keys(state.ready),
			winner: state.winner,
			nightActs: dead && state.phase === "night" ? state.nightActs : null
		};
	}
};
// src/lib/games/engines/undercover.js
var CLUE_SECS = 40;
var VOTE_SECS$1 = 45;
var aliveIds = (s) => s.order.filter((id) => s.alive[id]);
function startRound$1(state, ctx) {
	state.round++;
	state.clues[state.round] = {};
	state.votes = {};
	state.turnIdx = 0;
	let order = aliveIds(state);
	if (state.round === 1) order = order.filter((id) => state.roles[id] !== "white").concat(order.filter((id) => state.roles[id] === "white"));
	state.speakOrder = order;
	setPhase(state, ctx, "clue", CLUE_SECS);
}
function nextSpeaker$1(state, ctx) {
	state.turnIdx++;
	while (state.turnIdx < state.speakOrder.length && !state.alive[state.speakOrder[state.turnIdx]]) state.turnIdx++;
	if (state.turnIdx >= state.speakOrder.length) setPhase(state, ctx, "vote", VOTE_SECS$1);
	else setPhase(state, ctx, "clue", CLUE_SECS);
}
function winCheck(state) {
	const a = aliveIds(state);
	const bad = a.filter((id) => state.roles[id] !== "civilian").length;
	const civ = a.length - bad;
	if (!bad) return "civilians";
	if (civ <= 1 || bad >= civ) return "undercover";
	return null;
}
function finish$1(state, ctx, winner, why) {
	state.winner = winner;
	state.why = why;
	state.phase = "over";
	ctx.finish(state.order.map((id) => {
		const civ = state.roles[id] === "civilian";
		let s = 0;
		if (winner === "civilians" && civ) s = 2;
		if (winner === "undercover" && state.roles[id] === "undercover") s = 10;
		if (winner === "white" && state.roles[id] === "white") s = 6;
		if (winner === "undercover" && state.roles[id] === "white") s = 6;
		return {
			playerId: id,
			score: s + (state.alive[id] ? 1 : 0)
		};
	}));
}
function resolveVote$1(state, ctx) {
	const counts = {};
	for (const t of Object.values(state.votes)) counts[t] = (counts[t] || 0) + 1;
	const max = Math.max(0, ...Object.values(counts));
	const top = Object.keys(counts).filter((k) => counts[k] === max);
	if (top.length !== 1) {
		state.lastOut = { tie: true };
		return startRound$1(state, ctx);
	}
	const out = top[0];
	state.alive[out] = false;
	state.lastOut = {
		id: out,
		role: state.roles[out]
	};
	if (state.roles[out] === "white") return setPhase(state, ctx, "whiteGuess", 45);
	const w = winCheck(state);
	if (w) return finish$1(state, ctx, w, w === "civilians" ? "All impostors found!" : "The impostors survived!");
	startRound$1(state, ctx);
}
var undercover_default = {
	setup(ctx) {
		const ids = ctx.shuffle(ctx.players.map((p) => p.id));
		const n = ids.length;
		let [civWord, ucWord] = ctx.pick(UNDERCOVER_PAIRS);
		if (ctx.rand() < .5) [civWord, ucWord] = [ucWord, civWord];
		const nUnder = n >= 8 ? 2 : 1;
		const nWhite = n >= 5 ? 1 : 0;
		const roles = {};
		ids.forEach((id, i) => roles[id] = i < nUnder ? "undercover" : i < nUnder + nWhite ? "white" : "civilian");
		const state = {
			order: ctx.shuffle(ids),
			roles,
			civWord,
			ucWord,
			alive: Object.fromEntries(ids.map((id) => [id, true])),
			round: 0,
			clues: {},
			votes: {},
			lastOut: null,
			winner: null
		};
		startRound$1(state, ctx);
		return state;
	},
	action(state, a, ctx) {
		var _state$speakOrder;
		const speaker = (_state$speakOrder = state.speakOrder) === null || _state$speakOrder === void 0 ? void 0 : _state$speakOrder[state.turnIdx];
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "clue") {
				state.clues[state.round][speaker] = "…(silence)";
				nextSpeaker$1(state, ctx);
			} else if (state.phase === "vote") resolveVote$1(state, ctx);
			else if (state.phase === "whiteGuess") {
				const w = winCheck(state);
				w ? finish$1(state, ctx, w, "Mr. White ran out of time.") : startRound$1(state, ctx);
			}
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "clue": {
				assert(state.phase === "clue", "Not clue time");
				assert(a.playerId === speaker, `It's ${nameOf(ctx, speaker)}'s turn`);
				const text = clampText(a.text, 40);
				assert(text, "Say something");
				const mine = state.roles[a.playerId] === "undercover" ? state.ucWord : state.civWord;
				assert(state.roles[a.playerId] === "white" || !norm(text).includes(norm(mine)), "Don't say your word!");
				state.clues[state.round][a.playerId] = text;
				nextSpeaker$1(state, ctx);
				break;
			}
			case "vote":
				assert(state.phase === "vote", "Not voting");
				assert(state.alive[a.playerId], "Eliminated players cannot vote");
				assert(state.alive[a.target] && a.target !== a.playerId, "Pick another player still in");
				state.votes[a.playerId] = a.target;
				if (aliveIds(state).every((id) => state.votes[id] || !isPlayer(ctx, id))) resolveVote$1(state, ctx);
				break;
			case "whiteGuess": {
				var _state$lastOut;
				assert(state.phase === "whiteGuess" && ((_state$lastOut = state.lastOut) === null || _state$lastOut === void 0 ? void 0 : _state$lastOut.id) === a.playerId, "Not your guess");
				if (norm(a.text) === norm(state.civWord)) return finish$1(state, ctx, "white", `Mr. White guessed "${state.civWord}"!`);
				state.lastOut.guess = clampText(a.text, 40);
				const w = winCheck(state);
				w ? finish$1(state, ctx, w, `Mr. White guessed "${state.lastOut.guess}" — wrong!`) : startRound$1(state, ctx);
				break;
			}
			case "skip":
				assert(a.playerId === ctx.hostId, "Host only");
				if (state.phase === "clue") {
					state.clues[state.round][speaker] = "…(skipped)";
					nextSpeaker$1(state, ctx);
				} else if (state.phase === "vote") resolveVote$1(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				finish$1(state, ctx, winCheck(state) || "undercover", "Host ended the game.");
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		var _state$speakOrder2;
		const over = state.phase === "over";
		const role = me ? state.roles[me] : null;
		const out = Object.fromEntries(state.order.filter((id) => !state.alive[id]).map((id) => [id, state.roles[id]]));
		return {
			phase: state.phase,
			round: state.round,
			deadline: state.deadline,
			secs: state.secs,
			order: state.order,
			speaker: (_state$speakOrder2 = state.speakOrder) === null || _state$speakOrder2 === void 0 ? void 0 : _state$speakOrder2[state.turnIdx],
			myWord: role === "white" ? null : role === "undercover" ? state.ucWord : role === "civilian" ? state.civWord : null,
			isWhite: role === "white",
			alive: state.alive,
			clues: state.clues,
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : null,
			lastOut: state.lastOut,
			outRoles: out,
			roles: over ? state.roles : null,
			words: over ? {
				civilian: state.civWord,
				undercover: state.ucWord
			} : null,
			winner: state.winner,
			why: state.why
		};
	}
};
// src/lib/games/engines/cluegrid.js
var other = (t) => t === "red" ? "blue" : "red";
function teamOf(state, id) {
	return state.teams.red.includes(id) ? "red" : state.teams.blue.includes(id) ? "blue" : null;
}
function deal(state, ctx) {
	const words = ctx.shuffle(CLUE_WORDS).slice(0, 25);
	const first = ctx.rand() < .5 ? "red" : "blue";
	const keys = [
		...Array(first === "red" ? 9 : 8).fill("red"),
		...Array(first === "blue" ? 9 : 8).fill("blue"),
		...Array(7).fill("neutral"),
		"trap"
	];
	const key = ctx.shuffle(keys);
	state.cards = words.map((w, i) => ({
		w,
		k: key[i],
		up: false,
		by: null
	}));
	state.turn = first;
	state.clue = null;
	state.guessesLeft = 0;
	state.phase = "clue";
	state.history = [];
	state.winner = null;
}
function remaining(state, team) {
	return state.cards.filter((c) => c.k === team && !c.up).length;
}
function endTurn$2(state) {
	state.turn = other(state.turn);
	state.clue = null;
	state.guessesLeft = 0;
	state.phase = "clue";
}
function win(state, ctx, team, why) {
	state.winner = team;
	state.why = why;
	state.phase = "over";
	ctx.finish(ctx.players.map((p) => ({
		playerId: p.id,
		score: teamOf(state, p.id) === team ? 1 : 0
	})));
}
var cluegrid_default = {
	setup(ctx) {
		var _state$teams$red$, _state$teams$blue$;
		const ids = ctx.shuffle(ctx.players.map((p) => p.id));
		const state = {
			teams: {
				red: [],
				blue: []
			},
			masters: {
				red: null,
				blue: null
			},
			phase: "teams"
		};
		ids.forEach((id, i) => state.teams[i % 2 ? "blue" : "red"].push(id));
		state.masters.red = (_state$teams$red$ = state.teams.red[0]) !== null && _state$teams$red$ !== void 0 ? _state$teams$red$ : null;
		state.masters.blue = (_state$teams$blue$ = state.teams.blue[0]) !== null && _state$teams$blue$ !== void 0 ? _state$teams$blue$ : null;
		return state;
	},
	join(state, p) {
		const t = state.teams.red.length <= state.teams.blue.length ? "red" : "blue";
		state.teams[t].push(p.id);
	},
	action(state, a, ctx) {
		const me = a.playerId;
		const myTeam = teamOf(state, me);
		switch (a.type) {
			case "join": {
				assert(state.phase === "teams", "Teams are locked");
				const t = a.team === "blue" ? "blue" : "red";
				for (const k of ["red", "blue"]) {
					state.teams[k] = state.teams[k].filter((x) => x !== me);
					if (state.masters[k] === me) state.masters[k] = null;
				}
				state.teams[t].push(me);
				break;
			}
			case "master":
				assert(state.phase === "teams", "Teams are locked");
				assert(myTeam, "Join a team first");
				state.masters[myTeam] = me;
				break;
			case "shuffle": {
				assert(me === ctx.hostId && state.phase === "teams", "Host only");
				const ids = ctx.shuffle(ctx.players.map((p) => p.id));
				state.teams = {
					red: [],
					blue: []
				};
				ids.forEach((id, i) => state.teams[i % 2 ? "blue" : "red"].push(id));
				state.masters = {
					red: state.teams.red[0],
					blue: state.teams.blue[0]
				};
				break;
			}
			case "start":
				assert(me === ctx.hostId, "Host only");
				assert(state.teams.red.length >= 2 && state.teams.blue.length >= 2, "Each team needs at least 2 players");
				assert(state.masters.red && state.masters.blue, "Each team needs a clue-giver");
				deal(state, ctx);
				break;
			case "clue": {
				assert(state.phase === "clue", "Not clue time");
				assert(me === state.masters[state.turn], "Only this team's clue-giver can give a clue");
				const word = clampText(a.word, 30).split(/\s+/)[0];
				assert(word, "Give a one-word clue");
				assert(!state.cards.some((c) => !c.up && norm(c.w) === norm(word)), "You can't use a word on the board");
				const n = Math.max(0, Math.min(9, Math.round(Number(a.n) || 0)));
				state.clue = {
					word,
					n,
					team: state.turn
				};
				state.guessesLeft = n === 0 ? 25 : n + 1;
				state.history.unshift({
					...state.clue,
					found: 0
				});
				state.phase = "guess";
				break;
			}
			case "guess": {
				assert(state.phase === "guess", "Wait for the clue");
				assert(myTeam === state.turn && me !== state.masters[state.turn], "Only guessers of the active team can tap");
				const c = state.cards[Number(a.index)];
				assert(c && !c.up, "Pick a hidden word");
				c.up = true;
				c.by = me;
				if (c.k === "trap") return win(state, ctx, other(state.turn), `${state.turn === "red" ? "Red" : "Blue"} hit the trap word!`);
				if (remaining(state, "red") === 0) return win(state, ctx, "red", "Red found all their words!");
				if (remaining(state, "blue") === 0) return win(state, ctx, "blue", "Blue found all their words!");
				if (c.k === state.turn) {
					state.history[0].found++;
					state.guessesLeft--;
					if (state.guessesLeft <= 0) endTurn$2(state);
				} else endTurn$2(state);
				break;
			}
			case "pass":
				assert(state.phase === "guess", "Not now");
				assert(myTeam === state.turn || me === ctx.hostId, "Not your turn");
				endTurn$2(state);
				break;
			case "end":
				assert(me === ctx.hostId, "Host only");
				win(state, ctx, remaining(state, "red") <= remaining(state, "blue") ? "red" : "blue", "Host ended the game.");
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		var _state$cards;
		const isMaster = me && (state.masters.red === me || state.masters.blue === me);
		const over = state.phase === "over";
		return {
			phase: state.phase,
			teams: state.teams,
			masters: state.masters,
			myTeam: me ? teamOf(state, me) : null,
			isMaster: !!isMaster,
			cards: (_state$cards = state.cards) === null || _state$cards === void 0 ? void 0 : _state$cards.map((c) => ({
				w: c.w,
				up: c.up,
				by: c.by,
				k: c.up || isMaster || over ? c.k : null
			})),
			turn: state.turn,
			clue: state.clue,
			guessesLeft: state.guessesLeft,
			left: state.cards ? {
				red: remaining(state, "red"),
				blue: remaining(state, "blue")
			} : null,
			history: state.history,
			winner: state.winner,
			why: state.why
		};
	}
};
// src/lib/games/engines/describe.js
var BREAK_SECS = 8;
function draw(state, ctx) {
	if (!state.pile.length) state.pile = fresh(ctx, "describe", state.source).reverse();
	state.card = state.pile.pop();
	markShown(ctx, "describe", state.card);
	state.buzzes = {};
}
function startTurn$1(state, ctx) {
	state.turnLog = [];
	draw(state, ctx);
	setPhase(state, ctx, "turn", Number(ctx.options.timer) || 60);
}
function endTurn$1(state, ctx) {
	state.done++;
	const total = state.rounds * state.order.length;
	if (state.done >= total) {
		state.phase = "done";
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: state.scores[p.id] || 0
		})));
		return;
	}
	state.turn = nextTurn(state.order, state.turn, ctx);
	setPhase(state, ctx, "break", BREAK_SECS);
}
function got(state, ctx, guesser) {
	var _state$card$word;
	const describer = state.order[state.turn];
	state.scores[describer] = (state.scores[describer] || 0) + 1;
	if (guesser) state.scores[guesser] = (state.scores[guesser] || 0) + 1;
	state.turnLog.push({
		word: (_state$card$word = state.card.word) !== null && _state$card$word !== void 0 ? _state$card$word : state.card,
		ok: true,
		by: guesser
	});
	draw(state, ctx);
}
var describe_default = {
	setup(ctx) {
		const act = !!ctx.config.act;
		const state = {
			act,
			source: act ? CHARADES.map((w) => ({ word: w })) : FORBIDDEN,
			pile: [],
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			done: 0,
			rounds: Number(ctx.options.rounds) || 3,
			scores: zeroScores(ctx.players),
			guesses: []
		};
		setPhase(state, ctx, "break", 5);
		state.card = null;
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const describer = state.order[state.turn];
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "break") startTurn$1(state, ctx);
			else if (state.phase === "turn") endTurn$1(state, ctx);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "begin":
				assert(state.phase === "break", "Already going");
				assert(a.playerId === describer || a.playerId === ctx.hostId, "Only the describer can start");
				startTurn$1(state, ctx);
				break;
			case "guess": {
				assert(state.phase === "turn", "Not guessing now");
				assert(a.playerId !== describer, "You are describing!");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot guess");
				const text = clampText(a.text, 40);
				const ok = fuzzyMatch(text, state.card.word);
				state.guesses.unshift({
					by: a.playerId,
					text,
					ok
				});
				state.guesses = state.guesses.slice(0, 12);
				if (ok) got(state, ctx, a.playerId);
				break;
			}
			case "got":
				assert(state.phase === "turn" && a.playerId === describer, "Describer only");
				got(state, ctx, isPlayer(ctx, a.guesser) && a.guesser !== describer ? a.guesser : null);
				break;
			case "pass":
				assert(state.phase === "turn" && a.playerId === describer, "Describer only");
				state.turnLog.push({
					word: state.card.word,
					ok: false
				});
				draw(state, ctx);
				break;
			case "buzz": {
				assert(state.phase === "turn" && !state.act, "Nothing to buzz");
				assert(a.playerId !== describer, "Can't buzz yourself");
				state.buzzes[a.playerId] = true;
				const need = Math.min(2, ctx.players.length - 1);
				if (Object.keys(state.buzzes).length >= need || a.playerId === ctx.hostId) {
					state.scores[describer] = (state.scores[describer] || 0) - 1;
					state.turnLog.push({
						word: state.card.word,
						ok: false,
						buzzed: true
					});
					draw(state, ctx);
				}
				break;
			}
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		const describer = state.order[state.turn];
		const isD = me === describer;
		return {
			act: state.act,
			phase: state.phase,
			describer,
			deadline: state.deadline,
			secs: state.secs,
			card: isD && state.phase === "turn" ? state.card : null,
			guesses: state.guesses,
			turnLog: state.turnLog || [],
			buzzes: Object.keys(state.buzzes || {}),
			turnNo: state.done + 1,
			totalTurns: state.rounds * state.order.length,
			scores: state.scores
		};
	}
};
// src/lib/games/engines/_strokes.js
function cleanStroke(s) {
	if (!s || !Array.isArray(s.p) || s.p.length < 2) throw new Error("Bad stroke");
	const c = /^#[0-9a-fA-F]{6}$/.test(s.c) ? s.c : "#111111";
	const w = Math.max(1, Math.min(40, Number(s.w) || 8));
	const p = s.p.slice(0, 1200).map((n) => Math.max(0, Math.min(1e3, Math.round(Number(n) || 0))));
	if (p.length % 2) p.pop();
	return {
		c,
		w,
		p
	};
}
// src/lib/games/engines/draw.js
var PICK_SECS = 15;
var REVEAL_SECS$1 = 6;
var difficultyWords = {
	easy: "kite|banana|sunflower|teapot|bicycle|snowman|ladder|volcano|sailboat|turtle|pencil|umbrella|pizza|cactus|guitar|crown|snail|rocket|suitcase|rainbow|butterfly|toothbrush|socks|drum".split("|"),
	medium: "flying a kite|roller coaster|ice skating|traffic jam|campfire|bowling alley|fishing trip|tree house|lighthouse|building a sandcastle|hot air balloon|playing leapfrog|pirate ship|dog walker|baking cookies|waterfall|changing a tire|pillow fight|train station|hanging laundry|ferris wheel|ski lift|bird feeder|movie theater".split("|"),
	hard: "a penguin on vacation|a dragon blowing bubbles|a moonlit picnic|an octopus juggling|a robot walking a dog|an underwater library|a ghost taking a selfie|a raccoon stealing pizza|a melting ice castle|a giraffe in an elevator|a castle on wheels|a squirrel conducting an orchestra|a detective chasing footprints|a flamingo riding a scooter|a bear delivering mail|a hammock on the moon|a snail winning a race|a cloud watering flowers|a cat teaching yoga|a pirate at the dentist|a whale blowing out candles|a wizard doing laundry|a snowman at the beach|a frog catching a train".split("|")
};
function startTurn(state, ctx) {
	const pack = ctx.config.difficultyPacks ? difficultyWords[ctx.options.difficulty] || difficultyWords.easy : DRAW_WORDS[ctx.config.pack] || DRAW_WORDS.general;
	let available = pack.filter((word) => !state.used.includes(word));
	if (!available.length) {
		state.used = [];
		available = pack;
	}
	state.choices = ctx.shuffle(available).slice(0, 3);
	if (state.choices.length < 3) {
		const extras = ctx.shuffle(pack.filter((word) => !available.includes(word)));
		state.choices.push(...extras.slice(0, 3 - state.choices.length));
	}
	state.word = null;
	state.strokes = [];
	state.correct = [];
	state.guesses = [];
	setPhase(state, ctx, "pick", PICK_SECS);
}
function beginDrawing(state, ctx, word) {
	state.word = word;
	state.used.push(word);
	state.startedAt = ctx.now();
	setPhase(state, ctx, "draw", Number(ctx.options.timer) || 80);
}
function endTurn(state, ctx) {
	const drawer = state.order[state.turn];
	if (state.correct.length) state.scores[drawer] = (state.scores[drawer] || 0) + 50 + 25 * state.correct.length;
	state.lastWord = state.word;
	setPhase(state, ctx, "reveal", REVEAL_SECS$1);
}
function next(state, ctx) {
	state.done++;
	if (state.done >= state.rounds * state.order.length) {
		state.phase = "done";
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: state.scores[p.id] || 0
		})));
		return;
	}
	state.turn = nextTurn(state.order, state.turn, ctx);
	startTurn(state, ctx);
}
var draw_default = {
	setup(ctx) {
		const state = {
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			done: 0,
			rounds: Number(ctx.options.rounds) || 2,
			used: [],
			scores: zeroScores(ctx.players),
			strokes: []
		};
		startTurn(state, ctx);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const drawer = state.order[state.turn];
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "pick") beginDrawing(state, ctx, state.choices[0]);
			else if (state.phase === "draw") endTurn(state, ctx);
			else if (state.phase === "reveal") next(state, ctx);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "pick":
				assert(state.phase === "pick" && a.playerId === drawer, "Not your pick");
				assert(state.choices.includes(a.word), "Pick one of the words");
				beginDrawing(state, ctx, a.word);
				break;
			case "stroke":
				assert(state.phase === "draw" && a.playerId === drawer, "Only the artist draws");
				assert(state.strokes.length < 400, "Canvas is full — clear it");
				state.strokes.push(cleanStroke(a.stroke));
				break;
			case "undo":
				assert(a.playerId === drawer, "Only the artist");
				state.strokes.pop();
				break;
			case "clear":
				assert(a.playerId === drawer, "Only the artist");
				state.strokes = [];
				break;
			case "guess": {
				assert(state.phase === "draw", "Not guessing now");
				assert(a.playerId !== drawer, "You're drawing!");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot guess");
				assert(!state.correct.includes(a.playerId), "You already got it!");
				const text = clampText(a.text, 40);
				assert(text, "Type a guess");
				if (fuzzyMatch(text, state.word)) {
					const frac = Math.max(0, 1 - (ctx.now() - state.startedAt) / (state.secs * 1e3));
					const pts = 100 + Math.round(200 * frac) + (state.correct.length === 0 ? 50 : 0);
					state.scores[a.playerId] = (state.scores[a.playerId] || 0) + pts;
					state.correct.push(a.playerId);
					state.guesses.unshift({
						by: a.playerId,
						ok: true
					});
					if (ctx.players.filter((p) => p.id !== drawer).every((p) => state.correct.includes(p.id))) endTurn(state, ctx);
				} else {
					const close = fuzzyMatch(text.slice(0, -1), state.word) || text.length > 3 && state.word.toLowerCase().includes(text.toLowerCase());
					state.guesses.unshift({
						by: a.playerId,
						text,
						close
					});
				}
				state.guesses = state.guesses.slice(0, 20);
				break;
			}
			case "skip":
				assert(a.playerId === ctx.hostId || a.playerId === drawer, "Host or artist only");
				if (state.phase === "pick") beginDrawing(state, ctx, state.choices[0]);
				else if (state.phase === "draw") endTurn(state, ctx);
				else next(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		var _state$word;
		const drawer = state.order[state.turn];
		const knows = me === drawer || state.correct.includes(me) || state.phase === "reveal";
		return {
			phase: state.phase,
			drawer,
			deadline: state.deadline,
			secs: state.secs,
			choices: me === drawer && state.phase === "pick" ? state.choices : null,
			word: knows ? (_state$word = state.word) !== null && _state$word !== void 0 ? _state$word : state.lastWord : null,
			hint: state.word ? state.word.replace(/[^\s]/g, "_") : null,
			strokes: state.strokes,
			correct: state.correct,
			guesses: state.guesses,
			turnNo: state.done + 1,
			totalTurns: state.rounds * state.order.length,
			scores: state.scores
		};
	}
};
// src/lib/games/engines/telephone.js
var WRITE_SECS = 60;
var SUGGEST = [
	"A cat running a bakery",
	"A shark at a job interview",
	"Grandma riding a dragon",
	"A pizza that is afraid of the dark",
	"A robot falling in love with a toaster",
	"An astronaut lost in a supermarket",
	"A snowman on holiday in the desert",
	"A giraffe stuck in an elevator",
	"A ghost learning to skateboard",
	"A penguin running for president"
];
function holder(state, chain, step) {
	return state.order[(chain + step) % state.order.length];
}
function chainFor(state, playerId, step) {
	const n = state.order.length;
	return ((state.order.indexOf(playerId) - step) % n + n) % n;
}
function startStep(state, ctx) {
	state.submitted = {};
	const kind = state.step === 0 ? "write" : state.step % 2 === 1 ? "draw" : "describe";
	setPhase(state, ctx, kind, kind === "draw" ? Number(ctx.options.timer) || 60 : WRITE_SECS);
}
function finishStep(state, ctx) {
	for (let c = 0; c < state.order.length; c++) if (!state.chains[c][state.step]) {
		const by = holder(state, c, state.step);
		state.chains[c][state.step] = state.phase === "draw" ? {
			by,
			strokes: []
		} : {
			by,
			text: state.step === 0 ? ctx.pick(SUGGEST) : "(no idea!)"
		};
	}
	state.step++;
	if (state.step >= state.steps) {
		state.revealChain = 0;
		state.revealItem = 0;
		state.phase = "reveal";
		state.hearts = {};
	} else startStep(state, ctx);
}
var telephone_default = {
	setup(ctx) {
		const order = ctx.shuffle(ctx.players.map((p) => p.id));
		const n = order.length;
		const state = {
			order,
			steps: Math.max(3, n),
			step: 0,
			chains: order.map(() => []),
			drafts: {},
			submitted: {},
			hearts: {}
		};
		startStep(state, ctx);
		return state;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) return finishStep(state, ctx);
		const me = a.playerId;
		switch (a.type) {
			case "timeout": return;
			case "text": {
				assert(state.phase === "write" || state.phase === "describe", "Not a writing step");
				assert(isPlayer(ctx, me) && state.order.includes(me), "Not in this game");
				const t = clampText(a.text, 140);
				assert(t, "Write something");
				state.chains[chainFor(state, me, state.step)][state.step] = {
					by: me,
					text: t
				};
				state.submitted[me] = true;
				break;
			}
			case "stroke": {
				assert(state.phase === "draw", "Not drawing now");
				assert(!state.submitted[me], "Already submitted");
				const c = chainFor(state, me, state.step);
				const item = state.chains[c][state.step] = state.chains[c][state.step] || {
					by: me,
					strokes: []
				};
				assert(item.strokes.length < 400, "Canvas full");
				item.strokes.push(cleanStroke(a.stroke));
				return;
			}
			case "undo":
			case "clear": {
				assert(state.phase === "draw" && !state.submitted[me], "Not now");
				const item = state.chains[chainFor(state, me, state.step)][state.step];
				if (item) a.type === "undo" ? item.strokes.pop() : item.strokes = [];
				break;
			}
			case "submitDrawing":
				var _state$chains$chainFo, _state$step, _state$chains$chainFo2;
				assert(state.phase === "draw", "Not drawing now");
				(_state$chains$chainFo2 = (_state$chains$chainFo = state.chains[chainFor(state, me, state.step)])[_state$step = state.step]) !== null && _state$chains$chainFo2 !== void 0 || (_state$chains$chainFo[_state$step] = {
					by: me,
					strokes: []
				});
				state.submitted[me] = true;
				break;
			case "revealNext":
				assert(state.phase === "reveal", "Not revealing");
				assert(me === ctx.hostId, "Host controls the reveal");
				if (state.revealItem < state.steps - 1) state.revealItem++;
				else if (state.revealChain < state.order.length - 1) {
					state.revealChain++;
					state.revealItem = 0;
				} else {
					state.phase = "done";
					const score = {};
					for (const v of Object.values(state.hearts)) for (const key of Object.keys(v)) {
						var _state$chains$c$s;
						const [c, s] = key.split(":").map(Number);
						const by = (_state$chains$c$s = state.chains[c][s]) === null || _state$chains$c$s === void 0 ? void 0 : _state$chains$c$s.by;
						if (by) score[by] = (score[by] || 0) + 1;
					}
					ctx.finish(ctx.players.map((p) => ({
						playerId: p.id,
						score: score[p.id] || 0
					})));
				}
				break;
			case "heart": {
				assert(state.phase === "reveal", "Not now");
				const key = `${Number(a.chain)}:${Number(a.step)}`;
				const mine = state.hearts[me] = state.hearts[me] || {};
				if (mine[key]) delete mine[key];
				else mine[key] = true;
				break;
			}
			case "end":
				assert(me === ctx.hostId, "Host only");
				if (state.phase !== "reveal" && state.phase !== "done") return finishStep(state, ctx);
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: 0
				})), { recap: "Every drawing told its own story" });
				break;
			default: throw new Error("Unknown action");
		}
		const allIn = state.order.every((id) => state.submitted[id] || !isPlayer(ctx, id));
		if ([
			"write",
			"draw",
			"describe"
		].includes(state.phase) && allIn) finishStep(state, ctx);
	},
	view(state, me) {
		var _state$revealChain, _state$revealItem, _state$revealChain2, _state$hearts;
		const step = state.step;
		const myChain = me && state.order.includes(me) && state.phase !== "reveal" && state.phase !== "done" ? chainFor(state, me, step) : null;
		const prev = myChain !== null && step > 0 ? state.chains[myChain][step - 1] : null;
		const mineNow = myChain !== null ? state.chains[myChain][step] : null;
		const heartCount = {};
		for (const v of Object.values(state.hearts || {})) for (const k of Object.keys(v)) heartCount[k] = (heartCount[k] || 0) + 1;
		return {
			phase: state.phase,
			step,
			steps: state.steps,
			deadline: state.deadline,
			secs: state.secs,
			suggestion: SUGGEST[(state.order.indexOf(me) + 3) % SUGGEST.length],
			prev,
			mine: mineNow,
			submitted: Object.keys(state.submitted),
			done: me ? !!state.submitted[me] : false,
			reveal: state.phase === "reveal" || state.phase === "done" ? {
				chain: state.revealChain,
				item: state.revealItem,
				items: state.chains[(_state$revealChain = state.revealChain) !== null && _state$revealChain !== void 0 ? _state$revealChain : 0].slice(0, ((_state$revealItem = state.revealItem) !== null && _state$revealItem !== void 0 ? _state$revealItem : 0) + 1),
				starter: state.order[(_state$revealChain2 = state.revealChain) !== null && _state$revealChain2 !== void 0 ? _state$revealChain2 : 0]
			} : null,
			myHearts: me ? Object.keys(((_state$hearts = state.hearts) === null || _state$hearts === void 0 ? void 0 : _state$hearts[me]) || {}) : [],
			heartCount,
			chains: state.order.length
		};
	}
};
// src/lib/games/engines/match.js
var VALUES = [
	"yes",
	"maybe",
	"no"
];
var match_default = {
	setup(ctx) {
		const items = ctx.config.items === "desires" ? DESIRES.map((t) => ({ text: t })) : (DECKS[ctx.config.items] || []).map((c) => ({ text: c.text }));
		return {
			items: ctx.shuffle(items).map((it, i) => ({
				...it,
				id: i
			})),
			ratings: {},
			phase: "swipe",
			done: {}
		};
	},
	action(state, a, ctx) {
		const me = a.playerId;
		switch (a.type) {
			case "rate": {
				assert(state.phase === "swipe", "Ratings are locked");
				assert(isPlayer(ctx, me), "Spectators cannot play");
				const item = state.items[Number(a.id)];
				assert(item, "Unknown item");
				assert(VALUES.includes(a.value), "Yes, maybe or no");
				(state.ratings[me] = state.ratings[me] || {})[item.id] = a.value;
				break;
			}
			case "done":
				assert(state.phase === "swipe", "Already revealed");
				state.done[me] = true;
				if (ctx.players.every((p) => state.done[p.id])) state.phase = "reveal";
				break;
			case "undoDone":
				assert(state.phase === "swipe", "Already revealed");
				delete state.done[me];
				break;
			case "end": {
				assert(me === ctx.hostId || state.phase === "reveal", "Host only");
				const m = matches(state, ctx);
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: m.yes.length
				})), { recap: `You both said yes to ${m.yes.length} idea${m.yes.length === 1 ? "" : "s"}` });
				break;
			}
			default: throw new Error("Unknown action");
		}
	},
	view(state, me, ctx) {
		const reveal = state.phase === "reveal";
		return {
			phase: state.phase,
			items: state.items,
			mine: me ? state.ratings[me] || {} : {},
			done: Object.keys(state.done),
			progress: Object.fromEntries(Object.entries(state.ratings).map(([k, v]) => [k, Object.keys(v).length])),
			total: state.items.length,
			matches: reveal ? matches(state, ctx) : null,
			showMaybe: ctx.options.showMaybe !== false
		};
	}
};
function matches(state, ctx) {
	const ids = ctx.players.map((p) => p.id);
	const yes = [];
	const maybe = [];
	for (const it of state.items) {
		const vals = ids.map((id) => {
			var _state$ratings$id;
			return (_state$ratings$id = state.ratings[id]) === null || _state$ratings$id === void 0 ? void 0 : _state$ratings$id[it.id];
		});
		if (vals.some((v) => !v || v === "no")) continue;
		if (vals.every((v) => v === "yes")) yes.push(it);
		else if (ctx.options.showMaybe !== false) maybe.push(it);
	}
	return {
		yes,
		maybe
	};
}
// src/lib/games/engines/fantasy.js
var SYSTEM = `You write short, tasteful, romantic and sensual vignettes for an adult couple who chose this experience together.
Rules: second person plural ("you two") or names given; consent and mutual enthusiasm are clear; build atmosphere, emotion, anticipation and sensory detail;
keep it suggestive, not explicit — no graphic sexual description; fade to black at the most intimate moment. 220-320 words. No title, no preamble.`;
function fallbackStory(p, names) {
	const [a, b] = names;
	return `${p.setting}. The world outside goes quiet, and it's just the two of you.\n\n${a} catches ${b}'s eye and the mood settles into something ${p.mood.toLowerCase()}. There's no rush tonight — only the slow, warm feeling of being exactly where you want to be.\n\n${p.detail} turns out to be the perfect touch. ${b} laughs softly, ${a} leans closer, and every small moment — a brush of fingers, a whispered word — feels deliberate and new.\n\nYou check in with a look, then a smile: yes. Absolutely yes.\n\nThe candlelight flickers. The rest of the story is yours to write…`;
}
var fantasy_default = {
	setup(ctx) {
		return {
			picks: {},
			phase: "pick",
			story: "",
			combo: null,
			error: null,
			gen: 0
		};
	},
	action(state, a, ctx) {
		const me = a.playerId;
		switch (a.type) {
			case "pick": {
				assert(state.phase === "pick", "Already combined");
				assert(isPlayer(ctx, me), "Spectators cannot play");
				const p = {
					setting: FANTASY.setting.includes(a.setting) ? a.setting : null,
					mood: FANTASY.mood.includes(a.mood) ? a.mood : null,
					detail: FANTASY.detail.includes(a.detail) ? a.detail : null,
					wish: clampText(a.wish, 140)
				};
				assert(p.setting && p.mood && p.detail, "Pick one of each");
				state.picks[me] = p;
				if (ctx.players.every((pl) => state.picks[pl.id])) combine(state, ctx);
				break;
			}
			case "storyDone":
				if (a.gen !== state.gen) return;
				if (a.error || !a.result) {
					state.error = a.error || "No story";
					state.story = fallbackStory(state.combo, ctx.players.map((p) => p.name));
					state.offline = true;
				} else state.story = a.result;
				state.phase = "story";
				break;
			case "again":
				assert(state.phase === "story", "Not yet");
				state.phase = "pick";
				state.picks = {};
				state.story = "";
				state.combo = null;
				state.error = null;
				break;
			case "end":
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: 1
				})), { recap: "A story made by both of you" });
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me, ctx) {
		var _state$picks$me;
		return {
			phase: state.phase,
			options: FANTASY,
			picked: Object.keys(state.picks),
			mine: me ? (_state$picks$me = state.picks[me]) !== null && _state$picks$me !== void 0 ? _state$picks$me : null : null,
			combo: state.combo,
			story: state.story,
			offline: !!state.offline,
			aiEnabled: ctx.ai.enabled,
			error: state.error
		};
	}
};
function combine(state, ctx) {
	const picks = Object.values(state.picks);
	const pick = (k) => ctx.pick(picks.map((p) => p[k]));
	state.combo = {
		setting: pick("setting"),
		mood: pick("mood"),
		detail: pick("detail"),
		wishes: picks.map((p) => p.wish).filter(Boolean)
	};
	state.gen++;
	const names = ctx.players.map((p) => p.name);
	if (!ctx.ai.enabled) {
		state.story = fallbackStory(state.combo, names);
		state.offline = true;
		state.phase = "story";
		return;
	}
	state.phase = "writing";
	state.story = "";
	state.offline = false;
	const heat = ctx.options.heat || "medium";
	const prompt = `Partners: ${names.join(" and ")}.\nSetting: ${state.combo.setting}\nMood: ${state.combo.mood}\nA detail to include: ${state.combo.detail}\nHeat level: ${heat} (mild = romantic and sweet, medium = flirty and sensual, hot = steamy tension, still non-explicit)\n${state.combo.wishes.length ? "Their whispered wishes: " + state.combo.wishes.join(" / ") : ""}`;
	const gen = state.gen;
	let lastBroadcast = 0;
	ctx.async(ctx.ai.text({
		system: SYSTEM,
		messages: [{
			role: "user",
			content: prompt
		}],
		maxTokens: 1500,
		onText: (t) => {
			if (state.gen !== gen) return;
			state.story += t;
			if (Date.now() - lastBroadcast > 350) {
				lastBroadcast = Date.now();
				ctx.broadcast();
			}
		}
	}), "storyDone", { gen });
}
// src/lib/games/engines/storychain.js
var TURN_SECS = 60;
var storychain_default = {
	setup(ctx) {
		const state = {
			lines: [{
				by: null,
				text: ctx.pick(STORY_STARTERS)
			}],
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			rounds: Number(ctx.options.rounds) || 3,
			count: 0,
			hearts: {},
			finale: null,
			title: null
		};
		setPhase(state, ctx, "write", TURN_SECS);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
	},
	action(state, a, ctx) {
		const writer = state.order[state.turn];
		const advance = () => {
			state.count++;
			if (state.count >= state.rounds * state.order.length) return startFinale(state, ctx);
			state.turn = nextTurn(state.order, state.turn, ctx);
			setPhase(state, ctx, "write", TURN_SECS);
		};
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "write") advance();
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "line": {
				assert(state.phase === "write", "Not writing now");
				assert(a.playerId === writer, "It's not your turn");
				const text = clampText(a.text, 240);
				assert(text, "Write a line");
				state.lines.push({
					by: a.playerId,
					text
				});
				advance();
				break;
			}
			case "pass":
				assert(state.phase === "write" && (a.playerId === writer || a.playerId === ctx.hostId), "Not your turn");
				advance();
				break;
			case "finish":
				assert(a.playerId === ctx.hostId, "Host only");
				startFinale(state, ctx);
				break;
			case "finaleDone":
				if (a.error || !a.result) {
					state.title = "Our Story";
					state.finale = "And they all lived (mostly) happily ever after. The End.";
				} else {
					const [first, ...rest] = String(a.result).trim().split("\n");
					state.title = first.replace(/^#+\s*|^title:\s*/i, "").replace(/[*"]/g, "").slice(0, 80);
					state.finale = rest.join("\n").trim();
				}
				state.phase = "end";
				break;
			case "heart": {
				var _state$lines$i;
				const i = Number(a.index);
				assert((_state$lines$i = state.lines[i]) === null || _state$lines$i === void 0 ? void 0 : _state$lines$i.by, "Pick a line");
				const h = state.hearts[a.playerId] = state.hearts[a.playerId] || {};
				if (h[i]) delete h[i];
				else h[i] = true;
				break;
			}
			case "end": {
				assert(a.playerId === ctx.hostId || state.phase === "end", "Host only");
				const score = {};
				for (const h of Object.values(state.hearts)) for (const i of Object.keys(h)) {
					var _state$lines$i2;
					const by = (_state$lines$i2 = state.lines[i]) === null || _state$lines$i2 === void 0 ? void 0 : _state$lines$i2.by;
					if (by) score[by] = (score[by] || 0) + 1;
				}
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: score[p.id] || 0
				})));
				break;
			}
			default: throw new Error("Unknown action");
		}
	},
	view(state, me, ctx) {
		const count = {};
		for (const h of Object.values(state.hearts)) for (const i of Object.keys(h)) count[i] = (count[i] || 0) + 1;
		return {
			phase: state.phase,
			lines: state.lines,
			writer: state.order[state.turn],
			deadline: state.deadline,
			secs: state.secs,
			count: state.count,
			total: state.rounds * state.order.length,
			title: state.title,
			finale: state.finale,
			hearts: count,
			myHearts: me ? Object.keys(state.hearts[me] || {}).map(Number) : [],
			aiEnabled: ctx.ai.enabled
		};
	}
};
function startFinale(state, ctx) {
	if (state.phase === "finale" || state.phase === "end") return;
	state.phase = "finale";
	state.deadline = 0;
	const story = state.lines.map((l) => l.text).join(" ");
	if (!ctx.ai.enabled) {
		state.title = "Our Story";
		state.finale = "And that is how it happened. Every word of it true (probably). The End.";
		state.phase = "end";
		return;
	}
	ctx.async(ctx.ai.text({
		system: "You are a playful storyteller for a family game. Given a story written line-by-line by a group, reply with a short fun title on the first line, then a 2-4 sentence ending that ties the threads together. Keep it family-friendly and joyful. No markdown.",
		messages: [{
			role: "user",
			content: story
		}],
		maxTokens: 600
	}), "finaleDone");
}
// src/lib/games/engines/escape.js
var TOTAL_SECS = 1500;
var HINT_PENALTY = 60;
var ROOMS = [
	{
		title: "🖼️ The Gallery",
		intro: "A heavy door with a 2-digit keypad. A brass plate reads: \"Count every leg that hangs on the wall.\"",
		a: {
			label: "Your note",
			body: "The keypad code is the TOTAL number of legs of every creature in the big painting. (People count too!)"
		},
		b: {
			label: "The painting",
			body: "A farmyard scene: 2 cats lounging on a fence, a parrot on a farmer's shoulder, the farmer himself, 3 spiders in a web, and a fish in a bucket."
		},
		answer: ["36"],
		hints: ["Cats have 4 legs, parrots 2, people 2, spiders 8, fish 0.", "2×4 + 2 + 2 + 3×8 + 0 = ?"]
	},
	{
		title: "🎨 The Color Lock",
		intro: "A chest with a 4-digit lock. Four colored gems are set into its lid.",
		a: {
			label: "A torn page",
			body: "Gem values:  🔴 = 3   🔵 = 7   🟢 = 1   🟡 = 9   🟣 = 5"
		},
		b: {
			label: "The chest lid",
			body: "Gems from left to right:  🟢  🔴  🟡  🔵"
		},
		answer: ["1397"],
		hints: ["Read the gems left to right and swap each for its number.", "Green, red, yellow, blue…"]
	},
	{
		title: "🕰️ The Clock Tower",
		intro: "A safe with a 4-digit lock. Next to it, a giant broken clock.",
		a: {
			label: "Engraving on the safe",
			body: "Enter the time the clock stopped, in 24-hour format (HHMM). It stopped in the evening."
		},
		b: {
			label: "The clock face",
			body: "The short hand points at the 7. The long hand points at the 3. Through the window, the sun is setting."
		},
		answer: ["1915"],
		hints: ["The long hand on 3 means 15 minutes.", "7 in the evening is 19 in 24-hour time."]
	},
	{
		title: "📚 The Library",
		intro: "A secret bookcase door with a 3-digit dial.",
		a: {
			label: "Book spines",
			body: "Red book: 5   ·   Blue book: 2   ·   Green book: 8   ·   Black book: 4   ·   Orange book: 6"
		},
		b: {
			label: "A riddle on the dial",
			body: "Read only red, green and blue — in the order they appear in a rainbow."
		},
		answer: ["582"],
		hints: ["Rainbow order: Red, Orange, Yellow, Green, Blue, Indigo, Violet.", "Red, then green, then blue."]
	},
	{
		title: "🚪 The Final Door",
		intro: "The exit! It wants a 7-letter password.",
		a: {
			label: "A letter grid",
			body: "      1   2   3   4\nA    F   K   O   M\nB    R   E   X   D\nC    P   L   T   S"
		},
		b: {
			label: "Coordinates scratched on the door",
			body: "A1 · B1 · B2 · B2 · B4 · A3 · A4"
		},
		answer: ["freedom"],
		hints: ["Each coordinate is a row letter + a column number.", "A1 is the top-left letter: F."]
	}
];
var escape_default = {
	setup(ctx) {
		const state = {
			seats: ctx.shuffle(ctx.players.map((p) => p.id)),
			room: 0,
			hints: {},
			penalty: 0,
			attempts: [],
			startedAt: ctx.now(),
			won: false
		};
		setPhase(state, ctx, "play", TOTAL_SECS);
		return state;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "play") {
				state.phase = "lost";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.room * 100
				})));
			}
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "answer": {
				assert(state.phase === "play", "The game is over");
				const guess = clampText(a.text, 30);
				assert(guess, "Enter a code");
				const ok = ROOMS[state.room].answer.some((x) => norm(x) === norm(guess));
				state.attempts.unshift({
					room: state.room,
					guess,
					ok,
					by: a.playerId
				});
				state.attempts = state.attempts.slice(0, 8);
				if (!ok) return;
				state.room++;
				if (state.room >= ROOMS.length) {
					state.phase = "won";
					state.won = true;
					const left = Math.max(0, Math.round((state.deadline - ctx.now()) / 1e3) - state.penalty);
					state.timeLeft = left;
					ctx.finish(ctx.players.map((p) => ({
						playerId: p.id,
						score: 500 + left
					})));
				}
				break;
			}
			case "hint": {
				assert(state.phase === "play", "Over");
				const used = state.hints[state.room] || 0;
				assert(used < ROOMS[state.room].hints.length, "No more hints for this room");
				state.hints[state.room] = used + 1;
				state.penalty += HINT_PENALTY;
				state.deadline -= HINT_PENALTY * 1e3;
				break;
			}
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "lost";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.room * 100
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		const i = Math.min(state.room, ROOMS.length - 1);
		const r = ROOMS[i];
		const seat = state.seats.indexOf(me);
		return {
			phase: state.phase,
			room: state.room,
			total: ROOMS.length,
			title: r.title,
			intro: r.intro,
			clue: seat === 0 ? r.a : seat === 1 ? r.b : null,
			both: seat < 0 ? [r.a, r.b] : null,
			hints: r.hints.slice(0, state.hints[i] || 0),
			hintsLeft: r.hints.length - (state.hints[i] || 0),
			deadline: state.deadline,
			secs: TOTAL_SECS,
			attempts: state.attempts.filter((x) => x.room === state.room),
			timeLeft: state.timeLeft,
			partner: state.seats.find((s) => s !== me)
		};
	}
};
// src/lib/games/engines/reaction.js
var MIN_MS = 90;
function arm(state, ctx) {
	state.round++;
	state.taps = {};
	state.phase = "wait";
	state.result = null;
	const delay = 1800 + ctx.randInt(4200);
	state.goAt = ctx.now() + delay;
	state.armedN = (state.armedN || 0) + 1;
	ctx.schedule(delay, {
		type: "go",
		n: state.armedN
	});
}
function resolve(state, ctx) {
	var _valid$0$, _valid$;
	if (state.phase !== "go" && state.phase !== "wait") return;
	const contenders = ctx.players.filter((p) => !state.out.includes(p.id));
	const valid = Object.entries(state.taps).filter(([, t]) => !t.early).sort((a, b) => a[1].ms - b[1].ms);
	const early = Object.entries(state.taps).filter(([, t]) => t.early).map(([id]) => id);
	const missed = contenders.filter((p) => !state.taps[p.id]).map((p) => p.id);
	const mode = state.mode;
	let loser = null;
	let winner = (_valid$0$ = (_valid$ = valid[0]) === null || _valid$ === void 0 ? void 0 : _valid$[0]) !== null && _valid$0$ !== void 0 ? _valid$0$ : null;
	if (mode === "duel") {
		if (winner) state.scores[winner] += 1;
		for (const id of early) state.scores[id] -= 1;
	} else {
		const worst = [...early, ...missed];
		loser = worst.length ? worst[ctx.randInt(worst.length)] : valid.length > 1 ? valid[valid.length - 1][0] : null;
		if (mode === "gauntlet" && loser) state.out.push(loser);
		if (mode === "thumb" && loser) state.sips[loser] = (state.sips[loser] || 0) + 1;
		for (const [id] of valid) if (id !== loser) state.scores[id] += 1;
	}
	state.result = {
		ranking: valid.map(([id, t]) => ({
			id,
			ms: t.ms
		})),
		early,
		missed,
		winner,
		loser
	};
	state.phase = "result";
	const left = ctx.players.filter((p) => !state.out.includes(p.id));
	if (mode === "gauntlet" && left.length <= 1 || mode !== "gauntlet" && state.round >= state.rounds) {
		state.phase = "over";
		if (mode === "gauntlet") {
			if (left[0]) state.scores[left[0].id] += 100;
		}
		ctx.finish(ctx.players.map((p) => ({
			playerId: p.id,
			score: mode === "thumb" ? -(state.sips[p.id] || 0) : state.scores[p.id] || 0
		})));
	} else ctx.schedule(4500, {
		type: "autoArm",
		n: state.armedN
	});
}
var reaction_default = {
	setup(ctx) {
		const mode = ctx.config.mode || "duel";
		const state = {
			mode,
			round: 0,
			rounds: Number(ctx.options.rounds) || (mode === "gauntlet" ? 99 : 5),
			scores: zeroScores(ctx.players),
			sips: {},
			out: [],
			taps: {},
			best: {}
		};
		state.phase = "ready";
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
		if (state.mode === "gauntlet" && state.round > 0) state.out.push(p.id);
	},
	action(state, a, ctx) {
		switch (a.type) {
			case "arm":
				assert(state.phase === "ready" || state.phase === "result", "Round in progress");
				assert(a.playerId === ctx.hostId || a.playerId === "system" || ctx.players.length === 1, "Host starts each round");
				arm(state, ctx);
				break;
			case "autoArm":
				if (a.n === state.armedN && state.phase === "result") arm(state, ctx);
				break;
			case "go":
				if (a.n !== state.armedN || state.phase !== "wait") return;
				state.phase = "go";
				state.goAt = ctx.now();
				ctx.schedule(3e3, {
					type: "close",
					n: state.armedN
				});
				break;
			case "close":
				if (a.n === state.armedN) resolve(state, ctx);
				break;
			case "tap":
				assert(isPlayer(ctx, a.playerId), "Spectators cannot play");
				assert(!state.out.includes(a.playerId), "You're out — cheer the others on!");
				assert(state.phase === "wait" || state.phase === "go", "Not now");
				if (state.taps[a.playerId]) return;
				if (state.phase === "wait") state.taps[a.playerId] = { early: true };
				else {
					const serverMs = ctx.now() - state.goAt;
					const ms = Math.round(Math.max(MIN_MS, Math.min(Number(a.ms) || serverMs, serverMs + 50, 3e3)));
					state.taps[a.playerId] = { ms };
					if (!state.best[a.playerId] || ms < state.best[a.playerId]) state.best[a.playerId] = ms;
				}
				if (ctx.players.filter((p) => !state.out.includes(p.id)).every((p) => state.taps[p.id])) resolve(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "over";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.mode === "thumb" ? -(state.sips[p.id] || 0) : state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		var _state$taps$me;
		return {
			mode: state.mode,
			phase: state.phase,
			round: state.round,
			rounds: state.mode === "gauntlet" ? null : state.rounds,
			goAt: state.phase === "go" ? state.goAt : null,
			tapped: Object.keys(state.taps),
			myTap: me ? (_state$taps$me = state.taps[me]) !== null && _state$taps$me !== void 0 ? _state$taps$me : null : null,
			out: state.out,
			result: state.result,
			scores: state.scores,
			sips: state.sips,
			best: state.best
		};
	}
};
// src/lib/games/engines/auction.js
var START_CASH = 3e3;
var BID_WINDOW = 10;
var OPEN_SECS = 20;
var SOLD_SECS = 6;
function openLot(state, ctx) {
	state.lot = state.lots[state.i];
	state.bid = null;
	state.history = [];
	setPhase(state, ctx, "bidding", OPEN_SECS);
}
function sell(state, ctx) {
	const lot = state.lot;
	if (state.bid) {
		state.cash[state.bid.by] -= state.bid.amount;
		(state.won[state.bid.by] = state.won[state.bid.by] || []).push({
			...lot,
			paid: state.bid.amount
		});
	}
	state.sold = {
		lot,
		bid: state.bid,
		profit: state.bid ? lot.value - state.bid.amount : 0
	};
	setPhase(state, ctx, "sold", SOLD_SECS);
}
function total(state, id) {
	return (state.cash[id] || 0) + (state.won[id] || []).reduce((s, x) => s + x.value, 0);
}
var auction_default = {
	setup(ctx) {
		const n = Number(ctx.options.rounds) || 8;
		const state = {
			lots: freshPick(ctx, "auction", AUCTION_ITEMS, n),
			i: 0,
			cash: Object.fromEntries(ctx.players.map((p) => [p.id, START_CASH])),
			won: {},
			sold: null
		};
		openLot(state, ctx);
		return state;
	},
	join(state, p) {
		state.cash[p.id] = START_CASH;
	},
	action(state, a, ctx) {
		const next = () => {
			state.i++;
			if (state.i >= state.lots.length) {
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: total(state, p.id)
				})));
			} else openLot(state, ctx);
		};
		if (isCurrentTimeout(state, a)) return state.phase === "bidding" ? sell(state, ctx) : state.phase === "sold" ? next() : void 0;
		switch (a.type) {
			case "timeout": return;
			case "bid": {
				var _state$bid;
				assert(state.phase === "bidding", "Bidding is closed");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot bid");
				const amount = Math.round(Number(a.amount));
				const min = state.bid ? state.bid.amount + 10 : 10;
				assert(Number.isFinite(amount) && amount >= min, `Bid at least $${min}`);
				assert(amount <= state.cash[a.playerId], "You can't afford that");
				assert(((_state$bid = state.bid) === null || _state$bid === void 0 ? void 0 : _state$bid.by) !== a.playerId, "You're already the top bidder");
				state.bid = {
					by: a.playerId,
					amount
				};
				state.history.unshift(state.bid);
				if (state.deadline - ctx.now() < BID_WINDOW * 1e3) setPhase(state, ctx, "bidding", BID_WINDOW);
				break;
			}
			case "hammer":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase === "bidding" ? sell(state, ctx) : next();
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: total(state, p.id)
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me, ctx) {
		return {
			phase: state.phase,
			i: state.i,
			total: state.lots.length,
			lot: {
				name: state.lot.name,
				hint: state.lot.hint,
				value: state.phase === "sold" ? state.lot.value : null
			},
			bid: state.bid,
			history: state.history.slice(0, 6),
			deadline: state.deadline,
			secs: state.secs,
			cash: state.cash,
			myCash: me ? state.cash[me] : null,
			won: Object.fromEntries(Object.entries(state.won).map(([k, v]) => [k, v.map((x) => ({
				name: x.name,
				paid: x.paid,
				value: x.value
			}))])),
			sold: state.phase === "sold" ? state.sold : null,
			totals: state.phase === "sold" || state.phase === "done" ? Object.fromEntries(ctx.players.map((p) => [p.id, total(state, p.id)])) : null
		};
	}
};
// src/lib/games/engines/bingo.js
var LINES$1 = (() => {
	const L = [];
	for (let r = 0; r < 5; r++) L.push([
		0,
		1,
		2,
		3,
		4
	].map((c) => r * 5 + c));
	for (let c = 0; c < 5; c++) L.push([
		0,
		1,
		2,
		3,
		4
	].map((r) => r * 5 + c));
	L.push([
		0,
		6,
		12,
		18,
		24
	], [
		4,
		8,
		12,
		16,
		20
	]);
	return L;
})();
function makeCard(ctx, pool) {
	const items = ctx.shuffle(pool).slice(0, 24);
	items.splice(12, 0, "⭐");
	return items;
}
function hasLine(marks) {
	return LINES$1.find((l) => l.every((i) => i === 12 || marks[i]));
}
function call(state, ctx) {
	if (state.phase !== "playing") return;
	if (!state.bag.length) return;
	state.called.push(state.bag.pop());
	state.callN++;
	ctx.schedule(state.speed * 1e3, {
		type: "call",
		n: state.callN
	});
}
var bingo_default = {
	setup(ctx) {
		const mode = ctx.config.mode || "call";
		const pool = mode === "self" ? HUMAN_BINGO : BINGO_PICTURES;
		const state = {
			mode,
			cards: {},
			marks: {},
			names: {},
			called: [],
			bag: ctx.shuffle(pool),
			callN: 0,
			winners: [],
			speed: Number(ctx.options.speed) || 8,
			phase: "playing"
		};
		for (const p of ctx.players) {
			state.cards[p.id] = makeCard(ctx, pool);
			state.marks[p.id] = {};
		}
		if (mode === "call") ctx.schedule(3e3, {
			type: "call",
			n: 0
		});
		return state;
	},
	join(state, p, ctx) {
		const pool = state.mode === "self" ? HUMAN_BINGO : BINGO_PICTURES;
		state.cards[p.id] = makeCard(ctx, pool);
		state.marks[p.id] = {};
	},
	action(state, a, ctx) {
		const me = a.playerId;
		switch (a.type) {
			case "call":
				if (a.n === state.callN) call(state, ctx);
				break;
			case "pause":
				assert(me === ctx.hostId, "Host only");
				state.paused = !state.paused;
				state.phase = state.paused ? "paused" : "playing";
				if (!state.paused) call(state, ctx);
				else state.callN++;
				break;
			case "mark": {
				assert(isPlayer(ctx, me) && state.cards[me], "No card");
				const i = Number(a.index);
				assert(i >= 0 && i < 25 && i !== 12, "Pick a square");
				const marks = state.marks[me];
				if (state.mode === "call") {
					if (marks[i]) delete marks[i];
					else {
						assert(state.called.includes(state.cards[me][i]), "That one hasn't been called yet!");
						marks[i] = true;
					}
				} else {
					const name = clampText(a.name, 30);
					if (!name) delete marks[i];
					else {
						var _state$names$me;
						assert(Object.values(state.names[me] || {}).filter((n, j) => n.toLowerCase() === name.toLowerCase()).length < 1 || ((_state$names$me = state.names[me]) === null || _state$names$me === void 0 || (_state$names$me = _state$names$me[i]) === null || _state$names$me === void 0 ? void 0 : _state$names$me.toLowerCase()) === name.toLowerCase(), "Use a different person for each square");
						marks[i] = true;
						(state.names[me] = state.names[me] || {})[i] = name;
					}
				}
				break;
			}
			case "bingo": {
				assert(!state.winners.includes(me), "You already have bingo!");
				const line = hasLine(state.marks[me] || {});
				assert(line, "Not yet! You need 5 in a row.");
				state.winners.push(me);
				state.lines = state.lines || {};
				state.lines[me] = line;
				if (state.winners.length === 1) state.firstAt = state.called.length;
				break;
			}
			case "end":
				assert(me === ctx.hostId, "Host only");
				state.phase = "over";
				state.callN++;
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.winners.includes(p.id) ? 100 - state.winners.indexOf(p.id) * 10 : Object.keys(state.marks[p.id] || {}).length
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		var _state$called, _state$lines;
		return {
			mode: state.mode,
			phase: state.phase,
			card: me ? state.cards[me] : null,
			marks: me ? state.marks[me] : {},
			names: me ? state.names[me] || {} : {},
			called: state.called,
			last: (_state$called = state.called[state.called.length - 1]) !== null && _state$called !== void 0 ? _state$called : null,
			speed: state.speed,
			winners: state.winners,
			myLine: me ? (_state$lines = state.lines) === null || _state$lines === void 0 ? void 0 : _state$lines[me] : null,
			markCounts: Object.fromEntries(Object.entries(state.marks).map(([k, v]) => [k, Object.keys(v).length]))
		};
	}
};
// src/lib/games/engines/memory.js
var memory_default = {
	setup(ctx) {
		const theme = MEMORY_THEMES[ctx.options.theme] || MEMORY_THEMES.animals;
		const pairs = Math.max(4, Math.min(18, Number(ctx.options.pairs) || 10));
		const faces = ctx.shuffle(theme).slice(0, Math.min(pairs, theme.length));
		return {
			cards: ctx.shuffle([...faces, ...faces]).map((e) => ({
				e,
				by: null
			})),
			open: [],
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			scores: zeroScores(ctx.players),
			moves: 0,
			hideN: 0,
			over: false
		};
	},
	join(state, p) {
		state.order.push(p.id);
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const cur = state.order[state.turn];
		switch (a.type) {
			case "flip": {
				assert(!state.over, "Game over");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot play");
				assert(a.playerId === cur, `It's ${nameOf(ctx, cur)}'s turn`);
				assert(state.open.length < 2, "Wait a moment…");
				const i = Number(a.index);
				const c = state.cards[i];
				assert(c && !c.by && !state.open.includes(i), "Pick a face-down card");
				state.open.push(i);
				if (state.open.length === 2) {
					state.moves++;
					const [x, y] = state.open;
					if (state.cards[x].e === state.cards[y].e) {
						state.cards[x].by = state.cards[y].by = cur;
						state.scores[cur]++;
						state.open = [];
						state.lastMatch = {
							by: cur,
							e: state.cards[x].e
						};
						if (state.cards.every((c) => c.by)) {
							state.over = true;
							ctx.finish(ctx.players.map((p) => ({
								playerId: p.id,
								score: ctx.players.length === 1 ? Math.max(1, 100 - state.moves) : state.scores[p.id]
							})));
						}
					} else {
						state.hideN++;
						ctx.schedule(1300, {
							type: "hide",
							n: state.hideN
						});
					}
				}
				break;
			}
			case "hide":
				if (a.n !== state.hideN || state.open.length !== 2) return;
				state.open = [];
				state.turn = nextTurn(state.order, state.turn, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.over = true;
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id]
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state) {
		return {
			cards: state.cards.map((c, i) => ({
				e: c.by || state.open.includes(i) ? c.e : null,
				by: c.by
			})),
			open: state.open,
			turn: state.order[state.turn],
			scores: state.scores,
			moves: state.moves,
			lastMatch: state.lastMatch,
			over: state.over
		};
	}
};
// src/lib/games/engines/typing.js
var COUNTDOWN = 4;
var RACE_SECS = 120;
function start(state, ctx) {
	state.text = state.passages[state.round % state.passages.length];
	state.progress = {};
	state.finish = {};
	setPhase(state, ctx, "countdown", COUNTDOWN);
}
function endRace(state, ctx) {
	const ranked = Object.entries(state.finish).sort((a, b) => a[1].ms - b[1].ms);
	const pts = [
		10,
		7,
		5,
		4,
		3,
		2,
		1
	];
	ranked.forEach(([id], i) => {
		var _pts$i;
		return state.scores[id] = (state.scores[id] || 0) + ((_pts$i = pts[i]) !== null && _pts$i !== void 0 ? _pts$i : 1);
	});
	state.lastRanking = ranked.map(([id, f]) => ({
		id,
		...f
	}));
	setPhase(state, ctx, "results", 0);
}
var typing_default = {
	setup(ctx) {
		const state = {
			passages: fresh(ctx, "typing", TYPING, Number(ctx.options.rounds) || 3),
			round: 0,
			rounds: Number(ctx.options.rounds) || 3,
			scores: zeroScores(ctx.players),
			best: {}
		};
		start(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "countdown") {
				state.startedAt = ctx.now();
				setPhase(state, ctx, "race", RACE_SECS);
			} else if (state.phase === "race") endRace(state, ctx);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "progress": {
				assert(state.phase === "race", "Not racing");
				assert(isPlayer(ctx, a.playerId), "Spectators cannot race");
				if (state.finish[a.playerId]) return;
				const chars = Math.max(0, Math.min(state.text.length, Math.round(Number(a.chars) || 0)));
				state.progress[a.playerId] = chars;
				if (chars >= state.text.length && a.typed === state.text) {
					const ms = Math.max(1e3, ctx.now() - state.startedAt);
					const wpm = Math.round(state.text.length / 5 / (ms / 6e4));
					const acc = Math.max(0, Math.min(100, Math.round(Number(a.accuracy) || 100)));
					state.finish[a.playerId] = {
						ms,
						wpm,
						acc,
						place: Object.keys(state.finish).length + 1
					};
					state.best[a.playerId] = Math.max(state.best[a.playerId] || 0, wpm);
					if (ctx.players.every((p) => state.finish[p.id])) endRace(state, ctx);
				}
				break;
			}
			case "next":
				assert(a.playerId === ctx.hostId || ctx.players.length === 1, "Host only");
				assert(state.phase === "results", "Race not finished");
				state.round++;
				if (state.round >= state.rounds) {
					state.phase = "done";
					ctx.finish(ctx.players.map((p) => ({
						playerId: p.id,
						score: ctx.players.length === 1 ? state.best[p.id] || 0 : state.scores[p.id] || 0
					})));
				} else start(state, ctx);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.phase = "done";
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state) {
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.rounds,
			text: state.text,
			deadline: state.deadline,
			secs: state.secs,
			startedAt: state.startedAt,
			progress: state.progress,
			finish: state.finish,
			ranking: state.lastRanking,
			scores: state.scores,
			best: state.best
		};
	}
};
// src/lib/games/engines/_seats.js
var BOT_NAMES = {
	easy: "bot:Rookie",
	medium: "bot:Ace",
	hard: "bot:Master"
};
/** seats[0] moves first. Solo players get a bot in the other seat. */
function makeSeats(ctx) {
	const ids = ctx.shuffle(ctx.players.map((p) => p.id)).slice(0, 2);
	if (ids.length === 1) {
		const bot = BOT_NAMES[ctx.options.bot] || BOT_NAMES.medium;
		return ctx.rand() < .5 ? [ids[0], bot] : [bot, ids[0]];
	}
	return ids;
}
var isBot = (id) => String(id).startsWith("bot");
function finishSeats(ctx, seats, winnerSeat) {
	ctx.finish(ctx.players.map((p) => ({
		playerId: p.id,
		score: winnerSeat === null ? 1 : seats[winnerSeat] === p.id ? 2 : 0
	})));
}
// src/lib/games/engines/tictactoe.js
var LINES = [
	[
		0,
		1,
		2
	],
	[
		3,
		4,
		5
	],
	[
		6,
		7,
		8
	],
	[
		0,
		3,
		6
	],
	[
		1,
		4,
		7
	],
	[
		2,
		5,
		8
	],
	[
		0,
		4,
		8
	],
	[
		2,
		4,
		6
	]
];
var winnerOf = (b) => {
	for (const l of LINES) if (b[l[0]] !== null && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return {
		seat: b[l[0]],
		line: l
	};
	return b.every((x) => x !== null) ? {
		seat: null,
		line: null
	} : null;
};
function minimax(b, turn, me) {
	const w = winnerOf(b);
	if (w) return { score: w.seat === null ? 0 : w.seat === me ? 10 : -10 };
	let best = {
		score: turn === me ? -1e400 : 1e400,
		move: -1
	};
	for (let i = 0; i < 9; i++) {
		if (b[i] !== null) continue;
		b[i] = turn;
		const s = minimax(b, 1 - turn, me).score * .9;
		b[i] = null;
		if (turn === me ? s > best.score : s < best.score) best = {
			score: s,
			move: i
		};
	}
	return best;
}
function botMove$2(state, ctx) {
	const free = state.board.map((x, i) => x === null ? i : -1).filter((i) => i >= 0);
	const level = ctx.options.bot || "medium";
	return level === "hard" || level === "medium" && ctx.rand() < .7 ? minimax([...state.board], state.turn, state.turn).move : ctx.pick(free);
}
function play$1(state, ctx, i) {
	state.board[i] = state.turn;
	state.last = i;
	const w = winnerOf(state.board);
	if (w) {
		state.over = true;
		state.winner = w.seat;
		state.line = w.line;
		state.tally[w.seat === null ? "draw" : w.seat]++;
		finishSeats(ctx, state.seats, w.seat);
		return;
	}
	state.turn = 1 - state.turn;
	if (isBot(state.seats[state.turn])) ctx.schedule(600, {
		type: "bot",
		n: state.moves
	});
	state.moves++;
}
var tictactoe_default = {
	setup(ctx) {
		const state = {
			seats: makeSeats(ctx),
			board: Array(9).fill(null),
			turn: 0,
			moves: 0,
			over: false,
			winner: null,
			line: null,
			tally: {
				0: 0,
				1: 0,
				draw: 0
			}
		};
		if (isBot(state.seats[0])) ctx.schedule(700, {
			type: "bot",
			n: 0
		});
		return state;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case "move": {
				assert(!state.over, "Game over");
				assert(state.seats[state.turn] === a.playerId, "Not your turn");
				const i = Number(a.index);
				assert(state.board[i] === null, "Taken");
				play$1(state, ctx, i);
				break;
			}
			case "bot":
				if (state.over || !isBot(state.seats[state.turn])) return;
				play$1(state, ctx, botMove$2(state, ctx));
				break;
			case "rematch":
				assert(state.over, "Finish this one first");
				state.board = Array(9).fill(null);
				state.seats.reverse();
				state.turn = 0;
				state.moves = 0;
				state.over = false;
				state.winner = null;
				state.line = null;
				state.tally = {
					0: state.tally[1],
					1: state.tally[0],
					draw: state.tally.draw
				};
				if (isBot(state.seats[0])) ctx.schedule(700, {
					type: "bot",
					n: 0
				});
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				finishSeats(ctx, state.seats, state.tally[0] === state.tally[1] ? null : state.tally[0] > state.tally[1] ? 0 : 1);
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		return {
			seats: state.seats,
			mySeat: state.seats.indexOf(me),
			board: state.board,
			turn: state.turn,
			last: state.last,
			over: state.over,
			winner: state.winner,
			line: state.line,
			tally: state.tally
		};
	}
};
// src/lib/games/engines/connect4.js
var W = 7;
var H = 6;
var idx = (c, r) => r * W + c;
function drop(board, col) {
	for (let r = 5; r >= 0; r--) if (board[idx(col, r)] === null) return r;
	return -1;
}
function findWin(board) {
	const dirs = [
		[1, 0],
		[0, 1],
		[1, 1],
		[1, -1]
	];
	for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
		const v = board[idx(c, r)];
		if (v === null) continue;
		for (const [dc, dr] of dirs) {
			const cells = [
				0,
				1,
				2,
				3
			].map((k) => [c + dc * k, r + dr * k]);
			if (cells.every(([x, y]) => x >= 0 && x < W && y >= 0 && y < H && board[idx(x, y)] === v)) return {
				seat: v,
				cells: cells.map(([x, y]) => idx(x, y))
			};
		}
	}
	return null;
}
function scoreWindow(w, me) {
	const mine = w.filter((x) => x === me).length;
	const theirs = w.filter((x) => x === 1 - me).length;
	const empty = w.filter((x) => x === null).length;
	if (mine === 4) return 1e3;
	if (mine === 3 && empty === 1) return 6;
	if (mine === 2 && empty === 2) return 2;
	if (theirs === 3 && empty === 1) return -8;
	return 0;
}
function evaluate$1(b, me) {
	let s = 0;
	for (let r = 0; r < H; r++) if (b[idx(3, r)] === me) s += 3;
	for (let r = 0; r < H; r++) for (let c = 0; c < 4; c++) s += scoreWindow([
		0,
		1,
		2,
		3
	].map((k) => b[idx(c + k, r)]), me);
	for (let c = 0; c < W; c++) for (let r = 0; r < 3; r++) s += scoreWindow([
		0,
		1,
		2,
		3
	].map((k) => b[idx(c, r + k)]), me);
	for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
		s += scoreWindow([
			0,
			1,
			2,
			3
		].map((k) => b[idx(c + k, r + k)]), me);
		s += scoreWindow([
			0,
			1,
			2,
			3
		].map((k) => b[idx(c + 3 - k, r + k)]), me);
	}
	return s;
}
var ORDER = [
	3,
	2,
	4,
	1,
	5,
	0,
	6
];
function negamax(b, depth, alpha, beta, turn, me) {
	const w = findWin(b);
	if (w) return w.seat === me ? 1e5 + depth : -1e5 - depth;
	if (b.every((x) => x !== null)) return 0;
	if (depth === 0) return evaluate$1(b, me);
	const maximizing = turn === me;
	let best = maximizing ? -1e400 : 1e400;
	for (const c of ORDER) {
		const r = drop(b, c);
		if (r < 0) continue;
		b[idx(c, r)] = turn;
		const v = negamax(b, depth - 1, alpha, beta, 1 - turn, me);
		b[idx(c, r)] = null;
		if (maximizing) {
			best = Math.max(best, v);
			alpha = Math.max(alpha, v);
		} else {
			best = Math.min(best, v);
			beta = Math.min(beta, v);
		}
		if (alpha >= beta) break;
	}
	return best;
}
function botMove$1(state, ctx) {
	const level = ctx.options.bot || "medium";
	const valid = ORDER.filter((c) => drop(state.board, c) >= 0);
	if (level === "easy" && ctx.rand() < .6) return ctx.pick(valid);
	const depth = level === "hard" ? 6 : 4;
	let best = valid[0];
	let bestV = -1e400;
	for (const c of valid) {
		const b = [...state.board];
		b[idx(c, drop(b, c))] = state.turn;
		const v = negamax(b, depth - 1, -1e400, 1e400, 1 - state.turn, state.turn);
		if (v > bestV) {
			bestV = v;
			best = c;
		}
	}
	return best;
}
function play(state, ctx, col) {
	const r = drop(state.board, col);
	assert(r >= 0, "That column is full");
	state.board[idx(col, r)] = state.turn;
	state.last = idx(col, r);
	state.moves++;
	const w = findWin(state.board);
	if (w || state.board.every((x) => x !== null)) {
		var _w$cells;
		state.over = true;
		state.winner = w ? w.seat : null;
		state.cells = (_w$cells = w === null || w === void 0 ? void 0 : w.cells) !== null && _w$cells !== void 0 ? _w$cells : null;
		state.tally[w ? w.seat : "draw"]++;
		finishSeats(ctx, state.seats, state.winner);
		return;
	}
	state.turn = 1 - state.turn;
	if (isBot(state.seats[state.turn])) ctx.schedule(500, {
		type: "bot",
		n: state.moves
	});
}
var connect4_default = {
	setup(ctx) {
		const state = {
			seats: makeSeats(ctx),
			board: Array(42).fill(null),
			turn: 0,
			moves: 0,
			over: false,
			winner: null,
			cells: null,
			last: null,
			tally: {
				0: 0,
				1: 0,
				draw: 0
			}
		};
		if (isBot(state.seats[0])) ctx.schedule(600, {
			type: "bot",
			n: 0
		});
		return state;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case "move":
				assert(!state.over, "Game over");
				assert(state.seats[state.turn] === a.playerId, "Not your turn");
				play(state, ctx, Math.max(0, Math.min(6, Number(a.col) | 0)));
				break;
			case "bot":
				if (state.over || !isBot(state.seats[state.turn]) || a.n !== state.moves) return;
				play(state, ctx, botMove$1(state, ctx));
				break;
			case "rematch":
				assert(state.over, "Finish this one first");
				Object.assign(state, {
					board: Array(42).fill(null),
					turn: 0,
					moves: 0,
					over: false,
					winner: null,
					cells: null,
					last: null
				});
				state.seats.reverse();
				state.tally = {
					0: state.tally[1],
					1: state.tally[0],
					draw: state.tally.draw
				};
				if (isBot(state.seats[0])) ctx.schedule(600, {
					type: "bot",
					n: 0
				});
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				finishSeats(ctx, state.seats, state.tally[0] === state.tally[1] ? null : state.tally[0] > state.tally[1] ? 0 : 1);
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		return {
			W,
			H,
			seats: state.seats,
			mySeat: state.seats.indexOf(me),
			board: state.board,
			turn: state.turn,
			last: state.last,
			over: state.over,
			winner: state.winner,
			cells: state.cells,
			tally: state.tally
		};
	}
};
// src/lib/games/engines/dots.js
function boxesClosed(state, kind, r, c) {
	const n = state.n;
	const done = [];
	const full = (br, bc) => state.h[br][bc] !== null && state.h[br + 1][bc] !== null && state.v[br][bc] !== null && state.v[br][bc + 1] !== null;
	const check = (br, bc) => {
		if (br >= 0 && bc >= 0 && br < n && bc < n && state.boxes[br][bc] === null && full(br, bc)) done.push([br, bc]);
	};
	if (kind === "h") {
		check(r - 1, c);
		check(r, c);
	} else {
		check(r, c - 1);
		check(r, c);
	}
	return done;
}
var dots_default = {
	setup(ctx) {
		const n = Math.max(3, Math.min(8, Number(ctx.options.size) || 5)) - 1;
		return {
			n,
			h: Array.from({ length: n + 1 }, () => Array(n).fill(null)),
			v: Array.from({ length: n }, () => Array(n + 1).fill(null)),
			boxes: Array.from({ length: n }, () => Array(n).fill(null)),
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			scores: zeroScores(ctx.players),
			last: null,
			over: false
		};
	},
	action(state, a, ctx) {
		const cur = state.order[state.turn];
		switch (a.type) {
			case "line": {
				assert(!state.over, "Game over");
				assert(a.playerId === cur, `It's ${nameOf(ctx, cur)}'s turn`);
				const kind = a.kind === "v" ? "v" : "h";
				const r = Number(a.r) | 0;
				const c = Number(a.c) | 0;
				const grid = state[kind];
				assert(grid[r] && grid[r][c] === null, "Pick an empty line");
				grid[r][c] = cur;
				state.last = {
					kind,
					r,
					c
				};
				const closed = boxesClosed(state, kind, r, c);
				for (const [br, bc] of closed) state.boxes[br][bc] = cur;
				state.scores[cur] += closed.length;
				if (state.boxes.every((row) => row.every((b) => b !== null))) {
					state.over = true;
					ctx.finish(ctx.players.map((p) => ({
						playerId: p.id,
						score: state.scores[p.id] || 0
					})));
				} else if (!closed.length) state.turn = nextTurn(state.order, state.turn, ctx);
				break;
			}
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.over = true;
				ctx.finish(ctx.players.map((p) => ({
					playerId: p.id,
					score: state.scores[p.id] || 0
				})));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state) {
		return {
			n: state.n,
			h: state.h,
			v: state.v,
			boxes: state.boxes,
			turn: state.order[state.turn],
			order: state.order,
			scores: state.scores,
			last: state.last,
			over: state.over
		};
	}
};
// src/lib/games/engines/checkers.js
function initial() {
	const b = Array(64).fill(null);
	for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
		if ((r + c) % 2 === 0) continue;
		if (r < 3) b[r * 8 + c] = {
			s: 1,
			k: false
		};
		if (r > 4) b[r * 8 + c] = {
			s: 0,
			k: false
		};
	}
	return b;
}
var dirsFor = (p) => p.k ? [
	[-1, -1],
	[-1, 1],
	[1, -1],
	[1, 1]
] : p.s === 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
var inb = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
function jumpsFrom(b, i) {
	const p = b[i];
	const r = Math.floor(i / 8);
	const c = i % 8;
	const out = [];
	for (const [dr, dc] of dirsFor(p)) {
		const mr = r + dr, mc = c + dc, tr = r + 2 * dr, tc = c + 2 * dc;
		if (!inb(tr, tc)) continue;
		const mid = b[mr * 8 + mc];
		if (mid && mid.s !== p.s && !b[tr * 8 + tc]) out.push({
			from: i,
			to: tr * 8 + tc,
			cap: mr * 8 + mc
		});
	}
	return out;
}
function stepsFrom(b, i) {
	const p = b[i];
	const r = Math.floor(i / 8);
	const c = i % 8;
	const out = [];
	for (const [dr, dc] of dirsFor(p)) {
		const tr = r + dr, tc = c + dc;
		if (inb(tr, tc) && !b[tr * 8 + tc]) out.push({
			from: i,
			to: tr * 8 + tc,
			cap: null
		});
	}
	return out;
}
function legalMoves(b, seat, chain = null) {
	if (chain !== null) return jumpsFrom(b, chain);
	const jumps = [];
	const steps = [];
	b.forEach((p, i) => {
		if (!p || p.s !== seat) return;
		jumps.push(...jumpsFrom(b, i));
		steps.push(...stepsFrom(b, i));
	});
	return jumps.length ? jumps : steps;
}
/** Applies a move. Returns true if the same piece must keep jumping. */
function apply(b, m) {
	const p = b[m.from];
	b[m.to] = p;
	b[m.from] = null;
	if (m.cap !== null) b[m.cap] = null;
	const row = Math.floor(m.to / 8);
	let crowned = false;
	if (!p.k && (p.s === 0 && row === 0 || p.s === 1 && row === 7)) {
		b[m.to] = {
			...p,
			k: true
		};
		crowned = true;
	}
	return m.cap !== null && !crowned && jumpsFrom(b, m.to).length > 0;
}
function material(b, seat) {
	let s = 0;
	b.forEach((p, i) => {
		if (!p) return;
		const row = Math.floor(i / 8);
		const adv = p.s === 0 ? 7 - row : row;
		const v = (p.k ? 1.7 : 1) + (p.k ? 0 : adv * .04);
		s += p.s === seat ? v : -v;
	});
	return s;
}
function botPick(state, ctx) {
	const seat = state.turn;
	const moves = legalMoves(state.board, seat, state.chain);
	if ((ctx.options.bot || "medium") === "easy" && ctx.rand() < .5) return ctx.pick(moves);
	let best = null;
	let bestV = -1e400;
	for (const m of moves) {
		const b = state.board.map((x) => x ? { ...x } : null);
		const more = apply(b, m);
		let v;
		if (more) v = material(b, seat) + .5;
		else {
			const replies = legalMoves(b, 1 - seat);
			if (!replies.length) v = 999;
			else {
				v = 1e400;
				for (const rp of replies) {
					const b2 = b.map((x) => x ? { ...x } : null);
					apply(b2, rp);
					v = Math.min(v, material(b2, seat));
				}
			}
		}
		v += ctx.rand() * .05;
		if (v > bestV) {
			bestV = v;
			best = m;
		}
	}
	return best;
}
function doMove(state, ctx, m) {
	const more = apply(state.board, m);
	state.last = m;
	state.moves++;
	if (more) state.chain = m.to;
	else {
		state.chain = null;
		state.turn = 1 - state.turn;
		if (!legalMoves(state.board, state.turn).length) {
			state.over = true;
			state.winner = 1 - state.turn;
			finishSeats(ctx, state.seats, state.winner);
			return;
		}
		if (state.moves > 300) {
			state.over = true;
			state.winner = null;
			finishSeats(ctx, state.seats, null);
			return;
		}
	}
	if (isBot(state.seats[state.turn])) ctx.schedule(more ? 450 : 700, {
		type: "bot",
		n: state.moves
	});
}
var checkers_default = {
	setup(ctx) {
		const state = {
			seats: makeSeats(ctx),
			board: initial(),
			turn: 0,
			chain: null,
			moves: 0,
			last: null,
			over: false,
			winner: null
		};
		if (isBot(state.seats[0])) ctx.schedule(800, {
			type: "bot",
			n: 0
		});
		return state;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case "move": {
				assert(!state.over, "Game over");
				assert(state.seats[state.turn] === a.playerId, "Not your turn");
				const legal = legalMoves(state.board, state.turn, state.chain);
				const m = legal.find((x) => x.from === Number(a.from) && x.to === Number(a.to));
				assert(m, legal.some((x) => x.cap !== null) ? "You must capture!" : "Illegal move");
				doMove(state, ctx, m);
				break;
			}
			case "bot": {
				if (state.over || !isBot(state.seats[state.turn]) || a.n !== state.moves) return;
				const m = botPick(state, ctx);
				if (m) doMove(state, ctx, m);
				break;
			}
			case "resign":
				assert(!state.over && state.seats.includes(a.playerId), "Not playing");
				state.over = true;
				state.winner = 1 - state.seats.indexOf(a.playerId);
				finishSeats(ctx, state.seats, state.winner);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.over = true;
				finishSeats(ctx, state.seats, null);
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		const mySeat = state.seats.indexOf(me);
		return {
			seats: state.seats,
			mySeat,
			board: state.board,
			turn: state.turn,
			chain: state.chain,
			legal: !state.over && mySeat === state.turn ? legalMoves(state.board, state.turn, state.chain) : [],
			last: state.last,
			counts: [0, 1].map((s) => state.board.filter((p) => (p === null || p === void 0 ? void 0 : p.s) === s).length),
			over: state.over,
			winner: state.winner
		};
	}
};
// src/lib/games/engines/ludo.js
var TRACK = 52;
var HOME = 56;
var SAFE = /* @__PURE__ */ new Set([
	0,
	8,
	13,
	21,
	26,
	34,
	39,
	47
]);
var COLORS = [
	"red",
	"green",
	"yellow",
	"blue"
];
var absOf = (seat, prog) => prog >= 0 && prog <= 50 ? (seat * 13 + prog) % TRACK : null;
function legal$1(state, seatIdx, die) {
	const out = [];
	state.tokens[seatIdx].forEach((p, t) => {
		if (p === HOME) return;
		if (p === -1) {
			if (die === 6) out.push(t);
			return;
		}
		if (p + die <= HOME) out.push(t);
	});
	return out;
}
function nextSeat(state, ctx) {
	const n = state.seats.length;
	for (let k = 1; k <= n; k++) {
		const i = (state.turn + k) % n;
		if (!state.finished.includes(i)) return i;
	}
	return state.turn;
}
var ludo_default = {
	setup(ctx) {
		const ids = ctx.shuffle(ctx.players.map((p) => p.id)).slice(0, 4);
		const colorIdx = ids.length === 2 ? [0, 2] : ids.map((_, i) => i);
		return {
			seats: ids.map((id, i) => ({
				id,
				color: COLORS[colorIdx[i]],
				c: colorIdx[i]
			})),
			tokens: ids.map(() => [
				-1,
				-1,
				-1,
				-1
			]),
			turn: 0,
			die: null,
			rolls: 0,
			sixes: 0,
			phase: "roll",
			movable: [],
			log: [],
			finished: [],
			over: false
		};
	},
	action(state, a, ctx) {
		const seat = state.seats[state.turn];
		const mine = a.playerId === seat.id || a.playerId === ctx.hostId && !ctx.players.some((p) => p.id === seat.id);
		const say = (m) => {
			state.log.unshift(m);
			state.log = state.log.slice(0, 6);
		};
		const endTurn = (again) => {
			state.phase = "roll";
			state.movable = [];
			if (!again) {
				state.sixes = 0;
				state.turn = nextSeat(state, ctx);
			}
		};
		switch (a.type) {
			case "roll": {
				assert(!state.over, "Game over");
				assert(mine, `It's ${nameOf(ctx, seat.id)}'s turn`);
				assert(state.phase === "roll", "Move a token first");
				const die = 1 + ctx.randInt(6);
				state.die = die;
				state.rolls++;
				if (die === 6) state.sixes++;
				if (state.sixes === 3) {
					say(`${nameOf(ctx, seat.id)} rolled three 6s — turn lost!`);
					endTurn(false);
					break;
				}
				const moves = legal$1(state, state.turn, die);
				if (!moves.length) {
					say(`${nameOf(ctx, seat.id)} rolled ${die} — no moves.`);
					endTurn(false);
				} else if (moves.length === 1 || new Set(moves.map((t) => state.tokens[state.turn][t])).size === 1) move(state, ctx, moves[0], say, endTurn);
				else {
					state.phase = "move";
					state.movable = moves;
				}
				break;
			}
			case "move":
				assert(state.phase === "move" && mine, "Not your move");
				assert(state.movable.includes(Number(a.token)), "That token cannot move");
				move(state, ctx, Number(a.token), say, endTurn);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.over = true;
				ctx.finish(ctx.players.map((p) => {
					const i = state.seats.findIndex((s) => s.id === p.id);
					const fin = state.finished.indexOf(i);
					return {
						playerId: p.id,
						score: fin >= 0 ? 1e3 - fin : i >= 0 ? state.tokens[i].reduce((s, x) => s + Math.max(0, x), 0) : 0
					};
				}));
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state) {
		return {
			seats: state.seats,
			tokens: state.tokens,
			turn: state.turn,
			die: state.die,
			rolls: state.rolls,
			phase: state.phase,
			movable: state.movable,
			log: state.log,
			finished: state.finished,
			over: state.over,
			safe: [...SAFE]
		};
	}
};
function move(state, ctx, t, say, endTurn) {
	const si = state.turn;
	const seat = state.seats[si];
	const die = state.die;
	const cur = state.tokens[si][t];
	const next = cur === -1 ? 0 : cur + die;
	state.tokens[si][t] = next;
	let captured = false;
	const abs = absOf(seat.c, next);
	if (abs !== null && !SAFE.has(abs)) state.seats.forEach((other, oi) => {
		if (oi === si) return;
		state.tokens[oi].forEach((p, ot) => {
			if (absOf(other.c, p) === abs) {
				state.tokens[oi][ot] = -1;
				captured = true;
				say(`💥 ${nameOf(ctx, seat.id)} sent ${nameOf(ctx, other.id)} back to the yard!`);
			}
		});
	});
	let reachedHome = false;
	if (next === HOME) {
		reachedHome = true;
		say(`🏠 ${nameOf(ctx, seat.id)} got a token home!`);
		if (state.tokens[si].every((p) => p === HOME)) {
			state.finished.push(si);
			say(`🏆 ${nameOf(ctx, seat.id)} finished #${state.finished.length}!`);
			if (state.finished.length >= state.seats.length - 1) {
				state.over = true;
				const order = [...state.finished, ...state.seats.map((_, i) => i).filter((i) => !state.finished.includes(i))];
				ctx.finish(ctx.players.map((p) => {
					const i = state.seats.findIndex((s) => s.id === p.id);
					return {
						playerId: p.id,
						score: i >= 0 ? state.seats.length - order.indexOf(i) : 0
					};
				}));
				return;
			}
			return endTurn(false);
		}
	}
	endTurn(die === 6 || captured || reachedHome);
}
// src/lib/games/engines/chess.js
var VAL = {
	p: 100,
	n: 320,
	b: 330,
	r: 500,
	q: 900,
	k: 0
};
var CENTER = (sq) => {
	const f = sq.charCodeAt(0) - 97;
	const r = Number(sq[1]) - 1;
	return 6 - (Math.abs(3.5 - f) + Math.abs(3.5 - r));
};
function evaluate(game, color) {
	let s = 0;
	const board = game.board();
	for (const row of board) for (const p of row) {
		if (!p) continue;
		let v = VAL[p.type];
		if (p.type === "n" || p.type === "b" || p.type === "p") v += CENTER(p.square) * (p.type === "p" ? 2 : 4);
		if (p.type === "p") v += (p.color === "w" ? Number(p.square[1]) - 2 : 7 - Number(p.square[1])) * 6;
		s += p.color === color ? v : -v;
	}
	return s;
}
function ordered(game) {
	return game.moves({ verbose: true }).sort((a, b) => (b.captured ? VAL[b.captured] - VAL[b.piece] / 10 : 0) - (a.captured ? VAL[a.captured] - VAL[a.piece] / 10 : 0) || (b.promotion ? 1 : 0) - (a.promotion ? 1 : 0));
}
function search(game, depth, alpha, beta, color) {
	if (game.isCheckmate()) return game.turn() === color ? -1e5 - depth : 1e5 + depth;
	if (game.isDraw() || game.isStalemate()) return 0;
	if (depth === 0) return evaluate(game, color);
	const maximizing = game.turn() === color;
	let best = maximizing ? -1e400 : 1e400;
	for (const m of ordered(game)) {
		game.move(m);
		const v = search(game, depth - 1, alpha, beta, color);
		game.undo();
		if (maximizing) {
			if (v > best) best = v;
			if (v > alpha) alpha = v;
		} else {
			if (v < best) best = v;
			if (v < beta) beta = v;
		}
		if (alpha >= beta) break;
	}
	return best;
}
function botMove(fen, level, rand = Math.random) {
	const game = new Chess(fen);
	const moves = ordered(game);
	if (!moves.length) return null;
	if (level === "easy") {
		const caps = moves.filter((m) => m.captured);
		return rand() < .5 && caps.length ? caps[0] : moves[Math.floor(rand() * moves.length)];
	}
	const depth = level === "hard" ? 3 : 2;
	const color = game.turn();
	let best = moves[0];
	let bestV = -1e400;
	for (const m of moves) {
		game.move(m);
		const v = search(game, depth - 1, -1e400, 1e400, color) + rand() * 8;
		game.undo();
		if (v > bestV) {
			bestV = v;
			best = m;
		}
	}
	return best;
}
function status(game) {
	if (game.isCheckmate()) return "checkmate";
	if (game.isStalemate()) return "stalemate";
	if (game.isThreefoldRepetition()) return "repetition";
	if (game.isInsufficientMaterial()) return "insufficient";
	if (game.isDraw()) return "draw";
	return game.inCheck() ? "check" : "play";
}
function afterMove(state, ctx, game) {
	state.fen = game.fen();
	state.history = game.history();
	state.status = status(game);
	if (game.isGameOver()) {
		state.over = true;
		state.winner = state.status === "checkmate" ? game.turn() === "w" ? 1 : 0 : null;
		finishSeats(ctx, state.seats, state.winner);
		return;
	}
	const seat = game.turn() === "w" ? 0 : 1;
	if (isBot(state.seats[seat])) ctx.schedule(500, {
		type: "bot",
		n: state.history.length
	});
}
var chess_default = {
	setup(ctx) {
		const state = {
			seats: makeSeats(ctx),
			fen: new Chess().fen(),
			pgnMoves: [],
			history: [],
			last: null,
			status: "play",
			over: false,
			winner: null,
			captured: {
				w: [],
				b: []
			}
		};
		if (isBot(state.seats[0])) ctx.schedule(700, {
			type: "bot",
			n: 0
		});
		return state;
	},
	action(state, a, ctx) {
		const game = new Chess();
		for (const m of state.pgnMoves) game.move(m);
		const seat = game.turn() === "w" ? 0 : 1;
		const record = (m) => {
			state.pgnMoves.push(m.lan);
			state.last = {
				from: m.from,
				to: m.to,
				san: m.san
			};
			if (m.captured) state.captured[m.color].push(m.captured);
		};
		switch (a.type) {
			case "move": {
				assert(!state.over, "Game over");
				assert(state.seats[seat] === a.playerId, "Not your turn");
				let m;
				try {
					m = game.move({
						from: String(a.from),
						to: String(a.to),
						promotion: [
							"q",
							"r",
							"b",
							"n"
						].includes(a.promotion) ? a.promotion : "q"
					});
				} catch {
					m = null;
				}
				assert(m, "Illegal move");
				record(m);
				afterMove(state, ctx, game);
				break;
			}
			case "bot": {
				if (state.over || !isBot(state.seats[seat]) || a.n !== state.history.length) return;
				const bm = botMove(game.fen(), ctx.options.bot || "medium", ctx.rand);
				if (!bm) return;
				record(game.move(bm));
				afterMove(state, ctx, game);
				break;
			}
			case "undo": {
				assert(!state.over, "Game over");
				assert(state.seats.some(isBot), "Undo is only available against the bot");
				const n = state.pgnMoves.length;
				const myIdx = state.seats.indexOf(a.playerId);
				assert(myIdx >= 0 && n >= 1, "Nothing to undo");
				const drop = n % 2 === 0 === (myIdx === 0) ? 2 : 1;
				state.pgnMoves = state.pgnMoves.slice(0, Math.max(0, n - drop));
				const g = new Chess();
				state.captured = {
					w: [],
					b: []
				};
				let last = null;
				for (const mv of state.pgnMoves) {
					const r = g.move(mv);
					if (r.captured) state.captured[r.color].push(r.captured);
					last = {
						from: r.from,
						to: r.to,
						san: r.san
					};
				}
				state.last = last;
				state.fen = g.fen();
				state.history = g.history();
				state.status = status(g);
				break;
			}
			case "resign":
				assert(!state.over && state.seats.includes(a.playerId), "Not playing");
				state.over = true;
				state.status = "resigned";
				state.winner = 1 - state.seats.indexOf(a.playerId);
				finishSeats(ctx, state.seats, state.winner);
				break;
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				state.over = true;
				finishSeats(ctx, state.seats, null);
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me, ctx) {
		return {
			seats: state.seats,
			mySeat: state.seats.indexOf(me),
			fen: state.fen,
			history: state.history,
			last: state.last,
			status: state.status,
			captured: state.captured,
			over: state.over,
			winner: state.winner,
			tutor: ctx.options.tutor !== false,
			vsBot: state.seats.some(isBot)
		};
	}
};
// src/lib/games/engines/pong.js
var TICK = 33;
var SIDES = [
	"bottom",
	"top",
	"left",
	"right"
];
var PADDLE = .22;
var SPEED0 = .55;
function serve(state, ctx) {
	const ang = (ctx.rand() * .6 + .2) * Math.PI;
	const dirSign = ctx.rand() < .5 ? 1 : -1;
	state.ball = {
		x: .5,
		y: .5,
		vx: Math.cos(ang) * SPEED0 * (ctx.rand() < .5 ? 1 : -1),
		vy: Math.sin(ang) * SPEED0 * dirSign
	};
	state.serveAt = ctx.now() + 1200;
}
var pong_default = {
	setup(ctx) {
		const used = ctx.players.length >= 3 ? 4 : 2;
		const ids = ctx.shuffle(ctx.players.map((p) => p.id));
		const lives = Number(ctx.options.lives) || 5;
		const state = {
			paddles: SIDES.slice(0, used).map((side, i) => {
				var _ids$i;
				return {
					side,
					id: (_ids$i = ids[i]) !== null && _ids$i !== void 0 ? _ids$i : `bot:${[
						"Bolt",
						"Pixel",
						"Glitch"
					][i % 3]}`,
					pos: .5,
					target: .5,
					lives,
					alive: true
				};
			}),
			ball: null,
			serveAt: 0,
			over: false,
			winner: null,
			last: ctx.now(),
			hits: 0,
			rally: 0,
			bestRally: 0,
			tickN: 0
		};
		serve(state, ctx);
		ctx.schedule(TICK, {
			type: "tick",
			n: 0
		});
		return state;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case "tick":
				if (state.over || a.n !== state.tickN) return;
				state.tickN++;
				step(state, ctx);
				if (!state.over) ctx.schedule(TICK, {
					type: "tick",
					n: state.tickN
				});
				break;
			case "paddle": {
				const p = state.paddles.find((x) => x.id === a.playerId);
				assert(p, "You are not playing");
				p.target = Math.max(PADDLE / 2, Math.min(1 - PADDLE / 2, Number(a.pos) || .5));
				return;
			}
			case "end":
				assert(a.playerId === ctx.hostId, "Host only");
				finish(state, ctx);
				break;
			default: throw new Error("Unknown action");
		}
	},
	view(state, me) {
		var _state$paddles$find$s, _state$paddles$find;
		return {
			paddles: state.paddles.map((p) => ({
				side: p.side,
				id: p.id,
				pos: Math.round(p.pos * 1e3) / 1e3,
				lives: p.lives,
				alive: p.alive
			})),
			ball: state.ball && state.now >= state.serveAt ? {
				x: Math.round(state.ball.x * 1e3) / 1e3,
				y: Math.round(state.ball.y * 1e3) / 1e3
			} : state.ball ? {
				x: .5,
				y: .5,
				waiting: true
			} : null,
			mySide: (_state$paddles$find$s = (_state$paddles$find = state.paddles.find((p) => p.id === me)) === null || _state$paddles$find === void 0 ? void 0 : _state$paddles$find.side) !== null && _state$paddles$find$s !== void 0 ? _state$paddles$find$s : null,
			over: state.over,
			winner: state.winner,
			rally: state.rally,
			bestRally: state.bestRally,
			paddleLen: PADDLE
		};
	}
};
function finish(state, ctx) {
	state.over = true;
	const alive = state.paddles.filter((p) => p.alive);
	state.winner = alive.length === 1 ? alive[0].id : null;
	ctx.finish(ctx.players.map((pl) => {
		const p = state.paddles.find((x) => x.id === pl.id);
		return {
			playerId: pl.id,
			score: p ? p.lives * 10 + (p.alive ? 100 : 0) : 0
		};
	}));
}
function step(state, ctx) {
	const now = ctx.now();
	const dt = Math.min(.08, (now - state.last) / 1e3);
	state.last = now;
	state.now = now;
	const b = state.ball;
	for (const p of state.paddles) {
		if (!p.alive) continue;
		if (p.id.startsWith("bot")) p.target = (p.side === "bottom" || p.side === "top" ? b.x : b.y) + Math.sin(now / 900 + p.side.length) * .06;
		const max = 1.25 * dt;
		p.pos += Math.max(-max, Math.min(max, p.target - p.pos));
		p.pos = Math.max(PADDLE / 2, Math.min(1 - PADDLE / 2, p.pos));
	}
	if (now < state.serveAt) return;
	b.x += b.vx * dt;
	b.y += b.vy * dt;
	const sideOf = (s) => state.paddles.find((p) => p.side === s);
	const bounce = (side, along) => {
		const p = sideOf(side);
		if (!p || !p.alive) return "wall";
		if (Math.abs(along - p.pos) <= .13) {
			state.rally++;
			state.bestRally = Math.max(state.bestRally, state.rally);
			return { off: (along - p.pos) / (PADDLE / 2) };
		}
		return p;
	};
	const hit = (side, along, axis) => {
		const r = bounce(side, along);
		const speedUp = 1.04;
		if (r === "wall") {
			if (axis === "y") b.vy = -b.vy;
			else b.vx = -b.vx;
		} else if (r.off !== void 0) {
			const speed = Math.min(1.6, Math.hypot(b.vx, b.vy) * speedUp);
			const angle = r.off * 1;
			if (side === "bottom") [b.vx, b.vy] = [Math.sin(angle) * speed, -Math.cos(angle) * speed];
			if (side === "top") [b.vx, b.vy] = [Math.sin(angle) * speed, Math.cos(angle) * speed];
			if (side === "left") [b.vx, b.vy] = [Math.cos(angle) * speed, Math.sin(angle) * speed];
			if (side === "right") [b.vx, b.vy] = [-Math.cos(angle) * speed, Math.sin(angle) * speed];
		} else {
			r.lives--;
			state.rally = 0;
			if (r.lives <= 0) r.alive = false;
			const alive = state.paddles.filter((p) => p.alive);
			const humansAlive = alive.filter((p) => !p.id.startsWith("bot"));
			if (alive.length <= 1 || !humansAlive.length) return finish(state, ctx);
			serve(state, ctx);
			return true;
		}
	};
	if (b.y >= 1) {
		b.y = 1;
		if (hit("bottom", b.x, "y") === true) return;
	} else if (b.y <= 0) {
		b.y = 0;
		if (hit("top", b.x, "y") === true) return;
	}
	if (state.over) return;
	if (b.x <= 0) {
		b.x = 0;
		hit("left", b.y, "x");
	} else if (b.x >= 1) {
		b.x = 1;
		hit("right", b.y, "x");
	}
}
// src/lib/games/content/imposter.js
var IMPOSTER_CATEGORIES = [
	{
		id: "food",
		name: "Food",
		emoji: "🍕",
		words: [
			"Pizza",
			"Sushi",
			"Tacos",
			"Pancakes",
			"Spaghetti",
			"Burger",
			"Ice cream",
			"Popcorn",
			"Curry",
			"Doughnut",
			"Salad",
			"Pineapple",
			"Chocolate",
			"Sandwich",
			"Soup",
			"Avocado",
			"Cheese",
			"Waffles",
			"Banana",
			"Fried chicken",
			"Jollof rice",
			"Croissant",
			"Hot dog",
			"Noodles"
		]
	},
	{
		id: "animals",
		name: "Animals",
		emoji: "🐾",
		words: [
			"Elephant",
			"Penguin",
			"Giraffe",
			"Shark",
			"Kangaroo",
			"Owl",
			"Octopus",
			"Lion",
			"Snail",
			"Dolphin",
			"Bat",
			"Panda",
			"Crocodile",
			"Parrot",
			"Spider",
			"Horse",
			"Bee",
			"Camel",
			"Flamingo",
			"Hedgehog",
			"Turtle",
			"Zebra",
			"Wolf",
			"Frog"
		]
	},
	{
		id: "places",
		name: "Places",
		emoji: "📍",
		words: [
			"Beach",
			"Airport",
			"Hospital",
			"Library",
			"Cinema",
			"Zoo",
			"Gym",
			"Supermarket",
			"Castle",
			"Desert",
			"Space station",
			"Farm",
			"School",
			"Museum",
			"Jungle",
			"Volcano",
			"Bakery",
			"Prison",
			"Stadium",
			"Theme park",
			"Church",
			"Submarine",
			"Igloo",
			"Train station"
		]
	},
	{
		id: "jobs",
		name: "Jobs",
		emoji: "💼",
		words: [
			"Doctor",
			"Firefighter",
			"Teacher",
			"Pilot",
			"Chef",
			"Astronaut",
			"Plumber",
			"Dentist",
			"Farmer",
			"Lawyer",
			"Magician",
			"Police officer",
			"Hairdresser",
			"Lifeguard",
			"Barista",
			"Builder",
			"Nurse",
			"DJ",
			"Judge",
			"Scientist",
			"Taxi driver",
			"Photographer",
			"Vet",
			"Mail carrier"
		]
	},
	{
		id: "home",
		name: "Around the house",
		emoji: "🏠",
		words: [
			"Fridge",
			"Toothbrush",
			"Sofa",
			"Pillow",
			"Microwave",
			"Mirror",
			"Remote control",
			"Umbrella",
			"Toaster",
			"Candle",
			"Bathtub",
			"Vacuum cleaner",
			"Washing machine",
			"Doorbell",
			"Lamp",
			"Kettle",
			"Bookshelf",
			"Alarm clock",
			"Curtains",
			"Hairdryer",
			"Iron",
			"Fork",
			"Blanket",
			"Keys"
		]
	},
	{
		id: "sports",
		name: "Sports & games",
		emoji: "⚽",
		words: [
			"Football",
			"Basketball",
			"Tennis",
			"Swimming",
			"Boxing",
			"Golf",
			"Skiing",
			"Chess",
			"Bowling",
			"Surfing",
			"Cricket",
			"Table tennis",
			"Darts",
			"Karate",
			"Cycling",
			"Volleyball",
			"Ice skating",
			"Rugby",
			"Archery",
			"Hide and seek",
			"Marathon",
			"Baseball",
			"Skateboarding",
			"Yoga"
		]
	},
	{
		id: "transport",
		name: "Getting around",
		emoji: "🚗",
		words: [
			"Bicycle",
			"Helicopter",
			"Submarine",
			"Hot air balloon",
			"Bus",
			"Rocket",
			"Motorbike",
			"Train",
			"Canoe",
			"Scooter",
			"Tractor",
			"Cruise ship",
			"Ambulance",
			"Skateboard",
			"Taxi",
			"Tram",
			"Jet ski",
			"Horse and cart",
			"Cable car",
			"Limousine",
			"Fire engine",
			"Sailboat",
			"Plane",
			"Tank"
		]
	},
	{
		id: "things",
		name: "Everyday things",
		emoji: "🎒",
		words: [
			"Backpack",
			"Sunglasses",
			"Wallet",
			"Phone charger",
			"Headphones",
			"Passport",
			"Watch",
			"Pen",
			"Scissors",
			"Balloon",
			"Camera",
			"Torch",
			"Calculator",
			"Ladder",
			"Sticky tape",
			"Map",
			"Gift",
			"Coin",
			"Ring",
			"Tissue",
			"Battery",
			"Hammer",
			"Envelope",
			"Candle"
		]
	},
	{
		id: "fun",
		name: "Party & fun",
		emoji: "🎉",
		words: [
			"Birthday cake",
			"Karaoke",
			"Fireworks",
			"Disco ball",
			"Piñata",
			"Board game",
			"Costume party",
			"Wedding",
			"Sleepover",
			"Barbecue",
			"Picnic",
			"Concert",
			"Magic trick",
			"Treasure hunt",
			"Snowball fight",
			"Road trip",
			"Camping",
			"Escape room",
			"Water park",
			"Talent show",
			"Movie night",
			"Bonfire",
			"Dance-off",
			"Pillow fight"
		]
	},
	{
		id: "nature",
		name: "Nature & weather",
		emoji: "🌦️",
		words: [
			"Rainbow",
			"Thunderstorm",
			"Waterfall",
			"Snowman",
			"Earthquake",
			"Sunset",
			"Mountain",
			"Tornado",
			"Cave",
			"Island",
			"Forest",
			"Fog",
			"River",
			"Glacier",
			"Moon",
			"Tide",
			"Flower",
			"Cactus",
			"Hailstorm",
			"Meteor",
			"Swamp",
			"Coral reef",
			"Lightning",
			"Autumn leaves"
		]
	}
];
var IMPOSTER_ADULT = [
	{
		id: "bar",
		name: "At the bar",
		emoji: "🍸",
		words: [
			"Tequila",
			"Margarita",
			"Mojito",
			"Bartender",
			"Last orders",
			"Happy hour",
			"Shot glass",
			"Beer pong",
			"Hangover",
			"Bouncer",
			"Cocktail umbrella",
			"Wine bottle",
			"Pub quiz",
			"Bar tab",
			"Jägerbomb",
			"Champagne",
			"Whiskey",
			"Ice bucket",
			"Designated driver",
			"Karaoke bar"
		]
	},
	{
		id: "dating",
		name: "Dating",
		emoji: "💘",
		words: [
			"First date",
			"Swipe right",
			"Ghosting",
			"Situationship",
			"Blind date",
			"Ex",
			"Pickup line",
			"Love bombing",
			"Red flag",
			"Wingman",
			"Speed dating",
			"Dinner for two",
			"Breakup text",
			"Rebound",
			"Crush",
			"Third wheel",
			"Dating app",
			"Meet the parents",
			"Valentine",
			"Friend zone"
		]
	},
	{
		id: "night",
		name: "Night out",
		emoji: "🪩",
		words: [
			"Nightclub",
			"Dance floor",
			"VIP area",
			"Afterparty",
			"Kebab shop",
			"Taxi queue",
			"Strobe light",
			"Guest list",
			"Cloakroom",
			"Lost phone",
			"DJ booth",
			"Pregame",
			"Walk of shame",
			"Bachelor party",
			"Hen party",
			"Vegas",
			"Casino",
			"Rooftop bar",
			"Bottle service",
			"Sunrise"
		]
	},
	{
		id: "spicy",
		name: "Spicy",
		emoji: "🌶️",
		words: [
			"Hickey",
			"Lingerie",
			"Skinny dipping",
			"Handcuffs",
			"Body shots",
			"Strip poker",
			"Massage oil",
			"Mistletoe",
			"Booty call",
			"Love bite",
			"Honeymoon",
			"Sexting",
			"Pole dancing",
			"Hot tub",
			"Morning after",
			"Seven minutes in heaven",
			"Spin the bottle",
			"Rose petals",
			"Silk sheets",
			"Walk-in wardrobe"
		]
	}
];
var IMPOSTER_BY_ID = Object.fromEntries([...IMPOSTER_CATEGORIES, ...IMPOSTER_ADULT].map((c) => [c.id, c]));
// src/lib/games/engines/imposter.js
var REVEAL_SECS = 90;
var VOTE_SECS = 60;
var GUESS_SECS = 40;
var present = (s, ctx) => s.order.filter((id) => isPlayer(ctx, id));
var clueSecs = (s) => s.mode === "type" ? 40 : 25;
function startRound(state, ctx) {
	var _ctx$config, _IMPOSTER_BY_ID$state;
	state.round++;
	const mixed = ((_ctx$config = ctx.config) === null || _ctx$config === void 0 ? void 0 : _ctx$config.pack) === "adult" ? IMPOSTER_ADULT : IMPOSTER_CATEGORIES;
	const pool = state.catId === "mixed" ? mixed : [(_IMPOSTER_BY_ID$state = IMPOSTER_BY_ID[state.catId]) !== null && _IMPOSTER_BY_ID$state !== void 0 ? _IMPOSTER_BY_ID$state : mixed[0]];
	let cat;
	let word;
	for (let tries = 0; tries < 30; tries++) {
		cat = ctx.pick(pool);
		word = ctx.pick(cat.words);
		if (!state.used.includes(word)) break;
	}
	state.used.push(word);
	state.cat = {
		id: cat.id,
		name: cat.name,
		emoji: cat.emoji
	};
	state.word = word;
	const ids = ctx.players.map((p) => p.id);
	const n = state.impCount === "auto" ? ids.length >= 8 ? 2 : 1 : Math.min(Number(state.impCount) || 1, Math.max(1, ids.length - 2));
	state.imposters = ctx.shuffle(ids).slice(0, n);
	let order = ctx.shuffle(ids);
	while (order.length > 1 && state.imposters.includes(order[0])) order = [...order.slice(1), order[0]];
	state.order = order;
	state.clues = Object.fromEntries(ids.map((id) => [id, []]));
	state.ready = {};
	state.votes = {};
	state.clueRound = 1;
	state.turnIdx = 0;
	state.outcome = null;
	setPhase(state, ctx, "reveal", REVEAL_SECS);
}
function beginClues(state, ctx) {
	state.clueRound = 1;
	state.turnIdx = -1;
	nextSpeaker(state, ctx);
}
function nextSpeaker(state, ctx) {
	const order = state.order;
	for (;;) {
		state.turnIdx++;
		if (state.turnIdx >= order.length) {
			if (state.clueRound >= state.clueRounds) return afterClues(state, ctx);
			state.clueRound++;
			state.turnIdx = 0;
		}
		if (isPlayer(ctx, order[state.turnIdx])) break;
	}
	setPhase(state, ctx, "clue", clueSecs(state));
}
function afterClues(state, ctx) {
	if (state.discuss > 0) setPhase(state, ctx, "discuss", state.discuss);
	else setPhase(state, ctx, "vote", VOTE_SECS);
}
function resolveVote(state, ctx) {
	const tally = {};
	for (const t of Object.values(state.votes)) tally[t] = (tally[t] || 0) + 1;
	const max = Math.max(0, ...Object.values(tally));
	const top = Object.keys(tally).filter((k) => tally[k] === max);
	const accused = top.length === 1 ? top[0] : null;
	state.outcome = {
		tally,
		accused,
		tie: top.length > 1 || max === 0
	};
	if (accused && state.imposters.includes(accused)) {
		state.outcome.caught = true;
		return setPhase(state, ctx, "guess", GUESS_SECS);
	}
	endRound(state, ctx, "imposter", accused ? `${nameOf(ctx, accused)} was innocent!` : "The vote was split — nobody was caught.");
}
function endRound(state, ctx, winner, why) {
	var _state$outcome;
	ctx.clearTimers();
	const o = (_state$outcome = state.outcome) !== null && _state$outcome !== void 0 ? _state$outcome : {
		tally: {},
		accused: null
	};
	o.winner = winner;
	o.why = why;
	o.word = state.word;
	o.imposters = state.imposters;
	const gained = {};
	for (const id of Object.keys(state.scores)) {
		const imp = state.imposters.includes(id);
		let g = 0;
		if (winner === "crew" && !imp) g += 2;
		if (winner === "imposter" && imp) g += 3;
		if (winner === "stolen" && imp) g += 2;
		if (!imp && state.imposters.includes(state.votes[id])) g += 1;
		if (g) {
			state.scores[id] += g;
			gained[id] = g;
		}
	}
	o.gained = gained;
	state.outcome = o;
	state.history.push({
		round: state.round,
		word: state.word,
		imposters: state.imposters,
		winner
	});
	state.phase = "result";
	state.deadline = 0;
	state.secs = 0;
}
function finishGame(state, ctx) {
	ctx.clearTimers();
	state.phase = "over";
	state.deadline = 0;
	ctx.finish(scoreList(state.scores).filter((s) => isPlayer(ctx, s.playerId)));
}
var imposter_default = {
	setup(ctx) {
		var _o$discuss;
		const o = ctx.options;
		const state = {
			catId: o.category || "mixed",
			impCount: o.imposters || "auto",
			mode: o.clueMode === "type" ? "type" : "say",
			clueRounds: Math.max(1, Math.min(3, Number(o.clueRounds) || 2)),
			discuss: Math.max(0, Math.min(300, Number((_o$discuss = o.discuss) !== null && _o$discuss !== void 0 ? _o$discuss : 60))),
			hint: o.hint !== false,
			totalRounds: Math.max(1, Math.min(10, Number(o.rounds) || 3)),
			round: 0,
			used: [],
			history: [],
			scores: zeroScores(ctx.players)
		};
		startRound(state, ctx);
		return state;
	},
	action(state, a, ctx) {
		const me = a.playerId;
		const speaker = state.order[state.turnIdx];
		if (isCurrentTimeout(state, a)) {
			if (state.phase === "reveal") beginClues(state, ctx);
			else if (state.phase === "clue") {
				var _state$clues$speaker;
				(_state$clues$speaker = state.clues[speaker]) === null || _state$clues$speaker === void 0 || _state$clues$speaker.push("…");
				nextSpeaker(state, ctx);
			} else if (state.phase === "discuss") setPhase(state, ctx, "vote", VOTE_SECS);
			else if (state.phase === "vote") resolveVote(state, ctx);
			else if (state.phase === "guess") endRound(state, ctx, "crew", `${nameOf(ctx, state.outcome.accused)} ran out of time to guess.`);
			return;
		}
		switch (a.type) {
			case "timeout": return;
			case "ready":
				assert(state.phase === "reveal", "Already started");
				state.ready[me] = true;
				if (present(state, ctx).every((id) => state.ready[id])) beginClues(state, ctx);
				return;
			case "clue": {
				assert(state.phase === "clue", "Not clue time");
				assert(me === speaker || me === ctx.hostId, `It's ${nameOf(ctx, speaker)}'s turn`);
				let text = clampText(a.text, 40);
				if (state.mode === "type") {
					assert(text, "Type a clue");
					if (!state.imposters.includes(speaker)) assert(!norm(text).includes(norm(state.word)), "Don't say the word!");
				} else text = text || "🗣️";
				state.clues[speaker].push(text);
				nextSpeaker(state, ctx);
				return;
			}
			case "vote":
				assert(state.phase === "vote" || state.phase === "discuss", "Not voting yet");
				assert(isPlayer(ctx, me), "Only players vote");
				assert(a.target !== me && isPlayer(ctx, a.target), "Pick someone else");
				if (state.phase === "discuss") setPhase(state, ctx, "vote", VOTE_SECS);
				state.votes[me] = a.target;
				if (present(state, ctx).every((id) => state.votes[id])) resolveVote(state, ctx);
				return;
			case "guess": {
				assert(state.phase === "guess", "Not guessing");
				const acc = state.outcome.accused;
				assert(me === acc || me === ctx.hostId, "Only the caught imposter guesses");
				const g = clampText(a.text, 40);
				assert(g, "Type a guess");
				state.outcome.guess = g;
				if (fuzzyMatch(g, state.word)) endRound(state, ctx, "stolen", `${nameOf(ctx, acc)} was caught… but guessed “${state.word}”!`);
				else endRound(state, ctx, "crew", `Caught! ${nameOf(ctx, acc)} guessed “${g}”.`);
				return;
			}
			case "skip":
				assert(me === ctx.hostId, "Host only");
				if (state.phase === "reveal") beginClues(state, ctx);
				else if (state.phase === "clue") {
					var _state$clues$speaker2;
					(_state$clues$speaker2 = state.clues[speaker]) === null || _state$clues$speaker2 === void 0 || _state$clues$speaker2.push("…");
					nextSpeaker(state, ctx);
				} else if (state.phase === "discuss") setPhase(state, ctx, "vote", VOTE_SECS);
				else if (state.phase === "vote") resolveVote(state, ctx);
				return;
			case "next":
				assert(me === ctx.hostId, "Host only");
				assert(state.phase === "result", "Round still going");
				if (state.round >= state.totalRounds) return finishGame(state, ctx);
				startRound(state, ctx);
				return;
			case "end":
				assert(me === ctx.hostId, "Host only");
				return finishGame(state, ctx);
			default: throw new Error("Unknown action");
		}
	},
	leave(state, playerId, ctx) {
		var _state$outcome3;
		if (state.phase === "over" || state.phase === "result") return;
		const left = ctx.players.filter((p) => p.id !== playerId);
		const stillHere = (id) => left.some((p) => p.id === id);
		if (!state.imposters.some(stillHere)) {
			var _state$outcome2;
			state.outcome = (_state$outcome2 = state.outcome) !== null && _state$outcome2 !== void 0 ? _state$outcome2 : {
				tally: {},
				accused: null
			};
			return endRound(state, {
				...ctx,
				players: left
			}, "crew", "The imposter left the game!");
		}
		const lctx = {
			...ctx,
			players: left
		};
		if (state.phase === "clue" && state.order[state.turnIdx] === playerId) nextSpeaker(state, lctx);
		else if (state.phase === "reveal" && state.order.filter(stillHere).every((id) => state.ready[id])) beginClues(state, lctx);
		else if (state.phase === "vote" && state.order.filter(stillHere).every((id) => state.votes[id])) resolveVote(state, lctx);
		else if (state.phase === "guess" && ((_state$outcome3 = state.outcome) === null || _state$outcome3 === void 0 ? void 0 : _state$outcome3.accused) === playerId) endRound(state, lctx, "crew", "The imposter left mid-guess!");
	},
	view(state, me) {
		var _state$votes$me, _state$outcome4;
		const amImp = !!me && state.imposters.includes(me);
		const reveal = state.phase === "result" || state.phase === "over";
		const isCrew = !!me && !amImp && state.order.includes(me);
		return {
			phase: state.phase,
			round: state.round,
			totalRounds: state.totalRounds,
			deadline: state.deadline,
			secs: state.secs,
			mode: state.mode,
			clueRound: state.clueRound,
			clueRounds: state.clueRounds,
			order: state.order,
			speaker: state.phase === "clue" ? state.order[state.turnIdx] : null,
			category: state.hint || isCrew || reveal ? state.cat : null,
			myWord: isCrew ? state.word : null,
			amImposter: amImp,
			partners: amImp ? state.imposters.filter((id) => id !== me) : [],
			imposterCount: state.imposters.length,
			clues: state.clues,
			ready: Object.keys(state.ready),
			voted: Object.keys(state.votes),
			myVote: me ? (_state$votes$me = state.votes[me]) !== null && _state$votes$me !== void 0 ? _state$votes$me : null : null,
			accused: state.phase === "guess" ? (_state$outcome4 = state.outcome) === null || _state$outcome4 === void 0 ? void 0 : _state$outcome4.accused : null,
			outcome: reveal ? {
				...state.outcome,
				votes: state.votes
			} : null,
			scores: state.scores,
			history: reveal ? state.history : state.history.map((h) => ({
				round: h.round,
				winner: h.winner
			}))
		};
	}
};
// src/lib/games/engines/dateplan.js
var stages = [
	["When", [
		"Tonight",
		"Tomorrow evening",
		"This weekend",
		"Pick a day together"
	]],
	["Dinner", [
		"Cook a new recipe",
		"Picnic for two",
		"Try a neighborhood restaurant",
		"Order our favorite takeout"
	]],
	["Activity", [
		"Sunset photo walk",
		"Board game showdown",
		"Movie and homemade popcorn",
		"Make a playlist for each other"
	]],
	["Dessert", [
		"Share an ice cream",
		"Bake cookies together",
		"Tea under the stars",
		"Skip dessert"
	]]
];
function mutualChoices(state, players, stage) {
	return stages[stage][1].filter((choice) => players.every((p) => {
		var _state$votes$p$id;
		return (_state$votes$p$id = state.votes[p.id]) === null || _state$votes$p$id === void 0 ? void 0 : _state$votes$p$id[stage].includes(choice);
	}));
}
var dateplan_default = {
	setup() {
		return {
			votes: {},
			ready: {},
			selected: {}
		};
	},
	action(state, a, ctx) {
		var _state$votes, _stages$a$stage;
		const id = a.playerId;
		assert(isPlayer(ctx, id), "Players only");
		const revealed = ctx.players.length === 2 && ctx.players.every((p) => state.ready[p.id]);
		if (a.type === "end") {
			assert(id === ctx.hostId && revealed, "Finish after the reveal");
			return ctx.finish(ctx.players.map((p) => ({
				playerId: p.id,
				score: 0
			})), { recap: "Your date is planned" });
		}
		if (a.type === "choose") {
			assert(revealed, "Lock both plans first");
			assert(Number.isInteger(a.stage) && stages[a.stage] && mutualChoices(state, ctx.players, a.stage).includes(a.choice), "Choose a shared pick");
			state.selected[a.stage] = a.choice;
			return;
		}
		assert(!revealed, "Plan revealed");
		const votes = (_state$votes = state.votes)[id] || (_state$votes[id] = stages.map(() => []));
		if (a.type === "edit") {
			delete state.ready[id];
			return;
		}
		assert(!state.ready[id], "Unlock your choices first");
		if (a.type === "ready") {
			assert(votes.every((group) => group.length), "Choose something for every part");
			state.ready[id] = true;
			return;
		}
		assert(a.type === "toggle" && Number.isInteger(a.stage) && ((_stages$a$stage = stages[a.stage]) === null || _stages$a$stage === void 0 ? void 0 : _stages$a$stage[1].includes(a.choice)), "Invalid choice");
		const group = votes[a.stage];
		votes[a.stage] = group.includes(a.choice) ? group.filter((x) => x !== a.choice) : [...group, a.choice];
	},
	view(state, me, ctx) {
		const ready = ctx.players.filter((p) => state.ready[p.id]).length;
		const plan = ready === 2 ? stages.map((_, i) => mutualChoices(state, ctx.players, i)) : null;
		return {
			stages,
			selected: plan === null || plan === void 0 ? void 0 : plan.map((choices, i) => {
				var _choices$;
				return choices.includes(state.selected[i]) ? state.selected[i] : (_choices$ = choices[0]) !== null && _choices$ !== void 0 ? _choices$ : null;
			}),
			mine: state.votes[me] || [],
			locked: !!state.ready[me],
			ready,
			plan
		};
	}
};
// src/lib/games/engines/_turnOrder.js
function removeSeat(state, id, direction = 1) {
	const index = state.order.indexOf(id);
	if (index < 0) return;
	const current = state.order[state.turn];
	state.order.splice(index, 1);
	if (current !== id) state.turn = state.order.indexOf(current);
	else if (state.order.length) state.turn = ((direction > 0 ? index : index - 1) + state.order.length) % state.order.length;
	else state.turn = 0;
}
// src/lib/games/engines/quests.js
var campaigns = {
	glass: [
		[
			"The bell beneath the lake",
			"The drowned bell rings once for each missing villager. A ferryman offers passage for a memory.",
			"Row through the reeds",
			"Trade a childhood song",
			"Read the ripples"
		],
		[
			"The upside-down archive",
			"Books roost like bats. The only map is folded into the wings of a paper owl.",
			"Climb the shelves",
			"Befriend the owl",
			"Unfold a decoy"
		],
		[
			"The dragon at the sluice",
			"A glass dragon plugs the floodgate with its tail. It fears its first flight.",
			"Lift the gate",
			"Teach it a lullaby",
			"Weave a wind spell"
		],
		[
			"The midnight bell",
			"The tower rises. Break the enchantment before the last toll turns the village to glass.",
			"Catch the clapper",
			"Call the missing home",
			"Reverse the rune"
		]
	],
	velvet: [
		[
			"The Velvet Vice",
			"A devil in a dinner jacket confiscates your shadows at the door of his scandalous midnight club.",
			"Crash the velvet rope",
			"Flirt past the bouncer",
			"Forge a VIP seal"
		],
		[
			"Dirty laundry",
			"An enchanted corset is blackmailing half the court. Its ledger is hidden in the coat check.",
			"Wrestle the coat rack",
			"Trade a filthy limerick",
			"Charm the hangers"
		],
		[
			"The boudoir mimic",
			"A four-poster bed bares its fangs and demands gossip as rent.",
			"Pin its tassels",
			"Roast its last lover",
			"Hex its silk sheets"
		],
		[
			"Last call in hell",
			"The hostess holds your shadows in her champagne flute. The house band strikes its last chord.",
			"Swing from the chandelier",
			"Seduce the spotlight",
			"Enchant the bubbles"
		]
	]
};
var quests_default = {
	setup(ctx) {
		return {
			order: ctx.players.map((p) => p.id),
			turn: 0,
			step: 0,
			wins: 0,
			log: [],
			done: false,
			role: {}
		};
	},
	leave(s, id) {
		removeSeat(s, id);
		delete s.role[id];
	},
	action(s, a, ctx) {
		var _s$role$id;
		const id = a.playerId;
		assert(s.order.includes(id), "Players only");
		if (a.type === "finish") {
			assert(s.done && id === ctx.hostId, "Host finishes the campaign");
			return ctx.finish(s.order.map((playerId) => ({
				playerId,
				score: s.wins
			})));
		}
		assert(!s.done && id === s.order[s.turn], "Wait for your turn");
		const choices = campaigns[ctx.config.campaign][s.step];
		assert(a.type === "roll" && Number.isInteger(a.pick) && a.pick >= 0 && a.pick < 3, "Choose an approach");
		const role = (_s$role$id = s.role[id]) !== null && _s$role$id !== void 0 ? _s$role$id : a.role;
		assert([
			0,
			1,
			2
		].includes(role), "Choose a class");
		s.role[id] = role;
		const die = 1 + ctx.randInt(20), bonus = role === a.pick ? 5 : 1, target = 10 + s.step;
		const pass = die + bonus >= target;
		s.log.push({
			id,
			choice: choices[a.pick + 2],
			die,
			bonus,
			target,
			pass
		});
		if (pass) s.wins++;
		s.step++;
		s.done = s.step === campaigns[ctx.config.campaign].length;
		s.turn = nextTurn(s.order, s.turn, ctx);
	},
	view(s, me, ctx) {
		const velvet = ctx.config.campaign === "velvet";
		return {
			actor: s.done ? null : s.order[s.turn],
			role: s.role[me],
			scene: campaigns[ctx.config.campaign][s.step],
			log: s.log,
			wins: s.wins,
			done: s.done,
			ending: s.done ? s.wins >= 3 ? velvet ? "You steal back your shadows and the devil picks up your tab." : "The bell falls silent. The villagers return on the wings of a glass dragon." : velvet ? "You escape at dawn. Your shadows stay behind to headline the cabaret." : "The village survives, but the glass dragon carries the tower away in its claws." : ""
		};
	}
};
// src/lib/games/engines/ocho.js
var colors = [
	"Ruby",
	"Gold",
	"Jade",
	"Sky"
];
var ranks = [
	...Array.from({ length: 10 }, (_, i) => String(i)),
	"Skip",
	"Reverse",
	"+2"
];
var legal = (card, state) => card.color === "Wild" || card.color === state.color || card.rank === state.top.rank;
function take(s, ctx, id, count) {
	const before = s.hands[id].length;
	for (let i = 0; i < count; i++) {
		if (!s.stock.length) s.stock = ctx.shuffle(s.discard.splice(0));
		if (!s.stock.length) break;
		s.hands[id].push(s.stock.pop());
	}
	return s.hands[id].length - before;
}
function advance(s) {
	s.turn = (s.turn + s.dir + s.order.length) % s.order.length;
}
// src/lib/games/engines/index.js
var ENGINES = {
	quests: quests_default,
	ocho: {
		setup(ctx) {
			const cards = colors.flatMap((color) => ranks.flatMap((rank) => Array.from({ length: rank === "0" ? 1 : 2 }, () => ({
				color,
				rank
			}))));
			for (let i = 0; i < 4; i++) cards.push({
				color: "Wild",
				rank: "Wild"
			});
			const order = ctx.shuffle(ctx.players.map((p) => p.id));
			const stock = ctx.shuffle(cards);
			const top = stock.splice(stock.findIndex((card) => /^\d$/.test(card.rank)), 1)[0];
			const s = {
				stock,
				top,
				color: top.color,
				order,
				hands: {},
				turn: 0,
				dir: 1,
				discard: [],
				over: false
			};
			for (const id of order) {
				s.hands[id] = [];
				take(s, ctx, id, 7);
			}
			return s;
		},
		leave(s, id, ctx) {
			if (s.over || !s.hands[id]) return;
			s.discard.push(...s.hands[id]);
			delete s.hands[id];
			removeSeat(s, id, s.dir);
			if (s.order.length === 1) {
				s.over = true;
				ctx.finish([{
					playerId: s.order[0],
					score: 1
				}]);
			}
		},
		action(s, a, ctx) {
			assert(!s.over && a.playerId === s.order[s.turn], "Wait for your turn");
			const player = nameOf(ctx, a.playerId);
			if (a.type === "draw") {
				s.lastMove = take(s, ctx, a.playerId, 1) ? player + " drew one and passed." : player + " passed. The pile is empty.";
				advance(s);
				return;
			}
			const hand = s.hands[a.playerId];
			const card = hand[a.index];
			assert(a.type === "play" && Number.isInteger(a.index) && card && legal(card, s), "Choose a matching card");
			if (card.color === "Wild") assert(colors.includes(a.color), "Choose a color");
			hand.splice(a.index, 1);
			s.discard.push(s.top);
			s.top = card;
			s.color = card.color === "Wild" ? a.color : card.color;
			if (!hand.length) {
				s.over = true;
				return ctx.finish(s.order.map((id) => ({
					playerId: id,
					score: id === a.playerId ? 1 : 0
				})));
			}
			if (card.rank === "Reverse") s.dir *= -1;
			advance(s);
			const next = s.order[s.turn];
			s.lastMove = player + " played " + card.color + " " + card.rank + ".";
			if (card.rank === "Wild") s.lastMove = player + " called " + s.color + " with a wild.";
			if (card.rank === "Reverse") s.lastMove = player + " reversed the direction of play.";
			if (card.rank === "Skip") s.lastMove = player + " skipped " + nameOf(ctx, next) + ".";
			if (card.rank === "+2") {
				const drawn = take(s, ctx, next, 2);
				s.lastMove = nameOf(ctx, next) + " drew " + drawn + " and missed a turn.";
			}
			if (card.rank === "+2" || card.rank === "Skip" || card.rank === "Reverse" && s.order.length === 2) advance(s);
		},
		view(s, me) {
			return {
				actor: s.over ? null : s.order[s.turn],
				lastMove: s.lastMove,
				top: s.top,
				color: s.color,
				colors,
				hand: (s.hands[me] || []).map((c) => ({
					...c,
					legal: legal(c, s)
				})),
				counts: s.order.map((id) => ({
					id,
					count: s.hands[id].length
				}))
			};
		}
	},
	dateplan: dateplan_default,
	deck: deck_default,
	royal: royal_default,
	cards: cards_default,
	pyramid: pyramid_default,
	dice: dice_default,
	pathboard: pathboard_default,
	quiz: quiz_default,
	bluff: bluff_default,
	write: write_default,
	twotruths: twotruths_default,
	hottakes: hottakes_default,
	spectrum: spectrum_default,
	debate: debate_default,
	categories: categories_default,
	survey: survey_default,
	howwell: howwell_default,
	selfquiz: selfquiz_default,
	paranoia: paranoia_default,
	spy: spy_default,
	werewolf: werewolf_default,
	undercover: undercover_default,
	cluegrid: cluegrid_default,
	describe: describe_default,
	draw: draw_default,
	telephone: telephone_default,
	match: match_default,
	fantasy: fantasy_default,
	storychain: storychain_default,
	escape: escape_default,
	reaction: reaction_default,
	auction: auction_default,
	bingo: bingo_default,
	memory: memory_default,
	typing: typing_default,
	tictactoe: tictactoe_default,
	connect4: connect4_default,
	dots: dots_default,
	checkers: checkers_default,
	ludo: ludo_default,
	chess: chess_default,
	pong: pong_default,
	imposter: imposter_default
};
// src/lib/server/realtime.js
var _globalThis;
var _globalThis$__gjlRoom;
var CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
Number(process.env.HOST_GRACE_MS || 45e3);
path.join(process.env.DATA_DIR || path.resolve("data"), "rooms.bin");
/** @type {Map<string, any>} */
var rooms = (_globalThis$__gjlRoom = (_globalThis = globalThis).__gjlRooms) !== null && _globalThis$__gjlRoom !== void 0 ? _globalThis$__gjlRoom : _globalThis.__gjlRooms = /* @__PURE__ */ new Map();
function roomStats() {
	return {
		rooms: rooms.size,
		players: [...rooms.values()].reduce((n, r) => n + r.players.filter((p) => p.connected).length, 0)
	};
}
function openRooms(user) {
	const result = [];
	for (const r of rooms.values()) {
		if (!r.listed || r.status !== "lobby" || !r.players.some((p) => p.id === r.hostId && p.connected)) continue;
		const game = entryFor(r);
		if (!["family", "teen"].includes(game.rating) || !canAccess(game.rating, user, null)) continue;
		const count = r.players.filter((p) => !p.spectator).length;
		if (count < game.players[1]) result.push({
			code: r.code,
			gameId: game.id,
			count
		});
	}
	return result.reverse().slice(0, 60);
}
/** Open a lobby hosted by `user` (a users-table row). They take over as host when they open the link. */
function createRoomForUser(user, gameId, options = {}, teams = 0) {
	const entry = CATALOG_BY_ID[gameId];
	if (!entry || entry.kind !== "room") throw new Error(`Unknown multiplayer game: ${gameId}`);
	if (entry.rating === "intimate") throw new Error("Intimate games are PIN-locked: open them on the site instead");
	if (isAdultRating(entry.rating) && !user.adult_ok) throw new Error("18+ games are switched off for this account");
	const code = newCode();
	const room = {
		code,
		gameId,
		hostId: `u${user.id}`,
		status: "lobby",
		players: [],
		watchers: /* @__PURE__ */ new Set(),
		options: sanitizeOptions(entry, options),
		state: null,
		timers: /* @__PURE__ */ new Set(),
		results: null,
		teamCount: 0,
		teamResults: null,
		playlist: [],
		createdAt: Date.now(),
		lastActive: Date.now()
	};
	if (teams && supportsTeams(entry) && TEAM_COUNTS.includes(teams)) room.teamCount = teams;
	rooms.set(code, room);
	const p = addPlayer(room, {
		id: `u${user.id}`,
		userId: user.id,
		name: user.display_name,
		avatar: user.avatar,
		color: user.color,
		isGuest: false,
		user
	});
	p.connected = false;
	return code;
}
/** A plain summary of a room for AI apps (no secret game state). */
function roomSummary(code) {
	var _host$name, _room$results$map, _room$results, _room$teamResults$map, _room$teamResults;
	const room = rooms.get(String(code || "").toUpperCase());
	if (!room) return null;
	const entry = CATALOG_BY_ID[room.gameId];
	const host = room.players.find((p) => p.id === room.hostId);
	return {
		code: room.code,
		game: {
			id: entry.id,
			name: entry.name,
			emoji: entry.emoji,
			players: entry.players
		},
		status: room.results ? "finished" : room.status,
		host: (_host$name = host === null || host === void 0 ? void 0 : host.name) !== null && _host$name !== void 0 ? _host$name : null,
		teams: teamsOn(room),
		players: room.players.map((p) => {
			var _p$team, _room$players$find$na, _room$players$find;
			return {
				name: p.name,
				avatar: p.avatar,
				here: p.connected,
				watching: !!p.spectator,
				team: (_p$team = p.team) !== null && _p$team !== void 0 ? _p$team : null,
				sharesDeviceWith: p.ownerId ? (_room$players$find$na = (_room$players$find = room.players.find((o) => o.id === p.ownerId)) === null || _room$players$find === void 0 ? void 0 : _room$players$find.name) !== null && _room$players$find$na !== void 0 ? _room$players$find$na : null : null
			};
		}),
		tvWatching: room.watchers.size,
		results: (_room$results$map = (_room$results = room.results) === null || _room$results === void 0 ? void 0 : _room$results.map((r) => {
			var _r$team;
			return {
				rank: r.rank,
				name: r.name,
				score: r.score,
				team: (_r$team = r.team) !== null && _r$team !== void 0 ? _r$team : null
			};
		})) !== null && _room$results$map !== void 0 ? _room$results$map : null,
		teamResults: room.results ? (_room$teamResults$map = (_room$teamResults = room.teamResults) === null || _room$teamResults === void 0 ? void 0 : _room$teamResults.map((t) => ({
			rank: t.rank,
			team: t.name,
			score: t.score
		}))) !== null && _room$teamResults$map !== void 0 ? _room$teamResults$map : null : null,
		gameNight: (() => {
			const n = nightView(room.night, room.players);
			return n && {
				gamesPlayed: n.games,
				standings: n.standings.map((s) => ({
					rank: s.rank,
					name: s.name,
					points: s.points,
					wins: s.wins,
					played: s.played,
					stillHere: s.here
				})),
				recentGames: n.history.map((g) => {
					var _CATALOG_BY_ID$g$game, _CATALOG_BY_ID$g$game2;
					return {
						game: (_CATALOG_BY_ID$g$game = (_CATALOG_BY_ID$g$game2 = CATALOG_BY_ID[g.gameId]) === null || _CATALOG_BY_ID$g$game2 === void 0 ? void 0 : _CATALOG_BY_ID$g$game2.name) !== null && _CATALOG_BY_ID$g$game !== void 0 ? _CATALOG_BY_ID$g$game : g.gameId,
						winners: g.winners.map((id) => {
							var _n$standings$find$nam, _n$standings$find;
							return (_n$standings$find$nam = (_n$standings$find = n.standings.find((s) => s.id === id)) === null || _n$standings$find === void 0 ? void 0 : _n$standings$find.name) !== null && _n$standings$find$nam !== void 0 ? _n$standings$find$nam : "?";
						})
					};
				})
			};
		})(),
		ageMinutes: Math.round((Date.now() - room.createdAt) / 6e4)
	};
}
/** Every live room, newest first. */
function listRoomSummaries() {
	return [...rooms.values()].sort((a, b) => b.createdAt - a.createdAt).map((r) => roomSummary(r.code));
}
function newCode() {
	for (let i = 0; i < 1e3; i++) {
		let c = "";
		for (let j = 0; j < 4; j++) c += CODE_ALPHABET[crypto.randomInt(24)];
		if (!rooms.has(c)) return c;
	}
	throw new Error("No room codes available");
}
function uniqueName(room, name, selfId) {
	let base = name || "Player";
	let candidate = base;
	let i = 2;
	while (room.players.some((p) => p.id !== selfId && p.name.toLowerCase() === candidate.toLowerCase())) candidate = `${base} ${i++}`;
	return candidate;
}
var publicPlayer = (p) => {
	var _p$ownerId, _p$team2;
	return {
		id: p.id,
		name: p.name,
		avatar: p.avatar,
		color: p.color,
		connected: p.connected,
		isGuest: p.isGuest,
		ageOk: p.ageOk,
		spectator: p.spectator,
		ownerId: (_p$ownerId = p.ownerId) !== null && _p$ownerId !== void 0 ? _p$ownerId : null,
		team: (_p$team2 = p.team) !== null && _p$team2 !== void 0 ? _p$team2 : null
	};
};
/** Number of teams in effect for the current game (0 = everyone for themselves). */
var teamsOn = (room) => supportsTeams(CATALOG_BY_ID[room.gameId]) ? room.teamCount || 0 : 0;
var teamMap = (room) => Object.fromEntries(room.players.filter((p) => p.team != null).map((p) => [p.id, p.team]));
function seatInTeam(room, p) {
	if (room.teamCount && !p.spectator && p.team == null) p.team = smallestTeam(teamMap(room), room.teamCount);
}
function entryFor(room) {
	return CATALOG_BY_ID[room.gameId];
}
function engineFor(room) {
	return ENGINES[entryFor(room).engine];
}
var isAdultRating = (r) => r === "adult" || r === "intimate";
function makeCtx(room, hostAs = null) {
	const entry = entryFor(room);
	const host = room.players.find((p) => p.id === room.hostId);
	return {
		code: room.code,
		gameId: room.gameId,
		config: entry.config || {},
		options: room.options,
		hostId: hostAs !== null && hostAs !== void 0 ? hostAs : room.hostId,
		players: room.players.filter((p) => !p.spectator).map(publicPlayer),
		now: () => Date.now(),
		rand: () => Math.random(),
		randInt: (n) => crypto.randomInt(n),
		shuffle(arr) {
			const a = [...arr];
			for (let i = a.length - 1; i > 0; i--) {
				const j = crypto.randomInt(i + 1);
				[a[i], a[j]] = [a[j], a[i]];
			}
			return a;
		},
		pick(arr) {
			return arr[crypto.randomInt(arr.length)];
		},
		/** Questions/cards for a new game: unseen first, then least recently seen (see freshness.js). */
		fresh(pool, items, markN = 0) {
			return freshOrder(pool, items, markN, this.shuffle);
		},
		/** Remember a card as shown, so the next game serves something else. */
		seen(pool, items) {
			markSeen(pool, items);
		},
		/** Dispatch `action` as a system action after `ms`. Returns a timer id. */
		schedule(ms, action) {
			if (!room.timers.size) room.pending = /* @__PURE__ */ new Map();
			const id = setTimeout(() => {
				var _room$pending;
				room.timers.delete(id);
				(_room$pending = room.pending) === null || _room$pending === void 0 || _room$pending.delete(id);
				dispatch(room, {
					...action,
					playerId: "system"
				});
			}, ms);
			room.timers.add(id);
			room.pending.set(id, {
				at: Date.now() + ms,
				action
			});
			return id;
		},
		clearTimers() {
			for (const t of room.timers) clearTimeout(t);
			room.timers.clear();
		},
		/** Run a promise and dispatch {type, result} or {type, error} when it settles. */
		async(promise, type, extra = {}) {
			var _room$waiting;
			const wait = {
				type,
				extra,
				state: room.state
			};
			((_room$waiting = room.waiting) !== null && _room$waiting !== void 0 ? _room$waiting : room.waiting = /* @__PURE__ */ new Set()).add(wait);
			Promise.resolve(promise).finally(() => room.waiting.delete(wait)).then((result) => dispatch(room, {
				type,
				result,
				...extra,
				playerId: "system"
			})).catch((err) => {
				console.warn(`[room ${room.code}] async ${type} failed:`, (err === null || err === void 0 ? void 0 : err.message) || err);
				dispatch(room, {
					type,
					error: aiErrorMessage(err),
					...extra,
					playerId: "system"
				});
			});
		},
		ai: {
			enabled: aiEnabled(),
			text: (opts) => {
				var _host$userId;
				return aiStream({
					...opts,
					userId: (_host$userId = host === null || host === void 0 ? void 0 : host.userId) !== null && _host$userId !== void 0 ? _host$userId : null
				});
			},
			json: (opts) => {
				var _host$userId2;
				return aiJSON({
					...opts,
					userId: (_host$userId2 = host === null || host === void 0 ? void 0 : host.userId) !== null && _host$userId2 !== void 0 ? _host$userId2 : null
				});
			}
		},
		custom: (id) => {
			const c = getCustom(Number(id));
			return c && (c.shared || c.owner_id === (host === null || host === void 0 ? void 0 : host.userId)) ? c : null;
		},
		customList: (kind) => listCustom(kind, host === null || host === void 0 ? void 0 : host.userId),
		/**
		* Record final standings: [{playerId, score}] (higher is better).
		* Games nobody can win (talking, matching…) pass `recap`, a one-line summary: no podium, and
		* nothing goes on the leaderboard. The same happens when a game ends with everyone on 0.
		*/
		finish(scores, { recap = null } = {}) {
			var _room$night;
			const noContest = !!recap || scores.length > 1 && scores.every((s) => !Number(s.score));
			room.recap = noContest ? { text: recap !== null && recap !== void 0 ? recap : "Nobody scored, so no winner this time" } : null;
			const sorted = [...scores].sort((a, b) => b.score - a.score);
			let rank = 0;
			let last = null;
			room.results = sorted.map((s, i) => {
				var _p$name, _p$team3;
				if (s.score !== last) rank = i + 1;
				last = s.score;
				const p = room.players.find((pl) => pl.id === s.playerId);
				return {
					playerId: s.playerId,
					name: (_p$name = p === null || p === void 0 ? void 0 : p.name) !== null && _p$name !== void 0 ? _p$name : "?",
					avatar: p === null || p === void 0 ? void 0 : p.avatar,
					score: s.score,
					rank: noContest ? 0 : rank,
					userId: p === null || p === void 0 ? void 0 : p.userId,
					team: (_p$team3 = p === null || p === void 0 ? void 0 : p.team) !== null && _p$team3 !== void 0 ? _p$team3 : null
				};
			});
			const nTeams = teamsOn(room);
			room.teamResults = nTeams && !noContest ? teamStandings(room.results, teamMap(room), nTeams) : null;
			(_room$night = room.night) !== null && _room$night !== void 0 || (room.night = newNight());
			if (room.state && room.nightCounted === room.state) undoLast(room.night);
			room.nightCounted = noContest ? null : room.state;
			if (noContest) return;
			addGame(room.night, room.gameId, room.results);
			try {
				recordResults(room.gameId, room.code, room.results);
			} catch (e) {
				console.warn("recordResults failed", e);
			}
		},
		broadcast: () => broadcast(room)
	};
}
function dispatch(room, action, hostAs = null) {
	if (room.status !== "playing" || !room.state) return;
	const engine = engineFor(room);
	try {
		engine.action(room.state, action, makeCtx(room, hostAs));
	} catch (err) {
		if (action.playerId === "system") console.error(`[room ${room.code}] system action error`, err);
		else throw err;
	} finally {
		room.lastActive = Date.now();
		broadcast(room);
	}
}
var io = null;
function payloadFor(room, viewerId, ctx) {
	var _room$recap, _room$teamResults2;
	const engine = engineFor(room);
	let view = null;
	if (room.status === "playing" && room.state) try {
		view = engine.view(room.state, viewerId, ctx);
	} catch (err) {
		console.error(`[room ${room.code}] view error`, err);
		view = { error: "View failed" };
	}
	return {
		code: room.code,
		gameId: room.gameId,
		status: room.status,
		listed: !!room.listed,
		hostId: room.hostId,
		me: viewerId,
		players: room.players.map(publicPlayer),
		options: room.options,
		rating: entryFor(room).rating,
		results: room.results,
		recap: room.results ? (_room$recap = room.recap) !== null && _room$recap !== void 0 ? _room$recap : null : null,
		teamCount: teamsOn(room),
		teamResults: room.results ? (_room$teamResults2 = room.teamResults) !== null && _room$teamResults2 !== void 0 ? _room$teamResults2 : null : null,
		playlist: room.playlist,
		night: nightView(room.night, room.players),
		now: Date.now(),
		view
	};
}
function broadcast(room) {
	if (!io) return;
	const ctx = makeCtx(room);
	for (const p of room.players) {
		if (!p.connected) continue;
		const data = payloadFor(room, p.id, ctx);
		for (const sid of p.sockets) io.to(sid).emit("room:update", data);
	}
	if (room.watchers.size) {
		const data = payloadFor(room, null, ctx);
		for (const sid of room.watchers) io.to(sid).emit("room:update", data);
	}
}
function defaultOptions(entry) {
	const o = {};
	for (const opt of entry.options || []) o[opt.key] = opt.default;
	return o;
}
function sanitizeOptions(entry, input) {
	const out = defaultOptions(entry);
	if (!input || typeof input !== "object") return out;
	for (const opt of entry.options || []) {
		var _opt$min, _opt$max, _opt$maxLength;
		const v = input[opt.key];
		if (v === void 0) continue;
		if (opt.type === "select" && opt.choices.some((c) => c.value === v)) out[opt.key] = v;
		else if (opt.type === "number" && Number.isFinite(Number(v))) out[opt.key] = Math.max((_opt$min = opt.min) !== null && _opt$min !== void 0 ? _opt$min : -1e400, Math.min((_opt$max = opt.max) !== null && _opt$max !== void 0 ? _opt$max : 1e400, Number(v)));
		else if (opt.type === "toggle") out[opt.key] = !!v;
		else if (opt.type === "text" && typeof v === "string") out[opt.key] = v.slice(0, (_opt$maxLength = opt.maxLength) !== null && _opt$maxLength !== void 0 ? _opt$maxLength : 4e3);
		else if (opt.type === "custom" && (typeof v === "string" || typeof v === "number")) out[opt.key] = v === "" ? "" : String(v);
	}
	return out;
}
function addPlayer(room, ident, { asSpectator = false } = {}) {
	let p = room.players.find((pl) => pl.id === ident.id);
	if (!p) {
		var _ident$user;
		p = {
			id: ident.id,
			userId: ident.userId,
			name: uniqueName(room, ident.name, ident.id),
			avatar: ident.avatar,
			color: ident.color,
			isGuest: ident.isGuest,
			ageOk: !ident.isGuest && !!((_ident$user = ident.user) === null || _ident$user === void 0 ? void 0 : _ident$user.adult_ok),
			connected: true,
			spectator: asSpectator,
			sockets: /* @__PURE__ */ new Set(),
			leftAt: 0
		};
		room.players.push(p);
		seatInTeam(room, p);
		if (room.status === "playing" && !asSpectator) {
			const engine = engineFor(room);
			if (engine.join) engine.join(room.state, publicPlayer(p), makeCtx(room));
			else p.spectator = true;
		}
	}
	return p;
}
export { roomSummary as a, roomStats as i, listRoomSummaries as n, openRooms as r, createRoomForUser as t };

//# sourceMappingURL=realtime.js.map