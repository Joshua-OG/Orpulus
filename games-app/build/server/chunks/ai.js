import Anthropic from "@anthropic-ai/sdk";
import { D as q } from "./auth.js";
// src/lib/server/ai.js
var AI_MODEL = process.env.AI_MODEL || "claude-opus-5-5";
var AI_EFFORT = process.env.AI_EFFORT || "low";
var DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 300);
var FALLBACK_BETA = "server-side-fallback-2026-07-01";
var AiUnavailableError = class extends Error {
	constructor(msg = "AI is not configured on this server") {
		super(msg);
		this.code = "AI_UNAVAILABLE";
	}
};
var AiLimitError = class extends Error {
	constructor() {
		super("Daily AI limit reached — try again tomorrow");
		this.code = "AI_LIMIT";
	}
};
function aiEnabled() {
	if (process.env.AI_DISABLED === "1") return false;
	return !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}
/** @type {Anthropic | null} */
var client = null;
function getClient() {
	var _client;
	if (!aiEnabled()) throw new AiUnavailableError();
	(_client = client) !== null && _client !== void 0 || (client = new Anthropic());
	return client;
}
var fallbacksSupported = process.env.AI_FALLBACKS !== "0";
/** Count one AI call against a user's daily budget. userId null = system/guest room host. */
function chargeUsage(userId) {
	const day = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	const uid = userId !== null && userId !== void 0 ? userId : 0;
	const row = q.get("SELECT count FROM ai_usage WHERE user_id = ? AND day = ?", uid, day);
	if (row && row.count >= DAILY_LIMIT) throw new AiLimitError();
	q.run(`INSERT INTO ai_usage(user_id, day, count) VALUES(?, ?, 1)
		 ON CONFLICT(user_id, day) DO UPDATE SET count = count + 1`, uid, day);
}
function usageToday(userId) {
	var _q$get$count, _q$get;
	const day = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	return (_q$get$count = (_q$get = q.get("SELECT count FROM ai_usage WHERE user_id = ? AND day = ?", userId !== null && userId !== void 0 ? userId : 0, day)) === null || _q$get === void 0 ? void 0 : _q$get.count) !== null && _q$get$count !== void 0 ? _q$get$count : 0;
}
function baseParams({ system, messages, maxTokens }) {
	return {
		model: AI_MODEL,
		max_tokens: maxTokens,
		system,
		messages,
		output_config: { effort: AI_EFFORT }
	};
}
function isFallbackRejection(err) {
	return err instanceof Anthropic.BadRequestError && /fallback|beta/i.test(String(err.message || ""));
}
/** Collect text blocks from a final message, surfacing refusals. */
function textOf(message) {
	if (message.stop_reason === "refusal") {
		const e = /* @__PURE__ */ new Error("The AI declined this request. Try rephrasing or a milder setting.");
		e.code = "AI_REFUSAL";
		throw e;
	}
	return message.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}
/**
* Stream text from Claude.
* @param {{system:string, messages:any[], maxTokens?:number, onText?:(t:string)=>void, userId?:number|null, signal?:AbortSignal}} opts
* @returns {Promise<string>} full text
*/
async function aiStream({ system, messages, maxTokens = 4e3, onText, userId = null, signal }) {
	const c = getClient();
	chargeUsage(userId);
	const params = baseParams({
		system,
		messages,
		maxTokens
	});
	const run = async (withFallbacks) => {
		const stream = withFallbacks ? c.beta.messages.stream({
			...params,
			betas: [FALLBACK_BETA],
			fallbacks: "default"
		}, { signal }) : c.messages.stream(params, { signal });
		if (onText) stream.on("text", (t) => onText(t));
		return textOf(await stream.finalMessage());
	};
	if (fallbacksSupported) try {
		return await run(true);
	} catch (err) {
		if (!isFallbackRejection(err)) throw err;
		fallbacksSupported = false;
	}
	return run(false);
}
/**
* Ask Claude for JSON matching a JSON Schema (structured outputs).
* @param {{system:string, prompt:string, schema:object, maxTokens?:number, userId?:number|null}} opts
*/
async function aiJSON({ system, prompt, schema, maxTokens = 8e3, userId = null }) {
	var _text;
	const c = getClient();
	chargeUsage(userId);
	const params = {
		...baseParams({
			system,
			messages: [{
				role: "user",
				content: prompt
			}],
			maxTokens
		}),
		output_config: {
			effort: AI_EFFORT,
			format: {
				type: "json_schema",
				schema
			}
		}
	};
	const run = async (withFallbacks) => {
		return textOf(await (withFallbacks ? c.beta.messages.stream({
			...params,
			betas: [FALLBACK_BETA],
			fallbacks: "default"
		}) : c.messages.stream(params)).finalMessage());
	};
	let text;
	if (fallbacksSupported) try {
		text = await run(true);
	} catch (err) {
		if (!isFallbackRejection(err)) throw err;
		fallbacksSupported = false;
	}
	(_text = text) !== null && _text !== void 0 || (text = await run(false));
	return JSON.parse(text);
}
/** Map an AI error to a friendly message for players. */
function aiErrorMessage(err) {
	var _err$status;
	if ((err === null || err === void 0 ? void 0 : err.code) === "AI_UNAVAILABLE") return "AI is offline on this server — using built-in content.";
	if ((err === null || err === void 0 ? void 0 : err.code) === "AI_LIMIT" || (err === null || err === void 0 ? void 0 : err.code) === "AI_REFUSAL") return err.message;
	if (err instanceof Anthropic.RateLimitError) return "The AI is busy right now. Try again in a moment.";
	if (err instanceof Anthropic.AuthenticationError) return "The server’s AI key is invalid. Ask the admin to check it.";
	if (err instanceof Anthropic.APIConnectionError) return "Could not reach the AI service.";
	if (err instanceof Anthropic.APIError) return `AI error (${(_err$status = err.status) !== null && _err$status !== void 0 ? _err$status : "unknown"}).`;
	return "Something went wrong with the AI.";
}
export { aiStream as a, aiJSON as i, aiEnabled as n, usageToday as o, aiErrorMessage as r, AI_MODEL as t };

//# sourceMappingURL=ai.js.map