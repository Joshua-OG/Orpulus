import { At as escape_html, St as attr, i as derived, l as stringify, n as attr_style, o as ensure_array_like, s as head, t as attr_class } from "../../../../chunks/server2.js";
import { t as BASE } from "../../../../chunks/base.js";
import "../../../../chunks/navigation.js";
import { n as CATALOG_BY_ID, r as CATEGORIES } from "../../../../chunks/catalog.js";
import { i as visible, n as canPlay } from "../../../../chunks/access.js";
import { n as familyOf } from "../../../../chunks/families.js";
import { t as RatingBadge } from "../../../../chunks/RatingBadge.js";
import { i as supportsTeams } from "../../../../chunks/teams.js";
import { t as OptionsForm } from "../../../../chunks/OptionsForm.js";
import "../../../../chunks/room.svelte.js";
import { n as ThemeLayer, t as GameIntro } from "../../../../chunks/GameIntro.js";
// src/lib/components/PinGate.svelte
function PinGate($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { user } = $$props;
		let pin = "";
		$$renderer.push(`<div class="panel pad-lg center stack gate svelte-6e3afc"><div class="huge">🔒</div> <h2>Intimate games are locked</h2> `);
		if (!user) $$renderer.push(`<!--[0--><p class="muted">Sign in with an 18+ profile to continue.</p> <a class="btn primary"${attr("href", `${stringify(BASE)}/login`)}>Sign in</a>`);
		else if (!user.adultOk) $$renderer.push(`<!--[1--><p class="muted">Turn on 18+ content in your profile first.</p> <a class="btn primary"${attr("href", `${stringify(BASE)}/profile`)}>Open profile</a>`);
		else if (!user.hasPin) $$renderer.push(`<!--[2--><p class="muted">Set a private PIN in your profile. It keeps these games hidden from anyone else using your device.</p> <a class="btn primary"${attr("href", `${stringify(BASE)}/profile#pin`)}>Set a PIN</a>`);
		else {
			$$renderer.push(`<!--[-1--><p class="muted">Enter your PIN. It stays unlocked for 2 hours on this device.</p> <form class="row center"><input type="password" inputmode="numeric" maxlength="8"${attr("value", pin)} placeholder="PIN" style="max-width:10rem;text-align:center;font-size:1.4rem" autocomplete="off"/> <button class="btn primary">Unlock</button></form> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}
// src/routes/play/[id]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const game = derived(() => data.game);
		const user = derived(() => data.user);
		const cat = derived(() => CATEGORIES.find((c) => c.id === game().category));
		const allowed = derived(() => canPlay(game(), user()));
		const versions = derived(() => {
			var _familyOf$versions, _familyOf;
			return ((_familyOf$versions = (_familyOf = familyOf(game().id)) === null || _familyOf === void 0 ? void 0 : _familyOf.versions) !== null && _familyOf$versions !== void 0 ? _familyOf$versions : []).map(([id, label]) => ({
				g: CATALOG_BY_ID[id],
				label
			})).filter((v) => v.g && visible(v.g, user()));
		});
		let values = {};
		let busy = false;
		let started = false;
		const canStart = derived(() => allowed() && (game().kind === "local" || game().kind === "room" && !!user()));
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("pcpjon", $$renderer, ($$renderer) => {
				$$renderer.title(($$renderer) => {
					$$renderer.push(`<title>${escape_html(game().name)} · orpulus.com/games</title>`);
				});
			});
			ThemeLayer($$renderer, {
				game: game(),
				quiet: started
			});
			$$renderer.push(`<!----> `);
			GameIntro($$renderer, {
				game: game(),
				active: started
			});
			$$renderer.push(`<!----> <div class="container">`);
			if (game().rating === "intimate" && !allowed()) {
				$$renderer.push("<!--[0-->");
				PinGate($$renderer, { user: user() });
			} else {
				var _cat, _cat2, _cat3;
				$$renderer.push(`<!--[-1--><div class="detail svelte-pcpjon"${attr_style(`--c:${stringify((_cat = cat()) === null || _cat === void 0 ? void 0 : _cat.color)}`)}><div class="panel pad-lg hero svelte-pcpjon"><div class="emoji float svelte-pcpjon">${escape_html(game().emoji)}</div> <div><div class="row small svelte-pcpjon"><a${attr("href", `${stringify(BASE)}/`)}>Library</a><span class="dim">/</span><span class="muted">${escape_html((_cat2 = cat()) === null || _cat2 === void 0 ? void 0 : _cat2.emoji)} ${escape_html((_cat3 = cat()) === null || _cat3 === void 0 ? void 0 : _cat3.name)}</span></div> <h1>${escape_html(game().name)}</h1> <p class="big muted">${escape_html(game().tagline)}</p> <div class="row svelte-pcpjon">`);
				RatingBadge($$renderer, {
					rating: game().rating,
					age: game().age
				});
				$$renderer.push(`<!----> <span class="badge">👥 ${escape_html(game().players[0] === game().players[1] ? game().players[0] : `${game().players[0]}–${game().players[1]}`)} players</span> <span class="badge">⏱️ ~${escape_html(game().minutes)} min</span> <span class="badge">${escape_html(game().kind === "room" ? "📱 Phones or pass-and-play · 📺 TV" : "🧍 One device")}</span> `);
				if (supportsTeams(game())) $$renderer.push(`<!--[0--><span class="badge">🤝 Team play</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div> `);
				if (versions().length > 1) {
					$$renderer.push(`<!--[0--><nav class="versions row svelte-pcpjon" aria-label="Versions of this game"><span class="small muted">🔀 Versions</span> <!--[-->`);
					const each_array = ensure_array_like(versions());
					for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
						let v = each_array[$$index];
						$$renderer.push(`<a${attr_class("chip svelte-pcpjon", void 0, { "active": v.g.id === game().id })}${attr("aria-current", v.g.id === game().id ? "page" : void 0)}${attr("href", `${stringify(BASE)}/play/${stringify(v.g.id)}`)} data-sveltekit-replacestate="" data-sveltekit-noscroll="">${escape_html(v.g.emoji)} ${escape_html(v.label)}${escape_html(canPlay(v.g, user()) ? "" : " 🔒")}</a>`);
					}
					$$renderer.push(`<!--]--></nav>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div></div> <div class="grid two mt svelte-pcpjon"><div class="panel svelte-pcpjon"><h3>How to play</h3> <ol class="how svelte-pcpjon"><!--[-->`);
				const each_array_1 = ensure_array_like(game().howTo);
				for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
					let step = each_array_1[$$index_1];
					$$renderer.push(`<li class="svelte-pcpjon">${escape_html(step)}</li>`);
				}
				$$renderer.push(`<!--]--></ol> `);
				if (game().category === "drinking") $$renderer.push(`<!--[0--><div class="alert warn small">🍻 Drink responsibly. Every card offers a forfeit instead, water counts as a drink, and nobody has to drink. Plan your ride home.</div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (game().rating === "intimate") $$renderer.push(`<!--[0--><div class="alert info small">💜 Consent first. Pass any card, pause any time, and check in with each other. A "red" check-in pauses the game for both of you.</div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div> <div class="panel stack svelte-pcpjon">`);
				if (!allowed()) {
					$$renderer.push(`<!--[0--><h3>🔒 Locked</h3> `);
					if (game().rating === "adult") $$renderer.push(`<!--[0--><p class="muted">This is an 18+ game. ${escape_html(user() ? "Enable 18+ content in your profile." : "Sign in with an 18+ profile.")}</p> <a class="btn primary"${attr("href", BASE + (user() ? "/profile" : "/login"))}>${escape_html(user() ? "Open profile" : "Sign in")}</a>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					if (game().kind === "room") $$renderer.push(`<!--[0--><p class="small muted">Friends can still invite you into their room with a code.</p>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				} else if (game().kind === "room") {
					$$renderer.push(`<!--[1--><h3>Start a room</h3> `);
					if (!user()) $$renderer.push(`<!--[0--><p class="muted">Sign in to host. Guests can join with a room code — no account needed.</p> <div class="row"><a class="btn primary"${attr("href", `${stringify(BASE)}/login?next=/play/${stringify(game().id)}`)}>Sign in to host</a><a class="btn"${attr("href", `${stringify(BASE)}/join`)}>Join with a code</a></div>`);
					else {
						$$renderer.push("<!--[-1-->");
						OptionsForm($$renderer, {
							options: game().options,
							get values() {
								return values;
							},
							set values($$value) {
								values = $$value;
								$$settled = false;
							}
						});
						$$renderer.push(`<!----> <button class="btn primary large"${attr("disabled", busy, true)}>${escape_html("🚀 Create room")}</button> <p class="small dim">You'll get a 4-letter code and a QR code to share. Put the room on a TV with TV mode.</p>`);
					}
					$$renderer.push(`<!--]-->`);
				} else {
					$$renderer.push(`<!--[-1--><h3>Ready?</h3> <button class="btn primary xl">▶ Play now</button> `);
					if (!user()) $$renderer.push(`<!--[0--><p class="small dim">Playing as a guest — progress saves on this device only.</p>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				}
				$$renderer.push(`<!--]--> `);
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div></div></div> `);
				canStart();
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]--></div>`);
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