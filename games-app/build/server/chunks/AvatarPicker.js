import { At as escape_html, St as attr, l as stringify, n as attr_style, o as ensure_array_like, r as bind_props, t as attr_class } from "./server2.js";
// src/lib/components/AvatarPicker.svelte
function AvatarPicker($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { avatar = "🙂", color = "#8b5cf6", showColor = true } = $$props;
		const AVATARS = [
			"🙂",
			"😎",
			"🤠",
			"🥳",
			"🤓",
			"😈",
			"👻",
			"🤖",
			"👽",
			"🦊",
			"🐼",
			"🐸",
			"🦁",
			"🐙",
			"🦄",
			"🐯",
			"🐨",
			"🐵",
			"🐧",
			"🦉",
			"🐢",
			"🦋",
			"🐳",
			"🦖",
			"🐝",
			"🌵",
			"🍕",
			"🌮",
			"🍩",
			"⚡",
			"🔥",
			"🌈",
			"👑",
			"💎",
			"🎸",
			"🚀"
		];
		const COLORS = [
			"#f43f5e",
			"#f97316",
			"#eab308",
			"#22c55e",
			"#06b6d4",
			"#3b82f6",
			"#8b5cf6",
			"#ec4899",
			"#14b8a6",
			"#a3e635"
		];
		$$renderer.push(`<div class="picker svelte-19cetml"><!--[-->`);
		const each_array = ensure_array_like(AVATARS);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let a = each_array[$$index];
			$$renderer.push(`<button type="button"${attr_class("av svelte-19cetml", void 0, { "on": a === avatar })}>${escape_html(a)}</button>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (showColor) {
			$$renderer.push(`<!--[0--><div class="row mt"><!--[-->`);
			const each_array_1 = ensure_array_like(COLORS);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let c = each_array_1[$$index_1];
				$$renderer.push(`<button type="button"${attr_class("dot svelte-19cetml", void 0, { "on": c === color })}${attr_style(`background:${stringify(c)}`)}${attr("aria-label", `color ${stringify(c)}`)}></button>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		bind_props($$props, {
			avatar,
			color
		});
	});
}
export { AvatarPicker as t };

//# sourceMappingURL=AvatarPicker.js.map