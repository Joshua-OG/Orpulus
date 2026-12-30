import { At as escape_html, i as derived, o as ensure_array_like } from "./server2.js";
import { r as room } from "./room.svelte.js";
import { t as PlayerChip } from "./PlayerChip.js";
// src/lib/games/ui/common/Waiting.svelte
function Waiting($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** done: ids that are done; among: ids we wait on (default all players) */
		let { done = [], among = null, label = "Waiting for" } = $$props;
		const ids = derived(() => {
			var _ref, _room$data;
			return ((_ref = among !== null && among !== void 0 ? among : (_room$data = room.data) === null || _room$data === void 0 ? void 0 : _room$data.players.filter((p) => !p.spectator).map((p) => p.id)) !== null && _ref !== void 0 ? _ref : []).filter((id) => !done.includes(id));
		});
		if (ids().length) {
			$$renderer.push(`<!--[0--><div class="w svelte-u3j11x"><span class="muted small">${escape_html(label)}:</span> <!--[-->`);
			const each_array = ensure_array_like(ids());
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let id = each_array[$$index];
				PlayerChip($$renderer, {
					id,
					size: "sm"
				});
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { Waiting as t };

//# sourceMappingURL=Waiting.js.map