import { At as escape_html, St as attr, l as stringify, s as head } from "../../../chunks/server2.js";
import { t as BASE } from "../../../chunks/base.js";
import "../../../chunks/navigation.js";
import { t as page } from "../../../chunks/state.js";
import "../../../chunks/room.svelte.js";
import { t as AvatarPicker } from "../../../chunks/AvatarPicker.js";
// src/routes/register/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let form = {
			username: "",
			displayName: "",
			password: "",
			code: page.url.searchParams.get("code") || "",
			avatar: "😎",
			color: "#8b5cf6",
			adultOk: false,
			role: "member"
		};
		let busy = false;
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("52fghe", $$renderer, ($$renderer) => {
				$$renderer.title(($$renderer) => {
					$$renderer.push(`<title>Create account · orpulus.com/games</title>`);
				});
			});
			$$renderer.push(`<div class="narrow"><form class="panel pad-lg glow stack"><h1>${escape_html(data.setupNeeded ? "🛠️ Set up your game server" : "🎟️ Create a host account")}</h1> `);
			if (data.setupNeeded) $$renderer.push(`<!--[0--><div class="alert info">This first account becomes the <b>admin</b>. You'll get an invite code to share with family and friends.</div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="grid two"><div><label for="u">Username</label><input id="u"${attr("value", form.username)} autocomplete="username" required="" minlength="3" maxlength="24"/></div> <div><label for="d">Display name</label><input id="d"${attr("value", form.displayName)}${attr("placeholder", form.username)} maxlength="32"/></div></div> <div><label for="p">Password (8+ characters)</label><input id="p" type="password"${attr("value", form.password)} autocomplete="new-password" required="" minlength="8"/></div> `);
			if (data.setupNeeded) $$renderer.push(`<!--[0--><div><label for="setup">Administrator setup code</label><input id="setup" type="password"${attr("value", form.code)} required="" autocomplete="off"/></div>`);
			else $$renderer.push(`<!--[-1--><div><label for="c">Invite code</label><input id="c"${attr("value", form.code)} required="" placeholder="Ask whoever runs this server"/></div>`);
			$$renderer.push(`<!--]--> <div role="group" aria-labelledby="av-l"><span id="av-l" class="label">Avatar</span>`);
			AvatarPicker($$renderer, {
				get avatar() {
					return form.avatar;
				},
				set avatar($$value) {
					form.avatar = $$value;
					$$settled = false;
				},
				get color() {
					return form.color;
				},
				set color($$value) {
					form.color = $$value;
					$$settled = false;
				}
			});
			$$renderer.push(`<!----></div> `);
			if (!data.setupNeeded) $$renderer.push(`<!--[0--><label class="inline"><input type="checkbox"${attr("checked", form.role === "child", true)}/> This is a kid's profile (family games only)</label>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (form.role !== "child") $$renderer.push(`<!--[0--><label class="inline"><input type="checkbox"${attr("checked", form.adultOk, true)}/> I'm 18 or older and want to see 18+ games (drinking, spicy). You can change this later.</label>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <button class="btn primary large"${attr("disabled", busy, true)}>${escape_html("Create account")}</button> <p class="muted small center">Already have one? <a${attr("href", `${stringify(BASE)}/login`)}>Sign in</a></p></form></div>`);
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map