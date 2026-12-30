import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, t as attr_class } from "../../chunks/server2.js";
import { t as BASE } from "../../chunks/base.js";
import { t as page } from "../../chunks/state.js";
import { r as onNavigate } from "../../chunks/navigation.js";
import "../../chunks/index-server.js";
import "../../chunks/room.svelte.js";
import { i as reducedMotion } from "../../chunks/fx.js";
// src/routes/+layout.svelte
function _layout($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { children, data } = $$props;
		onNavigate((navigation) => {
			var _navigation$from, _navigation$to;
			if (!document.startViewTransition || reducedMotion()) return;
			if (((_navigation$from = navigation.from) === null || _navigation$from === void 0 ? void 0 : _navigation$from.url.pathname) === ((_navigation$to = navigation.to) === null || _navigation$to === void 0 ? void 0 : _navigation$to.url.pathname)) return;
			return new Promise((resolve) => {
				document.startViewTransition(async () => {
					resolve();
					await navigation.complete;
				});
			});
		});
		let menuOpen = false;
		const tv = derived(() => page.url.pathname.endsWith("/tv") || page.url.searchParams.has("fullscreen"));
		const inRoom = derived(() => page.url.pathname.startsWith(BASE + "/r/"));
		const path = derived(() => page.url.pathname.slice(6) || "/");
		const showTabs = derived(() => !tv() && !inRoom() && !path().startsWith("/play/"));
		const here = (href) => href === "/" ? path() === "/" || path().startsWith("/play/") : path() === href || path().startsWith(href + "/");
		const tabs = derived(() => [
			{
				href: "/",
				icon: "🎲",
				label: "Library"
			},
			{
				href: "/join",
				icon: "📱",
				label: "Join"
			},
			...data.user ? [
				{
					href: "/create",
					icon: "✨",
					label: "Create"
				},
				{
					href: "/leaderboard",
					icon: "🏆",
					label: "Ranks"
				},
				{
					href: "/profile",
					icon: data.user.avatar,
					label: "Me"
				}
			] : [{
				href: "/login",
				icon: "👤",
				label: "Sign in"
			}]
		]);
		if (!tv()) {
			$$renderer.push(`<!--[0--><header${attr_class("top svelte-12qhfyh", void 0, { "room": inRoom() })}><div class="container row between"><a${attr("href", `${stringify(BASE)}/`)} class="logo svelte-12qhfyh" aria-label="Home"><img${attr("src", `${stringify(BASE)}/favicon.svg`)} alt="" width="30" height="30" class="svelte-12qhfyh"/> <span><b>Orpulus</b><span class="dim">Games</span></span></a> <nav${attr_class("row links svelte-12qhfyh", void 0, { "open": menuOpen })}><a${attr("href", `${stringify(BASE)}/`)}${attr("aria-current", here("/") ? "page" : void 0)} class="svelte-12qhfyh">Library</a> <a${attr("href", `${stringify(BASE)}/join`)}${attr("aria-current", here("/join") ? "page" : void 0)} class="svelte-12qhfyh">Join</a> `);
			if (data.user) {
				$$renderer.push(`<!--[0--><a${attr("href", `${stringify(BASE)}/create`)}${attr("aria-current", here("/create") ? "page" : void 0)} class="svelte-12qhfyh">Create</a> <a${attr("href", `${stringify(BASE)}/leaderboard`)}${attr("aria-current", here("/leaderboard") ? "page" : void 0)} class="svelte-12qhfyh">Leaderboard</a> `);
				if (data.user.role === "admin") $$renderer.push(`<!--[0--><a${attr("href", `${stringify(BASE)}/admin`)}${attr("aria-current", here("/admin") ? "page" : void 0)} class="svelte-12qhfyh">Admin</a>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <a${attr("href", `${stringify(BASE)}/profile`)} class="me svelte-12qhfyh"${attr("aria-current", here("/profile") ? "page" : void 0)}><span class="avatar"${attr_style(`background:${stringify(data.user.color)}33`)}>${escape_html(data.user.avatar)}</span> <span>${escape_html(data.user.displayName)}</span> `);
				if (data.user.pinUnlocked) $$renderer.push(`<!--[0--><span title="Intimate games unlocked">🔓</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></a> <button class="btn small ghost">Log out</button>`);
			} else $$renderer.push(`<!--[-1--><a${attr("href", `${stringify(BASE)}/login`)} class="btn small svelte-12qhfyh">Sign in</a>`);
			$$renderer.push(`<!--]--></nav> <button class="btn small ghost burger svelte-12qhfyh" aria-label="Menu"${attr("aria-expanded", menuOpen)}>${escape_html("☰")}</button></div></header> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <main${attr_class("svelte-12qhfyh", void 0, {
			"tv": tv(),
			"in-room": inRoom(),
			"has-tabs": showTabs()
		})}>`);
		children($$renderer);
		$$renderer.push(`<!----></main> `);
		if (!tv() && !inRoom()) $$renderer.push(`<!--[0--><footer${attr_class("container small dim center svelte-12qhfyh", void 0, { "has-tabs": showTabs() })}>Made for game night · Drink responsibly, play kindly, and always respect a pass. 💜</footer>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (showTabs()) {
			$$renderer.push(`<!--[0--><nav class="tabbar svelte-12qhfyh" aria-label="Main"><!--[-->`);
			const each_array = ensure_array_like(tabs());
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let t = each_array[$$index];
				$$renderer.push(`<a${attr("href", BASE + t.href)}${attr("aria-current", here(t.href) ? "page" : void 0)}${attr_class("svelte-12qhfyh", void 0, { "on": here(t.href) })}><span class="ti svelte-12qhfyh">${escape_html(t.icon)}</span><span class="tl">${escape_html(t.label)}</span></a>`);
			}
			$$renderer.push(`<!--]--></nav>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { _layout as default };

//# sourceMappingURL=_layout.svelte.js.map