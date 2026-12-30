import { r as json } from "../../../../chunks/exports.js";
import { r as requireUser, t as body } from "../../../../chunks/http.js";
import { D as q, E as now, T as listCustom } from "../../../../chunks/auth.js";
import { t as validateContent } from "../../../../chunks/content.js";
// src/routes/api/content/+server.js
function GET({ url, locals }) {
	var _locals$user;
	const kind = url.searchParams.get("kind") || "deck";
	return json({ items: listCustom(kind, (_locals$user = locals.user) === null || _locals$user === void 0 ? void 0 : _locals$user.id).map(({ data, ...meta }) => {
		var _ref, _data$cards$length, _data$cards, _data$questions, _ref2, _data$nodes;
		return {
			...meta,
			size: (_ref = (_data$cards$length = data === null || data === void 0 || (_data$cards = data.cards) === null || _data$cards === void 0 ? void 0 : _data$cards.length) !== null && _data$cards$length !== void 0 ? _data$cards$length : data === null || data === void 0 || (_data$questions = data.questions) === null || _data$questions === void 0 ? void 0 : _data$questions.length) !== null && _ref !== void 0 ? _ref : Object.keys((_ref2 = (_data$nodes = data === null || data === void 0 ? void 0 : data.nodes) !== null && _data$nodes !== void 0 ? _data$nodes : data === null || data === void 0 ? void 0 : data.rules) !== null && _ref2 !== void 0 ? _ref2 : {}).length
		};
	}) });
}
async function POST({ request, locals }) {
	const user = requireUser(locals);
	const b = await body(request);
	const { kind, title, rating, data } = validateContent(b, user);
	const t = now();
	const res = q.run("INSERT INTO custom_content(owner_id, kind, title, rating, data, shared, created_at, updated_at) VALUES(?, ?, ?, ?, ?, ?, ?, ?)", user.id, kind, title, rating, JSON.stringify(data), b.shared === false ? 0 : 1, t, t);
	return json({ id: Number(res.lastInsertRowid) });
}
export { GET, POST };

//# sourceMappingURL=_server.js.map