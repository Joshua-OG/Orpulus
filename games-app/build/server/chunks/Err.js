import { At as escape_html } from "./server2.js";
import { r as room } from "./room.svelte.js";
// src/lib/games/ui/common/act.svelte.js
var ui = {
	err: "",
	at: 0
};
async function act(type, payload = {}) {
	ui.err = "";
	const r = await room.act(type, payload);
	if (!(r === null || r === void 0 ? void 0 : r.ok)) {
		ui.err = (r === null || r === void 0 ? void 0 : r.error) || "Something went wrong";
		ui.at = Date.now();
	}
	return r;
}
function nameOf(id) {
	var _room$player$name, _room$player;
	if (String(id).startsWith("bot")) return String(id).split(":")[1] || "Bot";
	return (_room$player$name = (_room$player = room.player(id)) === null || _room$player === void 0 ? void 0 : _room$player.name) !== null && _room$player$name !== void 0 ? _room$player$name : "Someone";
}
// src/lib/games/ui/common/Err.svelte
function Err($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		if (ui.err) {
			$$renderer.push(`<!--[0--><div class="toast-wrap svelte-13uqsvp"><!---->`);
			$$renderer.push(`<div class="toast-err shake svelte-13uqsvp" role="alert">⚠️ ${escape_html(ui.err)}</div>`);
			$$renderer.push(`<!----></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { act as n, nameOf as r, Err as t };

//# sourceMappingURL=Err.js.map