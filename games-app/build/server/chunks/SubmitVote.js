import { At as escape_html, St as attr, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Scoreboard } from "./Scoreboard.js";
import { t as Waiting } from "./Waiting.js";
import { t as Submit } from "./Submit.js";
import { t as HostBar } from "./HostBar.js";
import { n as act, r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/SubmitVote.svelte
function SubmitVote($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false, game } = $$props;
		const v = derived(() => room.view);
		const bluff = derived(() => game.engine === "bluff");
		const players = derived(() => room.data.players.filter((p) => !p.spectator));
		const amPlayer = derived(() => players().some((p) => p.id === room.me));
		const mySubmission = derived(() => {
			var _v$myFake;
			return (_v$myFake = v().myFake) !== null && _v$myFake !== void 0 ? _v$myFake : v().myAnswer;
		});
		let text = "";
		const instructions = derived(() => bluff() ? v().pack === "facts" ? "Fill the blank with a believable fake answer." : "Write a fake definition that sounds real." : v().pack === "captions" ? "Write the funniest caption." : "Fill in the blank. Make them laugh.");
		const votersFor = (id) => v().votes ? Object.entries(v().votes).filter(([, o]) => o === id).map(([k]) => k) : [];
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<div class="sv"><div class="row between"><span class="chip">Round ${escape_html(v().round + 1)}/${escape_html(v().rounds)}</span> `);
			if (v().phase !== "done") {
				$$renderer.push("<!--[0-->");
				Countdown($$renderer, {
					deadline: v().deadline,
					total: v().secs
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <div class="prompt panel glow center svelte-idohmu">`);
			if (v().pack === "captions") {
				$$renderer.push("<!--[0-->");
				const [emoji, ...rest] = v().prompt.split(" ");
				$$renderer.push(`<div class="scene svelte-idohmu">${escape_html(emoji)}</div> <p class="big">${escape_html(rest.join(" "))}</p>`);
			} else if (v().pack === "words") $$renderer.push(`<!--[1--><div class="dim small">What does this word mean?</div> <h1 class="word svelte-idohmu">${escape_html(v().prompt)}</h1>`);
			else $$renderer.push(`<!--[-1--><h2 class="fact svelte-idohmu">${escape_html(v().prompt)}</h2>`);
			$$renderer.push(`<!--]--></div> `);
			if (v().phase === "write") {
				$$renderer.push(`<!--[0--><p class="center muted">${escape_html(instructions())}</p> `);
				if (amPlayer() && !mySubmission()) {
					$$renderer.push(`<!--[0--><div class="narrow">`);
					Submit($$renderer, {
						maxlength: bluff() ? 160 : 140,
						multiline: bluff() && v().pack === "words",
						onsubmit: (t) => act("submit", { text: t }),
						get value() {
							return text;
						},
						set value($$value) {
							text = $$value;
							$$settled = false;
						}
					});
					$$renderer.push(`<!----></div>`);
				} else if (mySubmission()) $$renderer.push(`<!--[1--><p class="center">✍️ You wrote: <b>${escape_html(mySubmission())}</b></p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="mt">`);
				Waiting($$renderer, {
					done: v().submitted,
					label: "writing"
				});
				$$renderer.push(`<!----></div>`);
			} else if (v().phase === "vote" || v().phase === "reveal") {
				$$renderer.push(`<!--[1--><p class="center muted">`);
				if (v().phase === "vote") $$renderer.push(`<!--[0-->${escape_html(bluff() ? "Which one is the REAL answer?" : "Vote for your favorite!")}`);
				else $$renderer.push(`<!--[-1-->${escape_html(bluff() ? "The truth revealed…" : "The votes are in!")}`);
				$$renderer.push(`<!--]--></p> <div class="opts svelte-idohmu"><!--[-->`);
				const each_array = ensure_array_like(v().options);
				for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
					let o = each_array[$$index_1];
					const truth = bluff() && v().reveal && v().reveal.truthId === o.id;
					const count = !bluff() && v().reveal ? v().reveal.counts[o.id] || 0 : 0;
					$$renderer.push(`<button${attr_class("opt svelte-idohmu", void 0, {
						"mine": o.mine,
						"picked": v().myVote === o.id,
						"truth": truth,
						"winner": !bluff() && v().reveal && count && count === v().reveal.max
					})}${attr("disabled", v().phase !== "vote" || o.mine || !amPlayer(), true)}><span class="t">${escape_html(o.text)}</span> `);
					if (v().phase === "reveal") {
						$$renderer.push(`<!--[0--><span class="meta svelte-idohmu">`);
						if (truth) $$renderer.push(`<!--[0--><b class="good svelte-idohmu">✅ TRUTH</b>`);
						else if (o.by) {
							$$renderer.push("<!--[1-->");
							PlayerChip($$renderer, {
								id: o.by,
								size: "sm"
							});
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--> `);
						if (bluff()) {
							$$renderer.push(`<!--[0--><!--[-->`);
							const each_array_1 = ensure_array_like(votersFor(o.id));
							for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
								var _room$player;
								let id = each_array_1[$$index];
								$$renderer.push(`<span class="badge">${escape_html((_room$player = room.player(id)) === null || _room$player === void 0 ? void 0 : _room$player.avatar)} ${escape_html(nameOf(id))}</span>`);
							}
							$$renderer.push(`<!--]-->`);
						} else if (count) $$renderer.push(`<!--[1--><span class="badge">❤️ ${escape_html(count)}</span>`);
						else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--></span>`);
					} else if (o.mine) $$renderer.push(`<!--[1--><span class="dim small">yours</span>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></button>`);
				}
				$$renderer.push(`<!--]--></div> `);
				if (v().phase === "vote") {
					$$renderer.push(`<!--[0--><div class="mt">`);
					Waiting($$renderer, {
						done: v().voted,
						label: "voting"
					});
					$$renderer.push(`<!----></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (v().phase === "reveal" && v().answer) $$renderer.push(`<!--[0--><p class="center big mt">The answer: <b class="good svelte-idohmu">${escape_html(v().answer)}</b></p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (room.isHost && v().phase !== "done") $$renderer.push(`<!--[0--><div class="center mt"><button class="btn small ghost">⏭ Skip ahead</button></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="mt2">`);
			Scoreboard($$renderer, {
				scores: v().scores,
				highlight: room.me,
				compact: true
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
export { SubmitVote as default };

//# sourceMappingURL=SubmitVote.js.map