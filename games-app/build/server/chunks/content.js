import { t as error } from "./exports.js";
// src/lib/server/content.js
var s = (v, n = 300) => String(v !== null && v !== void 0 ? v : "").replace(/[<>]/g, "").trim().slice(0, n);
var HEATS = [
	"mild",
	"medium",
	"hot"
];
var RATINGS = [
	"family",
	"teen",
	"adult",
	"intimate"
];
function validateContent(b, user) {
	const kind = b.kind;
	if (![
		"deck",
		"quiz",
		"story",
		"rules"
	].includes(kind)) error(400, "Unknown content kind");
	const title = s(b.title, 80);
	if (!title) error(400, "Give it a title");
	let rating = RATINGS.includes(b.rating) ? b.rating : "family";
	if (user.role === "child") rating = "family";
	const d = b.data || {};
	let data;
	if (kind === "deck") {
		const cards = (Array.isArray(d.cards) ? d.cards : []).map((c) => ({
			text: s(typeof c === "string" ? c : c.text),
			heat: HEATS.includes(c.heat) ? c.heat : "mild",
			...c.type === "dare" || c.type === "truth" ? { type: c.type } : {}
		})).filter((c) => c.text).slice(0, 500);
		if (!cards.length) error(400, "Add at least one card");
		data = { cards };
	} else if (kind === "quiz") {
		const questions = (Array.isArray(d.questions) ? d.questions : []).map((qq) => {
			const choices = (qq.choices || []).map((c) => s(c, 120)).filter(Boolean).slice(0, 4);
			const answer = Math.max(0, Math.min(choices.length - 1, Number(qq.answer) || 0));
			return {
				q: s(qq.q, 300),
				choices,
				answer,
				category: s(qq.category || "custom", 30)
			};
		}).filter((qq) => qq.q && qq.choices.length >= 2).slice(0, 300);
		if (!questions.length) error(400, "Add at least one question with 2+ choices");
		data = { questions };
	} else if (kind === "story") {
		const nodes = {};
		const raw = d.nodes && typeof d.nodes === "object" ? d.nodes : {};
		for (const [id, n] of Object.entries(raw).slice(0, 300)) {
			const key = s(id, 40).replace(/[^a-zA-Z0-9_-]/g, "");
			if (!key) continue;
			nodes[key] = {
				title: s(n.title, 80),
				text: s(n.text, 3e3),
				ending: !!n.ending,
				choices: (n.choices || []).slice(0, 6).map((c) => ({
					text: s(c.text, 120),
					to: s(c.to, 40)
				})).filter((c) => c.text && c.to)
			};
		}
		const start = s(d.start || "start", 40);
		if (!nodes[start]) error(400, "The story needs a start scene");
		data = {
			start,
			nodes,
			blurb: s(d.blurb, 300),
			emoji: s(d.emoji || "📖", 8)
		};
	} else {
		const rules = {};
		for (const [k, v] of Object.entries(d.rules || {}).slice(0, 60)) rules[s(k, 20)] = {
			title: s(v.title, 40),
			rule: s(v.rule, 300)
		};
		data = {
			rules,
			set: s(d.set || "royal", 20)
		};
	}
	return {
		kind,
		title,
		rating,
		data
	};
}
export { validateContent as t };

//# sourceMappingURL=content.js.map