// Streaming AI narration (Server-Sent Events) for solo modes.
import { error, body, requireUser } from '#lib/server/http.js';
import { aiStream, aiEnabled, aiErrorMessage } from '#lib/server/ai.js';
import { MODES } from '#lib/server/prompts.js';
import { rateLimit } from '#lib/server/auth.js';

export async function POST({ request, locals }) {
	const user = requireUser(locals);
	if (!aiEnabled()) error(503, 'AI_UNAVAILABLE');
	if (!rateLimit(`ai:${user.id}`, 20, 60_000)) error(429, 'Slow down a little');
	const b = await body(request);
	const mode = MODES[b.mode];
	if (!mode || !['dungeon', 'bedtime', 'journal'].includes(b.mode)) error(400, 'Unknown mode');

	// Sanitize conversation: alternating user/assistant text, capped size.
	const messages = (Array.isArray(b.messages) ? b.messages : [])
		.filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
		.slice(-40)
		.map((m) => ({ role: m.role, content: m.content.slice(0, 6000) }));
	while (messages.length && messages[0].role !== 'user') messages.shift();
	if (!messages.length || messages.at(-1).role !== 'user') error(400, 'Last message must be from the user');

	let system = mode.system;
	if (typeof b.context === 'string' && b.context) system += `\n\nGame context:\n${b.context.slice(0, 3000)}`;
	if (user.role === 'child') system += '\n\nThe player is a child: keep everything gentle and age-appropriate (G rating).';

	const enc = new TextEncoder();
	const ac = new AbortController();
	request.signal?.addEventListener('abort', () => ac.abort());
	const stream = new ReadableStream({
		async start(controller) {
			const send = (obj) => controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
			try {
				await aiStream({ system, messages, maxTokens: mode.maxTokens, userId: user.id, signal: ac.signal, onText: (t) => send({ t }) });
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
	return new Response(stream, {
		headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' }
	});
}
