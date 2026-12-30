import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, s as head, t as attr_class } from "../../../chunks/server2.js";
import "../../../chunks/base.js";
import "../../../chunks/index-server.js";
import "../../../chunks/navigation.js";
import "../../../chunks/room.svelte.js";
import { t as AvatarPicker } from "../../../chunks/AvatarPicker.js";
// src/routes/profile/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const user = derived(() => data.user);
		let form = {
			displayName: "",
			avatar: "🙂",
			color: "#8b5cf6"
		};
		let pw = {
			currentPassword: "",
			newPassword: ""
		};
		let pin = {
			pin: "",
			currentPin: ""
		};
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("maq4gq", $$renderer, ($$renderer) => {
				$$renderer.title(($$renderer) => {
					$$renderer.push(`<title>Profile · orpulus.com/games</title>`);
				});
			});
			if (user()) {
				$$renderer.push(`<!--[0--><div class="container"><h1><span class="avatar lg"${attr_style(`background:${stringify(user().color)}33`)}>${escape_html(user().avatar)}</span> ${escape_html(user().displayName)}</h1> `);
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="grid two"><div class="panel stack"><h3>Profile</h3> <div><label for="dn">Display name</label><input id="dn"${attr("value", form.displayName)} maxlength="32"/></div> `);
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
				$$renderer.push(`<!----> <button class="btn primary">Save profile</button> <p class="small dim">Username: @${escape_html(user().username)} · Role: ${escape_html(user().role)}</p></div> <div class="stack"><div class="panel stack"><h3>Content settings</h3> `);
				if (user().role === "child") $$renderer.push(`<!--[0--><p class="muted">👶 Kid's profile — only family games are shown. An admin can change this.</p>`);
				else $$renderer.push(`<!--[-1--><label class="inline"><input type="checkbox"${attr("checked", user().adultOk, true)}/> Show 18+ games (drinking, spicy party, intimate)</label> <p class="small dim">You confirm you're 18 or older. Intimate games also need a PIN.</p>`);
				$$renderer.push(`<!--]--></div> `);
				if (user().adultOk) {
					$$renderer.push(`<!--[0--><div class="panel stack" id="pin"><h3>🔒 Intimate PIN</h3> <p class="small muted">Keeps intimate games hidden behind a PIN, even on a shared device. Unlocking lasts 2 hours.</p> `);
					if (user().hasPin) {
						$$renderer.push(`<!--[0--><div class="row"><span${attr_class(`badge ${user().pinUnlocked ? "good" : ""}`, "svelte-maq4gq")}>${escape_html(user().pinUnlocked ? "🔓 Unlocked" : "🔒 Locked")}</span> `);
						if (user().pinUnlocked) $$renderer.push(`<!--[0--><button class="btn small">Lock now</button>`);
						else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--></div> `);
						if (!user().pinUnlocked) $$renderer.push(`<!--[0--><div class="row"><input type="password" inputmode="numeric" placeholder="PIN"${attr("value", pin.pin)} style="max-width:10rem"/><button class="btn">Unlock</button></div>`);
						else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--> <details><summary class="small muted">Change or remove PIN</summary> <div class="stack mt"><input type="password" inputmode="numeric" placeholder="Current PIN"${attr("value", pin.currentPin)}/> <input type="password" inputmode="numeric" placeholder="New PIN (4–8 digits)"${attr("value", pin.pin)}/> <div class="row"><button class="btn small">Change PIN</button><button class="btn small bad">Remove PIN</button></div></div></details>`);
					} else $$renderer.push(`<!--[-1--><div class="row"><input type="password" inputmode="numeric" placeholder="New PIN (4–8 digits)"${attr("value", pin.pin)} style="max-width:14rem"/><button class="btn primary">Set PIN</button></div>`);
					$$renderer.push(`<!--]--></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="panel stack"><h3>Password</h3> <input type="password" placeholder="Current password"${attr("value", pw.currentPassword)} autocomplete="current-password"/> <input type="password" placeholder="New password (8+)"${attr("value", pw.newPassword)} autocomplete="new-password"/> <button class="btn"${attr("disabled", !pw.newPassword, true)}>Change password</button></div></div></div> `);
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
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