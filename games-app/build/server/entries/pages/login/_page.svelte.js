import { At as escape_html, St as attr, l as stringify, s as head } from "../../../chunks/server2.js";
import { t as BASE } from "../../../chunks/base.js";
import "../../../chunks/navigation.js";
import "../../../chunks/state.js";
import "../../../chunks/room.svelte.js";
// src/routes/login/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let username = typeof localStorage !== "undefined" ? localStorage.getItem("gjl_last_user") || "" : "";
		let password = "";
		let busy = false;
		head("1x05zx6", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Sign in · orpulus.com/games</title>`);
			});
		});
		$$renderer.push(`<div class="narrow"><form class="panel pad-lg glow stack"><h1>Welcome back 👋</h1> `);
		if (data.setupNeeded) $$renderer.push(`<!--[0--><div class="alert info">No accounts yet — <a${attr("href", `${stringify(BASE)}/register`)}>create the admin account</a>.</div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div><label for="u">Username</label><input id="u"${attr("value", username)} autocomplete="username" autocapitalize="none" spellcheck="false" required=""/></div> <div><label for="p">Password</label><input id="p" type="password"${attr("value", password)} autocomplete="current-password" required=""/></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <button class="btn primary large"${attr("disabled", busy, true)}>${escape_html("Sign in")}</button> <p class="small dim center">🔒 You'll stay signed in on this device. Use <b>Log out</b> on shared devices.</p> <p class="muted small center">New here? <a${attr("href", `${stringify(BASE)}/register`)}>Create an account</a> (you'll need the invite code). Just joining a friend's game? <a${attr("href", `${stringify(BASE)}/join`)}>No account needed</a>.</p></form></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map