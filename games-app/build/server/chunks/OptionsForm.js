import { At as escape_html, St as attr, l as stringify, o as ensure_array_like, r as bind_props, t as attr_class } from "./server2.js";
import { t as BASE } from "./base.js";
import "./index-server.js";
// src/lib/components/OptionsForm.svelte
function OptionsForm($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { options = [], values = {}, disabled = false, onchange } = $$props;
		let customLists = {};
		function set(key, v) {
			values = {
				...values,
				[key]: v
			};
			onchange === null || onchange === void 0 || onchange(values);
		}
		if (options.length) {
			$$renderer.push(`<!--[0--><div class="opts svelte-1vlta4s"><!--[-->`);
			const each_array = ensure_array_like(options);
			for (let $$index_2 = 0, $$length = each_array.length; $$index_2 < $$length; $$index_2++) {
				let o = each_array[$$index_2];
				$$renderer.push(`<div${attr_class("field svelte-1vlta4s", void 0, { "wide": o.type === "text" })}>`);
				if (o.type === "toggle") $$renderer.push(`<!--[0--><label class="inline"><input type="checkbox"${attr("checked", !!values[o.key], true)}${attr("disabled", disabled, true)}/> ${escape_html(o.label)}</label>`);
				else {
					$$renderer.push(`<!--[-1--><label${attr("for", `opt-${stringify(o.key)}`)}>${escape_html(o.label)}</label> `);
					if (o.type === "select") {
						$$renderer.push("<!--[0-->");
						$$renderer.select({
							id: `opt-${stringify(o.key)}`,
							value: values[o.key],
							disabled,
							onchange: (e) => set(o.key, e.currentTarget.value)
						}, ($$renderer) => {
							$$renderer.push(`<!--[-->`);
							const each_array_1 = ensure_array_like(o.choices);
							for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
								let c = each_array_1[$$index];
								$$renderer.option({ value: c.value }, ($$renderer) => {
									$$renderer.push(`${escape_html(c.label)}`);
								});
							}
							$$renderer.push(`<!--]-->`);
						});
					} else if (o.type === "number") $$renderer.push(`<!--[1--><input${attr("id", `opt-${stringify(o.key)}`)} type="number"${attr("min", o.min)}${attr("max", o.max)}${attr("value", values[o.key])}${attr("disabled", disabled, true)}/>`);
					else if (o.type === "text") {
						$$renderer.push(`<!--[2--><textarea${attr("id", `opt-${stringify(o.key)}`)} rows="3"${attr("placeholder", o.help)}${attr("disabled", disabled, true)}>`);
						const $$body = escape_html(values[o.key]);
						if ($$body) $$renderer.push(`${$$body}`);
						$$renderer.push(`</textarea>`);
					} else if (o.type === "custom") {
						var _values$o$key;
						$$renderer.push("<!--[3-->");
						$$renderer.select({
							id: `opt-${stringify(o.key)}`,
							value: (_values$o$key = values[o.key]) !== null && _values$o$key !== void 0 ? _values$o$key : "",
							disabled,
							onchange: (e) => set(o.key, e.currentTarget.value)
						}, ($$renderer) => {
							$$renderer.option({ value: "" }, ($$renderer) => {
								$$renderer.push(`— none —`);
							});
							$$renderer.push(`<!--[-->`);
							const each_array_2 = ensure_array_like(customLists[o.kind] || []);
							for (let $$index_1 = 0, $$length = each_array_2.length; $$index_1 < $$length; $$index_1++) {
								let item = each_array_2[$$index_1];
								$$renderer.option({ value: String(item.id) }, ($$renderer) => {
									$$renderer.push(`${escape_html(item.title)} · by ${escape_html(item.owner_name)}`);
								});
							}
							$$renderer.push(`<!--]-->`);
						});
						$$renderer.push(` `);
						if (customLists[o.kind] && !customLists[o.kind].length) $$renderer.push(`<!--[0--><div class="help">Nothing saved yet — make one in <a${attr("href", `${stringify(BASE)}/create`)}>Create</a>.</div>`);
						else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]-->`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				}
				$$renderer.push(`<!--]--></div>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { values });
	});
}
export { OptionsForm as t };

//# sourceMappingURL=OptionsForm.js.map