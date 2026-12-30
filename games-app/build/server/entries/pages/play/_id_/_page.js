import { t as error } from "../../../../chunks/exports.js";
import { n as CATALOG_BY_ID } from "../../../../chunks/catalog.js";
// src/routes/play/[id]/+page.js
function load({ params }) {
	const game = CATALOG_BY_ID[params.id];
	if (!game || game.kind === "tool") error(404, "Game not found");
	return { game };
}
export { load };

//# sourceMappingURL=_page.js.map