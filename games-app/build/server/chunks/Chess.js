import { At as escape_html, Ct as clsx, St as attr, i as derived, l as stringify, o as ensure_array_like, t as attr_class } from "./server2.js";
import { Chess } from "chess.js";
import { r as room } from "./room.svelte.js";
import { t as Duel } from "./Duel.js";
import { t as HostBar } from "./HostBar.js";
import { t as Err } from "./Err.js";
// src/lib/games/ui/Chess.svelte
function Chess_1($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const game = derived(() => new Chess(v().fen));
		const turnSeat = derived(() => game().turn() === "w" ? 0 : 1);
		const myTurn = derived(() => !v().over && v().seats[turnSeat()] === room.me);
		const flip = derived(() => v().mySeat === 1);
		const FILES = "abcdefgh";
		const squares = derived(() => {
			const out = [];
			for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) out.push(FILES[f] + (r + 1));
			return flip() ? out.reverse() : out;
		});
		const GLYPH = {
			wk: "♔",
			wq: "♕",
			wr: "♖",
			wb: "♗",
			wn: "♘",
			wp: "♙",
			bk: "♚",
			bq: "♛",
			br: "♜",
			bb: "♝",
			bn: "♞",
			bp: "♟"
		};
		const PVAL = {
			p: 1,
			n: 3,
			b: 3,
			r: 5,
			q: 9
		};
		let sel = null;
		const targets = derived(() => []);
		const tset = derived(() => new Set(targets().map((m) => m.to)));
		const checkSq = derived(() => {
			if (!game().inCheck()) return null;
			for (const row of game().board()) for (const p of row) if (p && p.type === "k" && p.color === game().turn()) return p.square;
			return null;
		});
		const material = derived(() => [v().captured.w.reduce((s, p) => s + PVAL[p], 0), v().captured.b.reduce((s, p) => s + PVAL[p], 0)]);
		const STATUS = {
			check: "⚠️ Check!",
			checkmate: "♚ Checkmate",
			stalemate: "🤝 Stalemate",
			repetition: "🤝 Draw by repetition",
			insufficient: "🤝 Draw — insufficient material",
			draw: "🤝 Draw",
			resigned: "🏳️ Resigned"
		};
		const tip = derived(() => {
			if (!v().tutor || !myTurn()) return "";
			const caps = game().moves({ verbose: true }).filter((m) => m.captured).sort((a, b) => PVAL[b.captured] - PVAL[a.captured]);
			if (game().inCheck()) return "You are in check — move the king, block, or capture the attacker.";
			if (caps.length && PVAL[caps[0].captured] >= 3) return `Look around ${caps[0].to} — something valuable might be hanging.`;
			if (v().history.length < 6) return "Opening tip: control the centre, develop knights and bishops, castle early.";
			return "";
		});
		$$renderer.push(`<div class="chess">`);
		Duel($$renderer, {
			seats: v().seats,
			turn: turnSeat(),
			over: v().over,
			winner: v().winner,
			marks: ["♔", "♚"]
		});
		$$renderer.push(`<!----> `);
		if (STATUS[v().status]) $$renderer.push(`<!--[0--><div class="center"><span class="chip">${escape_html(STATUS[v().status])}</span></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="layout svelte-1kgg652"><div class="boardwrap svelte-1kgg652"><div class="caps svelte-1kgg652"><!--[-->`);
		const each_array = ensure_array_like(v().captured[flip() ? "w" : "b"]);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let p = each_array[$$index];
			$$renderer.push(`<!---->${escape_html(GLYPH[(flip() ? "b" : "w") + p])}`);
		}
		$$renderer.push(`<!--]--></div> <div class="board svelte-1kgg652"><!--[-->`);
		const each_array_1 = ensure_array_like(squares());
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let sq = each_array_1[$$index_1];
			const p = game().get(sq);
			const dark = (FILES.indexOf(sq[0]) + Number(sq[1])) % 2 === 1;
			$$renderer.push(`<button${attr_class("sq svelte-1kgg652", void 0, {
				"dark": dark,
				"sel": sel === sq,
				"last": v().last && (v().last.from === sq || v().last.to === sq),
				"check": checkSq() === sq
			})}${attr("aria-label", sq)}>`);
			if (p) $$renderer.push(`<!--[0--><span${attr_class(`pc ${stringify(p.color)}`, "svelte-1kgg652")}>${escape_html(GLYPH[p.color + p.type])}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (tset().has(sq)) $$renderer.push(`<!--[0--><span${attr_class(clsx(p ? "ring" : "dot"), "svelte-1kgg652")}></span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (sq[1] === (flip() ? "8" : "1")) $$renderer.push(`<!--[0--><span class="lbl f svelte-1kgg652">${escape_html(sq[0])}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (sq[0] === (flip() ? "h" : "a")) $$renderer.push(`<!--[0--><span class="lbl r svelte-1kgg652">${escape_html(sq[1])}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></button>`);
		}
		$$renderer.push(`<!--]--></div> <div class="caps svelte-1kgg652"><!--[-->`);
		const each_array_2 = ensure_array_like(v().captured[flip() ? "b" : "w"]);
		for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
			let p = each_array_2[$$index_2];
			$$renderer.push(`<!---->${escape_html(GLYPH[(flip() ? "w" : "b") + p])}`);
		}
		$$renderer.push(`<!--]--> `);
		if (material()[0] !== material()[1]) $$renderer.push(`<!--[0--><span class="small muted">${escape_html(material()[0] > material()[1] ? "White" : "Black")} +${escape_html(Math.abs(material()[0] - material()[1]))}</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div> <aside class="side panel svelte-1kgg652"><h4 class="svelte-1kgg652">Moves</h4> <ol class="moves svelte-1kgg652"><!--[-->`);
		const each_array_3 = ensure_array_like(Array(Math.ceil(v().history.length / 2)));
		for (let i = 0, $$length = each_array_3.length; i < $$length; i++) {
			var _v$history;
			each_array_3[i];
			$$renderer.push(`<li class="svelte-1kgg652"><span class="svelte-1kgg652">${escape_html(v().history[i * 2])}</span><span class="svelte-1kgg652">${escape_html((_v$history = v().history[i * 2 + 1]) !== null && _v$history !== void 0 ? _v$history : "")}</span></li>`);
		}
		$$renderer.push(`<!--]--></ol> `);
		if (tip()) $$renderer.push(`<!--[0--><p class="tip small svelte-1kgg652">🎓 ${escape_html(tip())}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (!v().over && v().mySeat >= 0) {
			$$renderer.push(`<!--[0--><div class="row">`);
			if (v().vsBot) $$renderer.push(`<!--[0--><button class="btn small">↩️ Undo</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <button class="btn small ghost">🏳️ Resign</button></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></aside></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		HostBar($$renderer, {});
		$$renderer.push(`<!----> `);
		Err($$renderer, {});
		$$renderer.push(`<!----></div>`);
	});
}
export { Chess_1 as default };

//# sourceMappingURL=Chess.js.map