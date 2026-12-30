import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Waiting } from "./Waiting.js";
// src/lib/games/ui/Deck.svelte
function Deck($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false, game } = $$props;
		const v = derived(() => room.view);
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const myTurn = derived(() => !v().turns || v().currentPlayer === room.me || room.isHost);
		const isMyTurn = derived(() => v().currentPlayer === room.me);
		let revealAt = 0;
		let now = Date.now();
		const spinning = derived(() => v().phase === "spun" && now < revealAt);
		const bottleAngle = derived(() => {
			if (!v().spin) return 0;
			if (!v().spin.target) return v().spin.turns * 360 + 137;
			const idx = players().findIndex((p) => p.id === v().spin.target);
			return v().spin.turns * 360 + idx / Math.max(1, players().length) * 360;
		});
		const scoreLabel = derived(() => v().drink ? "🍺" : v().mode === "who" ? "🏆" : "pts");
		const hasScores = derived(() => Object.keys(v().sips || {}).length > 0);
		const WHEEL = [
			"#f43f5e",
			"#f97316",
			"#eab308",
			"#22c55e",
			"#06b6d4",
			"#3b82f6",
			"#8b5cf6",
			"#ec4899"
		];
		$$renderer.push(`<div class="deck svelte-1ikk2ah"><div class="row between top svelte-1ikk2ah"><div class="row">`);
		if (v().turns && v().currentPlayer) {
			$$renderer.push("<!--[0-->");
			PlayerChip($$renderer, {
				id: v().currentPlayer,
				size: tv ? "lg" : "md",
				extra: "'s turn"
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <span class="dim small">Card ${escape_html(v().count)}</span></div> <div class="row">`);
		if (v().deadline && v().phase !== "checkin") {
			var _game$config;
			$$renderer.push("<!--[0-->");
			Countdown($$renderer, {
				deadline: v().deadline,
				total: (_game$config = game.config) === null || _game$config === void 0 ? void 0 : _game$config.timer
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (!tv) $$renderer.push(`<!--[0--><button class="btn small" title="Pause the game for everyone">${escape_html(v().paused ? "▶️ Resume" : "⏸️ Pause")}</button> <button class="btn small ghost">☰</button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().water) $$renderer.push(`<!--[0--><div class="alert info small mb">💧 Water break! Everyone grab a glass of water.</div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().paused) {
			$$renderer.push(`<!--[0--><div class="game-card paused svelte-1ikk2ah"><div class="huge">💜</div> <div>Paused`);
			if (v().pausedBy) $$renderer.push(`<!--[0-->by ${escape_html(room.nameOf(v().pausedBy))}`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <div class="small muted" style="font-family:var(--font)">Take a breath. Talk it through. Resume when everyone's ready.</div> `);
			if (!tv) $$renderer.push(`<!--[0--><button class="btn primary mt">▶️ Resume</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else if (v().phase === "checkin") {
			$$renderer.push(`<!--[1--><div class="game-card svelte-1ikk2ah"><div>Quick check-in 💬</div> <div class="small muted" style="font-family:var(--font)">How are you feeling? Answers stay private — a yellow cools the heat, a red pauses the game.</div> `);
			if (!tv && !v().myCheckin) $$renderer.push(`<!--[0--><div class="row center mt"><button class="btn good large">💚 All good</button> <button class="btn warn large">💛 Slow down</button> <button class="btn bad large">❤️ Stop</button></div>`);
			else if (v().myCheckin) $$renderer.push(`<!--[1--><div class="small mt" style="font-family:var(--font)">Thanks! Waiting for your partner…</div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			Waiting($$renderer, { done: v().checkins || [] });
			$$renderer.push(`<!----></div>`);
		} else if (v().phase === "choose") {
			$$renderer.push(`<!--[2--><div class="game-card svelte-1ikk2ah">`);
			if (isMyTurn() || room.isHost && !tv) {
				$$renderer.push(`<!--[0--><div>Truth or dare?</div> `);
				if (!tv) $$renderer.push(`<!--[0--><div class="row center mt"><button class="btn large">🗣️ Truth</button> <button class="btn primary large">🔥 Dare</button> <button class="btn large">🎲 Random</button></div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push(`<!--[-1--><div>${escape_html(room.nameOf(v().currentPlayer))} is choosing…</div> <div class="huge pulse">🤔</div>`);
			$$renderer.push(`<!--]--></div>`);
		} else if (v().phase === "spin" || spinning()) {
			$$renderer.push(`<!--[3--><div class="spin-area svelte-1ikk2ah">`);
			if (v().display === "bottle") {
				$$renderer.push(`<!--[0--><div class="circle svelte-1ikk2ah"><!--[-->`);
				const each_array_1 = ensure_array_like(players());
				for (let i = 0, $$length = each_array_1.length; i < $$length; i++) {
					let p = each_array_1[i];
					$$renderer.push(`<div class="seat svelte-1ikk2ah"${attr_style(`transform: rotate(${stringify(i / players().length * 360)}deg) translateY(var(--r, -140px)) rotate(${stringify(-(i / players().length) * 360)}deg)`)}>`);
					PlayerChip($$renderer, {
						id: p.id,
						size: "sm"
					});
					$$renderer.push(`<!----></div>`);
				}
				$$renderer.push(`<!--]--> <div class="bottle svelte-1ikk2ah"${attr_style(`transform: rotate(${stringify(v().phase === "spin" ? 0 : bottleAngle())}deg)`)}>🍾</div></div>`);
			} else {
				var _v$spin$turns, _v$spin;
				$$renderer.push(`<!--[-1--><div class="wheel-wrap svelte-1ikk2ah"><div class="pointer svelte-1ikk2ah">▼</div> <div class="wheel svelte-1ikk2ah"${attr_style(`transform: rotate(${stringify(v().phase === "spin" ? 0 : -((_v$spin$turns = (_v$spin = v().spin) === null || _v$spin === void 0 ? void 0 : _v$spin.turns) !== null && _v$spin$turns !== void 0 ? _v$spin$turns : 0) * 360 - 200)}deg); background: conic-gradient(${stringify(WHEEL.map((c, i) => `${c} ${i * 45}deg ${(i + 1) * 45}deg`).join(","))})`)}><span class="svelte-1ikk2ah">🎡</span></div></div>`);
			}
			$$renderer.push(`<!--]--> `);
			if (v().phase === "spin" && !tv) {
				$$renderer.push("<!--[0-->");
				if (myTurn()) $$renderer.push(`<!--[0--><button class="btn primary xl mt">🌀 Spin!</button>`);
				else $$renderer.push(`<!--[-1--><p class="muted mt">Waiting for ${escape_html(room.nameOf(v().currentPlayer))} to spin…</p>`);
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else if (v().current) {
			$$renderer.push(`<!--[4--><!---->`);
			var _v$spin2;
			$$renderer.push(`<div${attr_class("pile svelte-1ikk2ah", void 0, { "low": v().left < 2 })}><div${attr_class("game-card svelte-1ikk2ah", void 0, {
				"td-dare": v().current.type === "dare",
				"slim": v().mode === "choice"
			})}>`);
			if (v().current.type) $$renderer.push(`<!--[0--><div class="tag svelte-1ikk2ah">${escape_html(v().current.type === "dare" ? "🔥 DARE" : "🗣️ TRUTH")}</div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().current.heat && v().current.heat !== "mild") $$renderer.push(`<!--[0--><div${attr_class("heat svelte-1ikk2ah", void 0, { "xxx": v().current.heat === "xxx" })}>${escape_html(v().current.heat === "xxx" ? "🔥 XXX" : v().current.heat === "hot" ? "🌶️🌶️🌶️" : "🌶️🌶️")}</div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().mode === "choice") $$renderer.push(`<!--[0--><div class="wyr svelte-1ikk2ah">Would you rather…</div>`);
			else $$renderer.push(`<!--[-1--><div>${escape_html(v().current.text)}</div>`);
			$$renderer.push(`<!--]--> `);
			if (((_v$spin2 = v().spin) === null || _v$spin2 === void 0 ? void 0 : _v$spin2.target) && v().display === "bottle") $$renderer.push(`<!--[0--><div class="small mt" style="font-family:var(--font)">🍾 The bottle picked <b>${escape_html(room.nameOf(v().spin.target))}</b></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().drink && v().current.forfeit && v().mode !== "choice") $$renderer.push(`<!--[0--><div class="forfeit small svelte-1ikk2ah">Not drinking? Forfeit instead: <i>${escape_html(v().current.forfeit)}</i></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div></div>`);
			$$renderer.push(`<!----> `);
			if (v().mode === "tally") {
				$$renderer.push(`<!--[0--><div class="actions svelte-1ikk2ah">`);
				if (!v().revealed) {
					$$renderer.push("<!--[0-->");
					if (!tv) $$renderer.push(`<!--[0--><div class="row center"><button${attr_class("btn xl", void 0, { "selected": v().myVote === true })}>🙋 I have</button> <button${attr_class("btn xl", void 0, { "selected": v().myVote === false })}>🙅 Never</button></div>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					Waiting($$renderer, { done: v().voted });
					$$renderer.push(`<!---->`);
				} else {
					$$renderer.push(`<!--[-1--><div class="reveal pop svelte-1ikk2ah">`);
					if (v().result.guilty.length) {
						$$renderer.push(`<!--[0--><div class="muted small">Guilty! ${escape_html(v().drink ? "Take a sip 🍺" : "")}</div> <div class="row center"><!--[-->`);
						const each_array_2 = ensure_array_like(v().result.guilty);
						for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
							let id = each_array_2[$$index_2];
							PlayerChip($$renderer, {
								id,
								size: tv ? "lg" : "md"
							});
						}
						$$renderer.push(`<!--]--></div>`);
					} else $$renderer.push(`<!--[-1--><div class="big">😇 Nobody! A room full of angels.</div>`);
					$$renderer.push(`<!--]--></div>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else if (v().mode === "choice") {
				var _game$config2;
				$$renderer.push(`<!--[1--><div class="ab svelte-1ikk2ah"><!--[-->`);
				const each_array_3 = ensure_array_like(["a", "b"]);
				for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
					let side = each_array_3[$$index_3];
					const count = v().revealed ? v().result[side] : 0;
					const total = v().revealed ? v().result.a + v().result.b : 0;
					$$renderer.push(`<button${attr_class("choice-btn opt svelte-1ikk2ah", void 0, { "picked": v().myVote === side })}${attr_style(`--p:${stringify(total ? count / total * 100 : 0)}%`)}${attr("disabled", tv || v().revealed, true)}><span class="lbl svelte-1ikk2ah">${escape_html(side.toUpperCase())}</span> <span class="txt">${escape_html(v().current[side])}</span> `);
					if (v().revealed) $$renderer.push(`<!--[0--><span class="pct svelte-1ikk2ah">${escape_html(total ? Math.round(count / total * 100) : 0)}%</span>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></button> `);
					if (side === "a") $$renderer.push(`<!--[0--><div class="or svelte-1ikk2ah">or</div>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				}
				$$renderer.push(`<!--]--></div> `);
				if (v().revealed && ((_game$config2 = game.config) === null || _game$config2 === void 0 ? void 0 : _game$config2.match)) $$renderer.push(`<!--[0--><div class="center big pop">${escape_html(v().result.matched ? "💞 You matched!" : "🤔 Different picks — talk about it!")} <span class="dim small">(${escape_html(v().matches)} matches so far)</span></div>`);
				else if (v().revealed && v().drink && v().result.minority) $$renderer.push(`<!--[1--><div class="center pop">🍺 The minority (${escape_html(v().result.minority.toUpperCase())}) drinks!</div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (!v().revealed) {
					$$renderer.push("<!--[0-->");
					Waiting($$renderer, { done: v().voted });
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else if (v().mode === "who") {
				$$renderer.push("<!--[2-->");
				if (!v().revealed) {
					$$renderer.push("<!--[0-->");
					if (!tv) {
						$$renderer.push(`<!--[0--><div class="who svelte-1ikk2ah"><!--[-->`);
						const each_array_4 = ensure_array_like(players());
						for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
							let p = each_array_4[$$index_4];
							$$renderer.push(`<button${attr_class("choice-btn", void 0, { "picked": v().myVote === p.id })}>`);
							PlayerChip($$renderer, { id: p.id });
							$$renderer.push(`<!----></button>`);
						}
						$$renderer.push(`<!--]--></div>`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					Waiting($$renderer, { done: v().voted });
					$$renderer.push(`<!---->`);
				} else {
					$$renderer.push(`<!--[-1--><div class="reveal pop svelte-1ikk2ah"><div class="muted small">${escape_html(v().drink ? "Drink one sip per vote 🍺" : "And the award goes to…")}</div> <div class="row center"><!--[-->`);
					const each_array_5 = ensure_array_like(v().result.winners);
					for (let $$index_5 = 0, $$length = each_array_5.length; $$index_5 < $$length; $$index_5++) {
						let id = each_array_5[$$index_5];
						PlayerChip($$renderer, {
							id,
							size: "lg",
							extra: `× ${stringify(v().result.counts[id])}`
						});
					}
					$$renderer.push(`<!--]--></div> <div class="row center small mt"><!--[-->`);
					const each_array_6 = ensure_array_like(Object.entries(v().result.counts).filter(([id]) => !v().result.winners.includes(id)));
					for (let $$index_6 = 0, $$length = each_array_6.length; $$index_6 < $$length; $$index_6++) {
						let [id, n] = each_array_6[$$index_6];
						PlayerChip($$renderer, {
							id,
							size: "sm",
							extra: `× ${stringify(n)}`
						});
					}
					$$renderer.push(`<!--]--></div></div>`);
				}
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (!tv) {
				$$renderer.push(`<!--[0--><div class="row center mt">`);
				if (v().mode === "prompt" || v().mode === "truthdare" || v().revealed) $$renderer.push(`<!--[0--><button class="btn primary large"${attr("disabled", !myTurn(), true)}>${escape_html(v().display === "card" ? "Next card →" : "Next spin →")}</button>`);
				else if (room.isHost && v().voted.length) $$renderer.push(`<!--[1--><button class="btn">Reveal now</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if ((v().mode === "prompt" || v().mode === "truthdare") && myTurn()) $$renderer.push(`<!--[0--><button class="btn ghost">🙅 Pass (no penalty)</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div> `);
				if (v().turns && !myTurn()) $$renderer.push(`<!--[0--><p class="center dim small">Waiting for ${escape_html(room.nameOf(v().currentPlayer))} to continue…</p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (tv && hasScores()) {
			$$renderer.push(`<!--[0--><div class="panel mt tvscores svelte-1ikk2ah">`);
			Scoreboard($$renderer, {
				scores: v().sips,
				label: scoreLabel(),
				compact: true
			});
			$$renderer.push(`<!----></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}
export { Deck as default };

//# sourceMappingURL=Deck.js.map