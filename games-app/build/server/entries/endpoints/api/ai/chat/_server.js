import { t as error } from "../../../../../chunks/exports.js";
import { r as requireUser, t as body } from "../../../../../chunks/http.js";
import { a as aiStream, n as aiEnabled, r as aiErrorMessage } from "../../../../../chunks/ai.js";
import { n as MODES } from "../../../../../chunks/prompts.js";
import { p as rateLimit } from "../../../../../chunks/auth.js";
// src/routes/api/ai/chat/+server.js
async function POST({ request, locals }) {
	var _request$signal;
	const user = requireUser(locals);
	if (!aiEnabled()) error(503, "AI_UNAVAILABLE");
	if (!rateLimit(`ai:${user.id}`, 20, 6e4)) error(429, "Slow down a little");
	const b = await body(request);
	const mode = MODES[b.mode];
	if (!mode || ![
		"dungeon",
		"bedtime",
		"journal"
	].includes(b.mode)) error(400, "Unknown mode");
	const messages = (Array.isArray(b.messages) ? b.messages : []).filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-40).map((m) => ({
		role: m.role,
		content: m.content.slice(0, 6e3)
	}));
	while (messages.length && messages[0].role !== "user") messages.shift();
	if (!messages.length || messages.at(-1).role !== "user") error(400, "Last message must be from the user");
	let system = mode.system;
	if (typeof b.context === "string" && b.context) system += `\n\nGame context:\n${b.context.slice(0, 3e3)}`;
	if (user.role === "child") system += "\n\nThe player is a child: keep everything gentle and age-appropriate (G rating).";
	const enc = new TextEncoder();
	const ac = new AbortController();
	(_request$signal = request.signal) === null || _request$signal === void 0 || _request$signal.addEventListener("abort", () => ac.abort());
	const stream = new ReadableStream({
		async start(controller) {
			const send = (obj) => controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
			try {
				await aiStream({
					system,
					messages,
					maxTokens: mode.maxTokens,
					userId: user.id,
					signal: ac.signal,
					onText: (t) => send({ t })
				});
				send({ done: true });
			} catch (err) {
				if (!ac.signal.aborted) send({ error: aiErrorMessage(err) });
			} finally {
				controller.close();
			}
		},
		cancel() {
			ac.abort();
		}
	});
	return new Response(stream, { headers: {
		"content-type": "text/event-stream",
		"cache-control": "no-cache",
		connection: "keep-alive"
	} });
}
export { POST };

//# sourceMappingURL=_server.js.map