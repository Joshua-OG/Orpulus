import { t as BASE } from "./base.js";
import { St as attr, r as bind_props } from "./server2.js";
import "./navigation.js";
// src/lib/components/ContentMeta.svelte
function ContentMeta($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { kind, id = null, title = "", rating = "family", shared = true, getData, user } = $$props;
		$$renderer.push(`<div class="panel stack"><div class="grid two"><div><label for="t">Title</label><input id="t"${attr("value", title)} maxlength="80" placeholder="My amazing pack"/></div> <div><label for="r">Rating</label> `);
		$$renderer.select({
			id: "r",
			value: rating
		}, ($$renderer) => {
			$$renderer.option({ value: "family" }, ($$renderer) => {
				$$renderer.push(`🟢 Family`);
			});
			$$renderer.option({ value: "teen" }, ($$renderer) => {
				$$renderer.push(`🟡 Party 13+`);
			});
			if (user === null || user === void 0 ? void 0 : user.adultOk) {
				$$renderer.push("<!--[0-->");
				$$renderer.option({ value: "adult" }, ($$renderer) => {
					$$renderer.push(`🔴 Adults 18+`);
				});
				$$renderer.option({ value: "intimate" }, ($$renderer) => {
					$$renderer.push(`🔥 Intimate 18+`);
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		});
		$$renderer.push(`</div></div> <label class="inline"><input type="checkbox"${attr("checked", shared, true)}/> Share with the household (otherwise only you can use it)</label> <div class="row"><button class="btn primary"${attr("disabled", !title.trim(), true)}>💾 Save</button> `);
		if (id) $$renderer.push(`<!--[0--><button class="btn ghost">Delete</button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
		bind_props($$props, {
			id,
			title,
			rating,
			shared
		});
	});
}
// src/routes/create/load.js
async function loadItem(url) {
	const id = url.searchParams.get("id");
	if (!id) return null;
	const r = await fetch(`${BASE}/api/content/${id}`);
	if (!r.ok) return null;
	return (await r.json()).item;
}
export { ContentMeta as n, loadItem as t };

//# sourceMappingURL=load.js.map