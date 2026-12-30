import { At as escape_html, St as attr, i as derived, l as stringify, t as attr_class } from "./server2.js";
import { i as RATING_INFO } from "./catalog.js";
// src/lib/components/RatingBadge.svelte
function RatingBadge($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { rating, age = null } = $$props;
		const info = derived(() => RATING_INFO[rating]);
		$$renderer.push(`<span${attr_class(`badge ${stringify(rating)}`)}${attr("title", age ? `Ages ${age}+` : info().label)}>${escape_html(info().badge)} ${escape_html(age ? `${age}+` : info().short)}</span>`);
	});
}
export { RatingBadge as t };

//# sourceMappingURL=RatingBadge.js.map