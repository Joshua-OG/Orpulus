import { At as escape_html, St as attr, i as derived, o as ensure_array_like } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { n as act, t as Err } from "./Err.js";
// src/lib/games/ui/DatePlan.svelte
function DatePlan($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { tv = false } = $$props;
		const v = derived(() => room.view);
		const itinerary = derived(() => v().plan ? ["Our date night", ...v().stages.map(([label], i) => label + " · " + (v().selected[i] || "Decide together"))].join("\n") : "");
		if (v().plan) {
			$$renderer.push(`<!--[0--><h1 class="gradient-text">Our date night</h1> <div class="itinerary svelte-cqruib"><!--[-->`);
			const each_array = ensure_array_like(v().stages);
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				let [label] = each_array[i];
				$$renderer.push(`<section class="panel"><h2>${escape_html(label)}</h2><p aria-live="polite" class="svelte-cqruib">${escape_html(v().selected[i] || "Decide together")}</p> `);
				if (!tv && v().plan[i].length > 1) {
					$$renderer.push(`<!--[0--><label>Choose a shared pick for ${escape_html(label.toLowerCase())} `);
					$$renderer.select({
						value: v().selected[i],
						onchange: (e) => act("choose", {
							stage: i,
							choice: e.currentTarget.value
						})
					}, ($$renderer) => {
						$$renderer.push(`<!--[-->`);
						const each_array_1 = ensure_array_like(v().plan[i]);
						for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
							let choice = each_array_1[$$index];
							$$renderer.option({ value: choice }, ($$renderer) => {
								$$renderer.push(`${escape_html(choice)}`);
							});
						}
						$$renderer.push(`<!--]-->`);
					});
					$$renderer.push(`</label>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></section>`);
			}
			$$renderer.push(`<!--]--></div> `);
			if (!tv) $$renderer.push(`<!--[0--><a class="btn mt" download="our-date-night.txt"${attr("href", "data:text/plain;charset=utf-8," + encodeURIComponent(itinerary()))}>Save itinerary</a>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (!tv && room.isHost) $$renderer.push(`<!--[0--><button class="btn primary mt">Finish date plan</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else if (tv || v().locked) {
			$$renderer.push(`<!--[1--><div class="panel center"><h1>Date night for two</h1><p>${escape_html(v().ready)} of 2 plans locked in</p><p>Your shared picks appear here when both phones are ready.</p> `);
			if (!tv) $$renderer.push(`<!--[0--><button class="btn">Edit my picks</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else {
			$$renderer.push(`<!--[-1--><h1>Plan our date</h1><p>Pick every option you’d enjoy. Only shared picks appear on the TV.</p> <!--[-->`);
			const each_array_2 = ensure_array_like(v().stages);
			for (let i = 0, $$length = each_array_2.length; i < $$length; i++) {
				let [label, choices] = each_array_2[i];
				$$renderer.push(`<section class="panel mt"><h2>${escape_html(label)}</h2><div class="picks svelte-cqruib"><!--[-->`);
				const each_array_3 = ensure_array_like(choices);
				for (let $$index_2 = 0, $$length = each_array_3.length; $$index_2 < $$length; $$index_2++) {
					var _v$mine$i;
					let choice = each_array_3[$$index_2];
					$$renderer.push(`<button class="btn svelte-cqruib"${attr("aria-pressed", ((_v$mine$i = v().mine[i]) === null || _v$mine$i === void 0 ? void 0 : _v$mine$i.includes(choice)) || false)}>${escape_html(choice)}</button>`);
				}
				$$renderer.push(`<!--]--></div></section>`);
			}
			$$renderer.push(`<!--]--> <button class="btn primary mt"${attr("disabled", !v().stages.every((_, i) => {
				var _v$mine$i2;
				return (_v$mine$i2 = v().mine[i]) === null || _v$mine$i2 === void 0 ? void 0 : _v$mine$i2.length;
			}), true)}>Lock my picks</button>`);
		}
		$$renderer.push(`<!--]--> `);
		Err($$renderer, {});
		$$renderer.push(`<!---->`);
	});
}
export { DatePlan as default };

//# sourceMappingURL=DatePlan.js.map