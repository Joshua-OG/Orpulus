import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Waiting } from "./Waiting.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Submit } from "./Submit.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Imposter.svelte
function Imposter($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const me = derived(() => room.me);
		const inGame = derived(() => v().order.includes(me()));
		const here = derived(() => v().order.filter((id) => room.player(id)));
		const PHASE = {
			reveal: "Peek at your card",
			clue: "Clues",
			discuss: "Discuss",
			vote: "Vote",
			guess: "Last chance",
			result: "Reveal",
			over: "Game over"
		};
		let flipped = false;
		let typed = "";
		const winLine = derived(() => !v().outcome ? "" : v().outcome.winner === "crew" ? "🎉 The crew caught the imposter!" : v().outcome.winner === "stolen" ? "🦊 Caught — but the imposter stole it!" : "🫣 The imposter got away with it!");
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<div${attr_class("imp svelte-13c30ar", void 0, { "tv": tv })}><div class="row between top svelte-13c30ar"><span class="chip svelte-13c30ar">Round ${escape_html(v().round)}/${escape_html(v().totalRounds)} · ${escape_html(PHASE[v().phase])}</span> `);
			if (v().category) $$renderer.push(`<!--[0--><span class="chip cat svelte-13c30ar">${escape_html(v().category.emoji)} ${escape_html(v().category.name)}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().deadline) {
				$$renderer.push("<!--[0-->");
				Countdown($$renderer, {
					deadline: v().deadline,
					total: v().secs,
					size: tv ? "lg" : "md"
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			if (!tv && inGame() && !["result", "over"].includes(v().phase)) {
				$$renderer.push(`<!--[0--><button${attr_class("card3d svelte-13c30ar", void 0, { "flipped": flipped })}${attr("aria-label", "Show your card")}><div class="face front svelte-13c30ar"><div class="q svelte-13c30ar">🫣</div> <b class="svelte-13c30ar">Tap to see your card</b> <span class="small muted svelte-13c30ar">Keep it hidden from everyone else</span></div> <div${attr_class("face back svelte-13c30ar", void 0, { "imposter": v().amImposter })}>`);
				if (v().amImposter) {
					$$renderer.push(`<!--[0--><div class="small svelte-13c30ar">You are the</div> <div class="word svelte-13c30ar">IMPOSTER</div> <div class="small svelte-13c30ar">${escape_html(v().category ? `The category is ${v().category.emoji} ${v().category.name}. Blend in!` : "No hints this time. Listen closely and blend in!")}</div> `);
					if (v().partners.length) $$renderer.push(`<!--[0--><div class="small mt svelte-13c30ar">Your fellow imposter: <b class="svelte-13c30ar">${escape_html(v().partners.map(nameOf).join(", "))}</b></div>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				} else $$renderer.push(`<!--[-1--><div class="small svelte-13c30ar">The secret word is</div> <div class="word svelte-13c30ar">${escape_html(v().myWord)}</div> <div class="small svelte-13c30ar">${escape_html(v().imposterCount > 1 ? `${v().imposterCount} imposters` : "One imposter")} doesn't know it. Don't make it easy!</div>`);
				$$renderer.push(`<!--]--> <span class="tiny dim mt svelte-13c30ar">Tap to hide</span></div></button>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().phase === "reveal") {
				$$renderer.push(`<!--[0--><div class="center stack mt svelte-13c30ar">`);
				if (tv) $$renderer.push(`<!--[0--><h1 class="huge svelte-13c30ar">🤫 Check your phones</h1><p class="big muted svelte-13c30ar">Everyone peeks at their secret card. One of you is the imposter…</p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (inGame() && !tv) {
					$$renderer.push("<!--[0-->");
					if (v().ready.includes(me())) $$renderer.push(`<!--[0--><p class="muted svelte-13c30ar">✅ Ready, waiting for the others…</p>`);
					else $$renderer.push(`<!--[-1--><button class="btn primary large svelte-13c30ar"${attr("disabled", !v().ready.includes(me()), true)}>${escape_html("Look at your card first")}</button>`);
					$$renderer.push(`<!--]-->`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				Waiting($$renderer, {
					done: v().ready,
					among: here(),
					label: "Still looking"
				});
				$$renderer.push(`<!----></div>`);
			} else if (v().phase === "clue") {
				$$renderer.push(`<!--[1--><div class="spot center mt svelte-13c30ar"><!---->`);
				$$renderer.push(`<div class="speaker svelte-13c30ar">`);
				PlayerChip($$renderer, {
					id: v().speaker,
					size: "lg"
				});
				$$renderer.push(`<!----></div>`);
				$$renderer.push(`<!----> <div class="muted svelte-13c30ar">${escape_html(v().speaker === me() ? "🎤 It's your turn!" : "🎤 is giving a clue")} · clue ${escape_html(v().clueRound)} of ${escape_html(v().clueRounds)}</div> `);
				if (v().speaker === me() && !tv) {
					$$renderer.push("<!--[0-->");
					if (v().mode === "type") {
						$$renderer.push(`<!--[0--><div class="narrow mt svelte-13c30ar">`);
						Submit($$renderer, {
							placeholder: "One word that fits…",
							maxlength: 40,
							button: "Give clue",
							onsubmit: async (t) => {
								const r = await act("clue", { text: t });
								if (r === null || r === void 0 ? void 0 : r.ok) typed = "";
							},
							get value() {
								return typed;
							},
							set value($$value) {
								typed = $$value;
								$$settled = false;
							}
						});
						$$renderer.push(`<!----></div>`);
					} else {
						$$renderer.push(`<!--[-1--><p class="big svelte-13c30ar">Say your clue out loud, then tap:</p> <div class="row center svelte-13c30ar"><button class="btn primary large svelte-13c30ar">✅ Done</button> <details class="opt svelte-13c30ar"><summary class="small muted svelte-13c30ar">or type it for the TV</summary>`);
						Submit($$renderer, {
							placeholder: "(optional)",
							maxlength: 40,
							button: "Send",
							autofocus: false,
							onsubmit: async (t) => {
								const r = await act("clue", { text: t });
								if (r === null || r === void 0 ? void 0 : r.ok) typed = "";
							},
							get value() {
								return typed;
							},
							set value($$value) {
								typed = $$value;
								$$settled = false;
							}
						});
						$$renderer.push(`<!----></details></div>`);
					}
					$$renderer.push(`<!--]-->`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			} else if (v().phase === "discuss") $$renderer.push(`<!--[2--><div class="center mt svelte-13c30ar"><h2${attr_class(tv ? "huge" : "", "svelte-13c30ar")}>🗣️ Who's faking it?</h2> <p class="muted svelte-13c30ar">Argue it out. Voting starts when the timer ends, or as soon as someone votes.</p></div>`);
			else if (v().phase === "guess") {
				$$renderer.push(`<!--[3--><div class="center mt stack svelte-13c30ar"><h2 class="svelte-13c30ar">🚨 Caught! `);
				PlayerChip($$renderer, {
					id: v().accused,
					size: tv ? "lg" : "md"
				});
				$$renderer.push(`<!----></h2> `);
				if (v().accused === me() && !tv) {
					$$renderer.push(`<!--[0--><p class="big svelte-13c30ar">One chance to steal the win: what's the secret word?</p> <div class="narrow svelte-13c30ar">`);
					Submit($$renderer, {
						placeholder: "The word is…",
						maxlength: 40,
						button: "Guess",
						onsubmit: (t) => act("guess", { text: t })
					});
					$$renderer.push(`<!----></div>`);
				} else $$renderer.push(`<!--[-1--><p class="big muted svelte-13c30ar">…but if they guess the secret word, they steal the round!</p>`);
				$$renderer.push(`<!--]--></div>`);
			} else if (v().phase === "result" && v().outcome) {
				$$renderer.push(`<!--[4--><div class="result center mt svelte-13c30ar"><div class="muted svelte-13c30ar">The ${escape_html(v().outcome.imposters.length > 1 ? "imposters were" : "imposter was")}</div> <div class="reveal svelte-13c30ar"><!--[-->`);
				const each_array = ensure_array_like(v().outcome.imposters);
				for (let i = 0, $$length = each_array.length; i < $$length; i++) {
					let id = each_array[i];
					$$renderer.push(`<span class="who svelte-13c30ar"${attr_style(`--k:${stringify(i)}`)}>`);
					PlayerChip($$renderer, {
						id,
						size: "lg"
					});
					$$renderer.push(`<!----></span>`);
				}
				$$renderer.push(`<!--]--></div> <div class="muted mt svelte-13c30ar">The word was</div> <div class="theword svelte-13c30ar">${escape_html(v().outcome.word)}</div> <h2 class="mt svelte-13c30ar">${escape_html(winLine())}</h2> <p class="muted svelte-13c30ar">${escape_html(v().outcome.why)}</p></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if ((v().phase === "discuss" || v().phase === "vote") && !tv && inGame()) {
				$$renderer.push(`<!--[0--><h3 class="center mt svelte-13c30ar">${escape_html(v().myVote ? "Your vote (tap to change)" : "Vote for the imposter")}</h3> <div class="votes stagger svelte-13c30ar"><!--[-->`);
				const each_array_1 = ensure_array_like(here().filter((id) => id !== me()));
				for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
					let id = each_array_1[$$index_1];
					$$renderer.push(`<button${attr_class("choice-btn svelte-13c30ar", void 0, { "picked": v().myVote === id })}>`);
					PlayerChip($$renderer, { id });
					$$renderer.push(`<!----></button>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().phase === "vote") {
				$$renderer.push("<!--[0-->");
				Waiting($$renderer, {
					done: v().voted,
					among: here(),
					label: "Still voting"
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().phase !== "reveal") {
				$$renderer.push(`<!--[0--><div class="board mt svelte-13c30ar"><!--[-->`);
				const each_array_2 = ensure_array_like(v().order);
				for (let $$index_3 = 0, $$length = each_array_2.length; $$index_3 < $$length; $$index_3++) {
					var _v$outcome, _v$clues$id;
					let id = each_array_2[$$index_3];
					const votes = v().outcome ? Object.values(v().outcome.votes).filter((t) => t === id).length : 0;
					$$renderer.push(`<div${attr_class("line svelte-13c30ar", void 0, {
						"speaking": v().speaker === id,
						"imp": (_v$outcome = v().outcome) === null || _v$outcome === void 0 ? void 0 : _v$outcome.imposters.includes(id),
						"gone": !room.player(id)
					})}>`);
					PlayerChip($$renderer, {
						id,
						size: tv ? "md" : "sm"
					});
					$$renderer.push(`<!----> <span class="spacer svelte-13c30ar"></span> <!--[-->`);
					const each_array_3 = ensure_array_like((_v$clues$id = v().clues[id]) !== null && _v$clues$id !== void 0 ? _v$clues$id : []);
					for (let i = 0, $$length = each_array_3.length; i < $$length; i++) {
						let c = each_array_3[i];
						$$renderer.push(`<span class="chip clue svelte-13c30ar">${escape_html(c)}</span>`);
					}
					$$renderer.push(`<!--]--> `);
					if (v().outcome) {
						$$renderer.push(`<!--[0--><span class="badge svelte-13c30ar" title="votes">🗳️ ${escape_html(votes)}</span>`);
						if (v().outcome.gained[id]) $$renderer.push(`<!--[0--><span class="badge good svelte-13c30ar">+${escape_html(v().outcome.gained[id])}</span>`);
						else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]-->`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></div>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (room.isHost && !tv) {
				$$renderer.push(`<!--[0--><div class="row center mt svelte-13c30ar">`);
				if (v().phase === "result") $$renderer.push(`<!--[0--><button class="btn primary large svelte-13c30ar">${escape_html(v().round >= v().totalRounds ? "🏁 Final scores" : "▶ Next round")}</button>`);
				else if ([
					"reveal",
					"clue",
					"discuss",
					"vote"
				].includes(v().phase)) $$renderer.push(`<!--[1--><button class="btn small ghost svelte-13c30ar">⏭ ${escape_html(v().phase === "reveal" ? "Start clues" : v().phase === "clue" ? "Skip this player" : v().phase === "discuss" ? "Vote now" : "Close voting")}</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="mt2 svelte-13c30ar">`);
			Scoreboard($$renderer, {
				scores: Object.fromEntries(Object.entries(v().scores).filter(([id]) => room.player(id))),
				highlight: me(),
				compact: !tv
			});
			$$renderer.push(`<!----></div> `);
			HostBar($$renderer, {});
			$$renderer.push(`<!----> `);
			Err($$renderer, {});
			$$renderer.push(`<!----></div>`);
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
	});
}
export { Imposter as default };

//# sourceMappingURL=Imposter.js.map