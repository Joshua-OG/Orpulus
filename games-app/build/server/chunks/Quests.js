import { At as escape_html, i as derived, o as ensure_array_like } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { r as nameOf, t as Err } from "./Err.js";
// src/lib/games/ui/Quests.svelte
function Quests($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		let role = 0;
		$$renderer.push(`<div class="panel">`);
		if (v().done) {
			$$renderer.push(`<!--[0--><h2>Campaign ending</h2><p>${escape_html(v().ending)}</p><p>${escape_html(v().wins)} of 4 encounters won</p> `);
			if (!tv && room.isHost) $$renderer.push(`<!--[0--><button class="btn primary">Finish campaign</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push(`<!--[-1--><p>Encounter ${escape_html(v().log.length + 1)} of 4 · ${escape_html(nameOf(v().actor))} leads</p><h2>${escape_html(v().scene[0])}</h2><p>${escape_html(v().scene[1])}</p> `);
			if (!tv && v().actor === room.me) {
				$$renderer.push("<!--[0-->");
				if (v().role === void 0) {
					$$renderer.push(`<!--[0--><label>Choose your class `);
					$$renderer.select({ value: role }, ($$renderer) => {
						$$renderer.option({ value: 0 }, ($$renderer) => {
							$$renderer.push(`Fighter · Strength`);
						});
						$$renderer.option({ value: 1 }, ($$renderer) => {
							$$renderer.push(`Bard · Charm`);
						});
						$$renderer.option({ value: 2 }, ($$renderer) => {
							$$renderer.push(`Mage · Magic`);
						});
					});
					$$renderer.push(`</label>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="stack mt"><!--[-->`);
				const each_array = ensure_array_like(v().scene.slice(2));
				for (let i = 0, $$length = each_array.length; i < $$length; i++) {
					var _v$role;
					let action = each_array[i];
					$$renderer.push(`<button class="btn">${escape_html(action)} · ${escape_html([
						"Strength",
						"Charm",
						"Magic"
					][i])} +${escape_html(((_v$role = v().role) !== null && _v$role !== void 0 ? _v$role : role) === i ? 5 : 1)}</button>`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></div> <!--[-->`);
		const each_array_1 = ensure_array_like([...v().log].reverse());
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let r = each_array_1[$$index_1];
			$$renderer.push(`<p class="panel">${escape_html(nameOf(r.id))} · ${escape_html(r.choice)}<br/>d20 ${escape_html(r.die)} + ${escape_html(r.bonus)} against ${escape_html(r.target)} · ${escape_html(r.pass ? "Success" : "Setback")}</p>`);
		}
		$$renderer.push(`<!--]-->`);
		Err($$renderer, {});
		$$renderer.push(`<!---->`);
	});
}
export { Quests as default };

//# sourceMappingURL=Quests.js.map