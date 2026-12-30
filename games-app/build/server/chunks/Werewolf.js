import { At as escape_html, St as attr, i as derived, o as ensure_array_like, t as attr_class } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
import { t as Countdown } from "./Countdown.js";
import { t as Waiting } from "./Waiting.js";
import { t as HostBar } from "./HostBar.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Werewolf.svelte
function Werewolf($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const N = derived(() => v().names);
		const ids = derived(() => Object.keys(v().alive));
		const living = derived(() => ids().filter((id) => v().alive[id]));
		const amAlive = derived(() => !!v().alive[room.me]);
		const roleText = {
			wolf: (N) => `Each night, agree with your pack on a victim. By day, act innocent. Win when ${N.wolves} equal the rest.`,
			seer: (N) => `Each night, pick one player to learn if they're one of ${N.wolves}.`,
			healer: () => "Each night, protect one player from attack (not the same person twice in a row).",
			villager: (N) => `Find ${N.wolves} and vote them out. Trust no one.`
		};
		$$renderer.push(`<div${attr_class("ww svelte-1v75bf5", void 0, { "night": v().phase === "night" })}><div class="row between"><span class="chip">${escape_html(v().phase === "night" ? `🌙 Night ${v().night}` : v().phase === "roles" ? "🎭 Roles" : v().phase === "over" ? "🏁 Game over" : `☀️ Day ${v().night}`)}</span> `);
		if (v().phase !== "over") {
			$$renderer.push("<!--[0-->");
			Countdown($$renderer, {
				deadline: v().deadline,
				total: v().secs,
				size: tv ? "lg" : "md"
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> `);
		if (v().myRole && !tv) {
			$$renderer.push(`<!--[0--><button class="rolecard panel svelte-1v75bf5">`);
			if (v().phase === "roles") {
				$$renderer.push(`<!--[0--><div class="icon svelte-1v75bf5">${escape_html(v().icons[v().myRole])}</div> <h2>You are ${escape_html(v().myRole === "wolf" ? "one of " + N().wolves : "the " + N()[v().myRole])}</h2> <p class="small">${escape_html(roleText[v().myRole](N()))}</p> `);
				if (v().wolfTeam) $$renderer.push(`<!--[0--><p class="small">Your pack: ${escape_html(v().wolfTeam.map(nameOf).join(", "))}</p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (!amAlive()) $$renderer.push(`<!--[0--><p class="bad svelte-1v75bf5">💀 You're dead. Watch silently — no hints!</p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push(`<!--[-1--><span class="muted">👆 Tap to peek at your role</span>`);
			$$renderer.push(`<!--]--></button>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (v().phase === "roles") {
			$$renderer.push(`<!--[0--><p class="center muted">Read your role secretly. Tap ready when done.</p> `);
			if (!v().ready.includes(room.me) && v().myRole) $$renderer.push(`<!--[0--><div class="center"><button class="btn primary">I'm ready</button></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			Waiting($$renderer, {
				done: v().ready,
				label: "ready"
			});
			$$renderer.push(`<!---->`);
		} else if (v().phase === "night") {
			$$renderer.push(`<!--[1--><h2 class="center">${escape_html(v().log[0])}</h2> `);
			if (amAlive() && !tv && [
				"wolf",
				"seer",
				"healer"
			].includes(v().myRole)) {
				$$renderer.push(`<!--[0--><p class="center">${escape_html(v().myRole === "wolf" ? "🐾 Choose a victim:" : v().myRole === "seer" ? "🔮 Choose who to inspect:" : "🛡️ Choose who to protect:")}</p> <div class="targets svelte-1v75bf5"><!--[-->`);
				const each_array = ensure_array_like(living().filter((id) => v().myRole === "wolf" ? !v().wolfTeam.includes(id) : v().myRole === "seer" ? id !== room.me : true));
				for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
					var _room$player;
					let id = each_array[$$index_1];
					$$renderer.push(`<button${attr_class("btn", void 0, { "selected": v().myAct === id })}${attr("disabled", v().myRole === "seer" && v().myAct, true)}>${escape_html((_room$player = room.player(id)) === null || _room$player === void 0 ? void 0 : _room$player.avatar)} ${escape_html(nameOf(id))} `);
					if (v().wolfVotes) {
						$$renderer.push(`<!--[0--><!--[-->`);
						const each_array_1 = ensure_array_like(Object.entries(v().wolfVotes).filter(([, t]) => t === id));
						for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
							let [w] = each_array_1[$$index];
							$$renderer.push(`<span class="badge">🐺${escape_html(nameOf(w))}</span>`);
						}
						$$renderer.push(`<!--]-->`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></button>`);
				}
				$$renderer.push(`<!--]--></div> `);
				if (v().myRole === "seer" && v().myAct) $$renderer.push(`<!--[0--><p class="center big pop">${escape_html(nameOf(v().myAct))} is ${escape_html(v().seen[v().myAct] ? `🐺 one of ${N().wolves}!` : "😇 innocent.")}</p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else if (amAlive() && !tv) $$renderer.push(`<!--[1--><p class="center muted">😴 Sleep tight. Keep your eyes closed (well, metaphorically).</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().nightActs) $$renderer.push(`<!--[0--><p class="small dim center">👻 Ghost view — kills: ${escape_html(Object.values(v().nightActs.kill).map(nameOf).join(", ") || "—")} · protect: ${escape_html(v().nightActs.heal ? nameOf(v().nightActs.heal) : "—")}</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else if (v().phase === "day" || v().phase === "vote" || v().phase === "verdict") {
			$$renderer.push("<!--[2-->");
			if (v().dawn) $$renderer.push(`<!--[0--><h2 class="center pop">☀️ ${escape_html(v().dawn.msg)}</h2>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().phase === "day") {
				$$renderer.push(`<!--[0--><p class="center muted">Discuss! Who is lying?</p> `);
				if (amAlive() || room.isHost) $$renderer.push(`<!--[0--><div class="center"><button class="btn">🗳️ Call the vote now</button></div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else if (v().phase === "vote") {
				$$renderer.push(`<!--[1--><h3 class="center">Vote to eliminate</h3> `);
				if (amAlive() && !tv) {
					$$renderer.push(`<!--[0--><div class="targets svelte-1v75bf5"><!--[-->`);
					const each_array_2 = ensure_array_like(living().filter((id) => id !== room.me));
					for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
						var _room$player2;
						let id = each_array_2[$$index_2];
						$$renderer.push(`<button${attr_class("btn", void 0, { "selected": v().myVote === id })}>${escape_html((_room$player2 = room.player(id)) === null || _room$player2 === void 0 ? void 0 : _room$player2.avatar)} ${escape_html(nameOf(id))}</button>`);
					}
					$$renderer.push(`<!--]--> <button${attr_class("btn ghost", void 0, { "selected": v().myVote === "skip" })}>🤷 Skip</button></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				Waiting($$renderer, {
					done: v().votes,
					among: living(),
					label: "voting"
				});
				$$renderer.push(`<!---->`);
			} else if (v().verdict) $$renderer.push(`<!--[2--><h2 class="center pop">${escape_html(v().verdict.out ? `⚖️ ${nameOf(v().verdict.out)} was ${v().verdict.role === "wolf" ? `one of ${N().wolves}! 🎉` : `a ${N()[v().verdict.role]}. 😬`}` : "⚖️ No one was eliminated.")}</h2>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else if (v().phase === "over") {
			$$renderer.push(`<!--[3--><div class="center mt2 pop"><h1>${escape_html(v().winner === "wolves" ? `${v().icons.wolf} ${N().wolves} win!` : `🎉 The ${N().villagers} win!`)}</h1> <div class="row" style="justify-content:center"><!--[-->`);
			const each_array_3 = ensure_array_like(ids());
			for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
				let id = each_array_3[$$index_3];
				$$renderer.push(`<span${attr_class("chip svelte-1v75bf5", void 0, { "dead": !v().alive[id] })}>${escape_html(v().icons[v().roles[id]])} ${escape_html(nameOf(id))} · ${escape_html(N()[v().roles[id]])}</span>`);
			}
			$$renderer.push(`<!--]--></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="town mt2 svelte-1v75bf5"><!--[-->`);
		const each_array_4 = ensure_array_like(ids());
		for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
			let id = each_array_4[$$index_4];
			$$renderer.push(`<div${attr_class("villager svelte-1v75bf5", void 0, { "dead": !v().alive[id] })}>`);
			PlayerChip($$renderer, {
				id,
				size: "sm",
				dim: !v().alive[id]
			});
			$$renderer.push(`<!----> `);
			if (v().roles[id]) $$renderer.push(`<!--[0--><span class="small">${escape_html(v().icons[v().roles[id]])}</span>`);
			else if (!v().alive[id]) $$renderer.push(`<!--[1--><span>💀</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (v().seen && v().seen[id] !== void 0) $$renderer.push(`<!--[0--><span class="badge">${escape_html(v().seen[id] ? "🐺" : "😇")}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--></div> <details class="mt"><summary class="muted">📜 Story so far</summary><!--[-->`);
		const each_array_5 = ensure_array_like(v().log);
		for (let $$index_5 = 0, $$length = each_array_5.length; $$index_5 < $$length; $$index_5++) {
			let l = each_array_5[$$index_5];
			$$renderer.push(`<div class="small">${escape_html(l)}</div>`);
		}
		$$renderer.push(`<!--]--></details> `);
		if (room.isHost && v().phase !== "over") $$renderer.push(`<!--[0--><div class="center mt"><button class="btn small ghost">⏭ Advance phase</button></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Werewolf as default };

//# sourceMappingURL=Werewolf.js.map