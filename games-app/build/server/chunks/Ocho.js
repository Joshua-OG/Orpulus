import { At as escape_html, St as attr, i as derived, o as ensure_array_like } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Ocho.svelte
function Ocho($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const myTurn = derived(() => v().actor === room.me && !tv);
		let color = "Ruby";
		$$renderer.push(`<section class="panel table svelte-kpe2f7"><div><div class="muted small">Discard pile</div> <div class="card face svelte-kpe2f7"${attr("data-color", v().top.color)}>${escape_html(v().top.rank)}<small class="svelte-kpe2f7">${escape_html(v().top.color)}</small></div></div> <div aria-live="polite"><h2>${escape_html(myTurn() ? "Your turn" : nameOf(v().actor) + "’s turn")}</h2> <p>Match <b>${escape_html(v().color)}</b> or <b>${escape_html(v().top.rank)}</b>, or play a wild.</p> `);
		if (v().lastMove) $$renderer.push(`<!--[0--><p>${escape_html(v().lastMove)}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <!--[-->`);
		const each_array = ensure_array_like(v().counts);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let p = each_array[$$index];
			$$renderer.push(`<span class="chip">${escape_html(nameOf(p.id))} · ${escape_html(p.count)} ${escape_html(p.count === 1 ? "card" : "cards")}</span>`);
		}
		$$renderer.push(`<!--]--></div></section> `);
		if (!tv) {
			$$renderer.push(`<!--[0--><h2>Your hand</h2> `);
			if (v().hand.some((c) => c.color === "Wild")) {
				$$renderer.push(`<!--[0--><label>Color to call with a wild `);
				$$renderer.select({ value: color }, ($$renderer) => {
					$$renderer.push(`<!--[-->`);
					const each_array_1 = ensure_array_like(v().colors);
					for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
						let c = each_array_1[$$index_1];
						$$renderer.option({}, c);
					}
					$$renderer.push(`<!--]-->`);
				});
				$$renderer.push(`</label>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="hand svelte-kpe2f7"><!--[-->`);
			const each_array_2 = ensure_array_like(v().hand);
			for (let i = 0, $$length = each_array_2.length; i < $$length; i++) {
				let c = each_array_2[i];
				$$renderer.push(`<button class="card svelte-kpe2f7"${attr("data-color", c.color)}${attr("disabled", !myTurn() || !c.legal, true)}${attr("aria-label", "Play " + c.color + (c.color === "Wild" ? "" : " " + c.rank))}>${escape_html(c.rank)}<small class="svelte-kpe2f7">${escape_html(c.color)}</small></button>`);
			}
			$$renderer.push(`<!--]--></div> <button class="btn primary mt"${attr("disabled", !myTurn(), true)}>Draw one and pass</button>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		Err($$renderer, {});
		$$renderer.push(`<!---->`);
	});
}
export { Ocho as default };

//# sourceMappingURL=Ocho.js.map