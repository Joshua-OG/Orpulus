import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, s as head, t as attr_class } from "../../../chunks/server2.js";
import { t as BASE } from "../../../chunks/base.js";
import "../../../chunks/index-server.js";
import { t as page } from "../../../chunks/state.js";
import "../../../chunks/navigation.js";
import { t as api } from "../../../chunks/api.js";
// src/routes/admin/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let settings = null;
		let users = [];
		let err = "";
		const welcome = page.url.searchParams.has("welcome");
		async function load() {
			try {
				settings = await api("/api/admin/settings");
				users = (await api("/api/admin/users")).users;
				qbank = await api("/api/admin/questions").catch(() => null);
			} catch (e) {
				err = e.message;
			}
		}
		async function userAction(id, action, extra = {}) {
			if (action === "delete" && !confirm("Delete this account and all its data?")) return;
			if (action === "password") {
				const pw = prompt("New password (8+ characters)");
				if (!pw) return;
				extra.password = pw;
			}
			try {
				await api("/api/admin/users", {
					method: "POST",
					body: {
						id,
						action,
						...extra
					}
				});
				load();
			} catch (e) {
				alert(e.message);
			}
		}
		const inviteLink = derived(() => settings && typeof location !== "undefined" ? `${location.origin}${BASE}/register?code=${settings.signupCode}` : "");
		let nowMs = Date.now();
		const left = derived(() => {
			if (!(settings === null || settings === void 0 ? void 0 : settings.inviteExpiresAt)) return "";
			const s = Math.max(0, Math.round((settings.inviteExpiresAt - nowMs) / 1e3));
			const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
			return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m ${String(sec).padStart(2, "0")}s`;
		});
		const pct = derived(() => (settings === null || settings === void 0 ? void 0 : settings.inviteExpiresAt) ? Math.max(0, Math.min(100, (settings.inviteExpiresAt - nowMs) / (settings.inviteHours * 36e5) * 100)) : 0);
		let qbank = null;
		let qbBusy = "";
		const qbPools = derived(() => qbank ? [...qbank.pools].sort((a, b) => a.unseen - b.unseen).slice(0, 8) : []);
		const origin = typeof location !== "undefined" ? location.origin + BASE : "https://orpulus.com" + BASE;
		const codexToml = derived(() => `[mcp_servers.games]\nurl = "${origin}/mcp"\nhttp_headers = { Authorization = "Bearer PASTE-YOUR-APP-KEY" }`);
		const when = (t) => t ? new Date(t).toLocaleString() : "never";
		head("1jef3w8", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Admin · Games</title>`);
			});
		});
		$$renderer.push(`<div class="container"><h1>🛠️ Admin</h1> `);
		if (data.user && data.user.role !== "admin") {
			var _data$user$username;
			$$renderer.push(`<!--[0--><div class="alert mb">You're signed in as <b>${escape_html((_data$user$username = data.user.username) !== null && _data$user$username !== void 0 ? _data$user$username : data.user.displayName)}</b>, which isn't the admin account. <a${attr("href", `${stringify(BASE)}/login?next=/admin`)}>Sign in as the admin</a>.</div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (welcome) $$renderer.push(`<!--[0--><div class="alert good mb svelte-1jef3w8">🎉 You're the admin! Share the invite code below so family and friends can create accounts. Guests can join rooms without an account.</div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (err) $$renderer.push(`<!--[0--><div class="alert">${escape_html(err)}</div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (settings) {
			$$renderer.push(`<!--[0--><div class="grid two"><div class="panel stack"><h3>🎟️ Invite code</h3> <div class="invite svelte-1jef3w8"><div class="stack" style="flex:1;min-width:0"><!---->`);
			$$renderer.push(`<div class="huge gradient-text code svelte-1jef3w8">${escape_html(settings.signupCode)}</div>`);
			$$renderer.push(`<!----> `);
			if (!settings.signupFromEnv) $$renderer.push(`<!--[0--><div class="small muted">Changes every ${escape_html(settings.inviteHours)} hours · new code in <b>${escape_html(left())}</b></div> <div class="bar svelte-1jef3w8"><span${attr_style(`width:${stringify(pct())}%`)} class="svelte-1jef3w8"></span></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <input readonly="" aria-label="Invite link"${attr("value", inviteLink())}/> <div class="row"><button class="btn primary">📤 Share invite</button> `);
			if (!settings.signupFromEnv) $$renderer.push(`<!--[0--><button class="btn">🔄 New code now</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			if (settings.signupFromEnv) $$renderer.push(`<!--[0--><p class="small dim">Fixed code set by the SIGNUP_CODE environment variable. Remove it from .env to use rotating codes.</p>`);
			else $$renderer.push(`<!--[-1--><p class="small dim">A code someone got just before it changed still works for 15 more minutes. Guests can join rooms without any code.</p>`);
			$$renderer.push(`<!--]--></div> <div class="panel stack"><h3>📊 Server</h3> <div>👥 ${escape_html(settings.totals.users)} accounts · 🎮 ${escape_html(settings.totals.plays)} plays · 🛠️ ${escape_html(settings.totals.custom)} creations</div> <div>🟢 ${escape_html(settings.rooms.rooms)} live rooms · ${escape_html(settings.rooms.players)} players connected</div> <div>🤖 Claude AI: `);
			if (settings.ai.enabled) $$renderer.push(`<!--[0--><b class="good svelte-1jef3w8">enabled</b> (${escape_html(settings.ai.model)}) · ${escape_html(settings.aiToday)} calls today · limit ${escape_html(settings.ai.limit)}/user/day`);
			else $$renderer.push(`<!--[-1--><b class="warn svelte-1jef3w8">offline</b> — set <span class="kbd">ANTHROPIC_API_KEY</span> to enable stories, dungeon master &amp; generators. Games fall back to built-in content.`);
			$$renderer.push(`<!--]--></div></div></div> <div class="panel mt stack" id="tv"><h3 style="margin:0">📺 Living-room TV</h3> <p class="small">Open <b>${escape_html(origin)}/tv</b> and enter your room code.</p> <div class="row"><a class="btn small"${attr("href", `${stringify(BASE)}/tv`)} target="_blank">Open TV page</a></div></div> <div class="panel mt stack" id="ai-apps"><div class="row between"><h3 style="margin:0">🤖 AI apps (Claude &amp; ChatGPT)</h3> `);
			if (settings.appKey) {
				$$renderer.push("<!--[0-->");
				if (settings.appKey.lastUsed) $$renderer.push(`<!--[0--><span class="badge good svelte-1jef3w8">connected · last used ${escape_html(when(settings.appKey.lastUsed))}</span>`);
				else $$renderer.push(`<!--[-1--><span class="badge">key made ${escape_html(when(settings.appKey.created))} · no app has connected yet</span>`);
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push(`<!--[-1--><span class="badge">off</span>`);
			$$renderer.push(`<!--]--></div> <p class="small muted">Let the Claude or ChatGPT app on your PC plan game night: "what can 6 of us play in teams?", "open a Quiz Night room", "who won?". Apps can open rooms and read scores; they can't see secret cards, change accounts or open PIN-locked games.</p> <div class="row"><button class="btn primary">🔑 ${escape_html(settings.appKey ? "Make a new app key" : "Make an app key")}</button> `);
			if (settings.appKey) $$renderer.push(`<!--[0--><button class="btn ghost">Disconnect apps</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="grid two"><div class="stack"><h4 style="margin:0">Claude app</h4> <ol class="small steps svelte-1jef3w8"><li>In Claude, open <b>Settings → Connectors</b> and choose <b>Add custom connector</b>.</li> <li>Name it <b>Games</b> and paste this address: <input readonly="" aria-label="Connector address"${attr("value", `${stringify(origin)}/mcp`)} class="mt"/></li> <li>Under <b>Request headers</b>, add a header named <span class="kbd">Authorization</span> with this value: <input readonly="" aria-label="Authorization header value"${attr("value", `Bearer ${stringify("PASTE-YOUR-APP-KEY")}`)} class="mt"/></li> <li>Leave the sign-in (OAuth) boxes empty, then add it and turn it on in a chat.</li></ol> `);
			$$renderer.push(`<!--[0--><p class="small muted">The key is shown only once. If you didn't save it, make a new one and the boxes here fill in.</p>`);
			$$renderer.push(`<!--]--></div> <div class="stack"><h4 style="margin:0">ChatGPT app (Codex)</h4> <ol class="small steps svelte-1jef3w8"><li>Open <span class="kbd">%USERPROFILE%\\.codex\\config.toml</span> (create it if it's missing).</li> <li>Add these lines and restart the app:</li></ol> <textarea readonly="" aria-label="Codex settings" rows="3" class="mono small svelte-1jef3w8">`);
			const $$body = escape_html(codexToml());
			if ($$body) $$renderer.push(`${$$body}`);
			$$renderer.push(`</textarea></div></div></div> `);
			if (qbank) {
				$$renderer.push(`<!--[0--><div class="panel mt stack" id="questions"><div class="row between"><h3 style="margin:0">🧠 Question pools</h3> `);
				if (qbank.ai) $$renderer.push(`<!--[0--><span class="badge good svelte-1jef3w8">server AI on</span>`);
				else $$renderer.push(`<!--[-1--><span class="badge">server AI off</span>`);
				$$renderer.push(`<!--]--></div> <p class="small muted">Games always serve questions this group hasn't seen yet first. "Unseen" is how many are left before repeats start.</p> <div class="alert small"><b>Add new questions from the Claude app:</b> with the Games connector above turned on, say for example <i>"Add 30 new science trivia questions to orpulus.com/games"</i> or <i>"Top up whichever game pools are running low"</i>. Claude writes them; this site checks and de-duplicates them.</div> <label class="row small"><input type="checkbox"${attr("checked", qbank.auto, true)}${attr("disabled", !qbank.ai || false, true)} style="width:auto"/> Auto top-up: every 3 hours the server's AI adds 20 questions to the pools running lowest (under ${escape_html(qbank.lowWater)} unseen).</label> `);
				if (!qbank.ai) $$renderer.push(`<!--[0--><p class="tiny dim">Needs <span class="kbd">ANTHROPIC_API_KEY</span> on the server. Until then, use the Claude app as above.</p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (qbank.lastRun) $$renderer.push(`<!--[0--><p class="tiny dim">Last auto top-up ${escape_html(when(qbank.lastRun.at))}: ${escape_html(qbank.lastRun.results.length ? qbank.lastRun.results.map((r) => `${r.pool} +${r.added}${r.error ? ` (${r.error})` : ""}`).join(", ") : "nothing was low")}</p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="scroll-x"><table><thead><tr><th>Pool</th><th>Total</th><th>Added</th><th>Unseen</th><th></th></tr></thead><tbody><!--[-->`);
				const each_array = ensure_array_like(qbPools());
				for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
					let p = each_array[$$index];
					$$renderer.push(`<tr><td>${escape_html(p.label)} <span class="dim tiny">${escape_html(p.group)}${escape_html(p.adult ? " · 21+" : "")}</span></td><td>${escape_html(p.total)}</td><td>${escape_html(p.added || "—")}</td><td${attr_class("svelte-1jef3w8", void 0, { "warn": p.unseen < qbank.lowWater })}>${escape_html(p.unseen)}</td><td class="nowrap">`);
					if (qbank.ai) $$renderer.push(`<!--[0--><button class="btn small"${attr("disabled", false, true)}>${escape_html(qbBusy === p.id ? "Writing…" : "✨ Add 20")}</button>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					if (p.added) $$renderer.push(`<!--[0--><button class="btn small ghost"${attr("disabled", false, true)}>Remove added</button>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></td></tr>`);
				}
				$$renderer.push(`<!--]--></tbody></table></div> <div class="row"><button class="btn small ghost">${escape_html(`Show all ${qbank.pools.length} pools`)}</button></div></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="panel mt"><h3>Accounts</h3> <div class="scroll-x"><table><thead><tr><th>User</th><th>Role</th><th>18+</th><th>Plays</th><th></th></tr></thead><tbody><!--[-->`);
			const each_array_1 = ensure_array_like(users);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let u = each_array_1[$$index_1];
				$$renderer.push(`<tr><td>${escape_html(u.avatar)} ${escape_html(u.displayName)} <span class="dim small">@${escape_html(u.username)}</span></td><td>`);
				$$renderer.select({
					"aria-label": "Role",
					value: u.role,
					onchange: (e) => userAction(u.id, "role", { role: e.currentTarget.value }),
					style: "width:auto;min-height:34px;padding:0.2rem 0.5rem"
				}, ($$renderer) => {
					$$renderer.option({ value: "admin" }, ($$renderer) => {
						$$renderer.push(`Admin`);
					});
					$$renderer.option({ value: "member" }, ($$renderer) => {
						$$renderer.push(`Member`);
					});
					$$renderer.option({ value: "child" }, ($$renderer) => {
						$$renderer.push(`Child (family only)`);
					});
				});
				$$renderer.push(`</td><td>${escape_html(u.adultOk ? "✅" : "—")}</td><td>${escape_html(u.plays)}</td><td class="nowrap"><button class="btn small ghost">Reset password</button> <button class="btn small ghost">Reset PIN</button> `);
				if (u.id !== data.user.id) $$renderer.push(`<!--[0--><button class="btn small ghost">Delete</button>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></td></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map