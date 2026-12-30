// Write & vote engine: Caption This / Punchline. Funniest answer wins the votes.
import { CAPTIONS, PUNCHLINES } from '../content/party.js';
import { assert, clampText, zeroScores, freshPick } from './_util.js';
import { setPhase, isCurrentTimeout, everyone, isPlayer } from './_phase.js';

const VOTE_SECS = 35;
const REVEAL_SECS = 10;

function startRound(state, ctx) {
	state.prompt = state.prompts[state.round];
	state.answers = {};
	state.votes = {};
	state.options = null;
	state.reveal = null;
	setPhase(state, ctx, 'write', Number(ctx.options.timer) || 60);
}
function startVote(state, ctx) {
	const entries = Object.entries(state.answers);
	if (entries.length < 2) {
		// Not enough answers to vote on; reveal what we have.
		state.options = entries.map(([by, text], id) => ({ id, by, text }));
		return doReveal(state, ctx);
	}
	state.options = ctx.shuffle(entries.map(([by, text]) => ({ by, text }))).map((o, id) => ({ ...o, id }));
	setPhase(state, ctx, 'vote', VOTE_SECS);
}
function doReveal(state, ctx) {
	const counts = {};
	for (const optId of Object.values(state.votes)) counts[optId] = (counts[optId] || 0) + 1;
	const max = Math.max(0, ...Object.values(counts));
	const gained = {};
	for (const o of state.options) {
		const c = counts[o.id] || 0;
		let g = c * 100;
		if (c && c === max) g += 200; // round winner bonus
		if (c && c === Object.keys(state.votes).length && c > 1) g += 300; // clean sweep
		gained[o.by] = g;
		state.scores[o.by] = (state.scores[o.by] || 0) + g;
	}
	state.reveal = { counts, max, gained };
	setPhase(state, ctx, 'reveal', REVEAL_SECS);
}
function nextRound(state, ctx) {
	state.round++;
	if (state.round >= state.prompts.length) {
		state.phase = 'done';
		ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
	} else startRound(state, ctx);
}

export default {
	setup(ctx) {
		const src = ctx.config.pack === 'captions' ? CAPTIONS : PUNCHLINES;
		const n = Number(ctx.options.rounds) || 6;
		const state = { pack: ctx.config.pack, prompts: freshPick(ctx, 'write', src, n), round: 0, scores: zeroScores(ctx.players) };
		startRound(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'write') startVote(state, ctx);
			else if (state.phase === 'vote') doReveal(state, ctx);
			else if (state.phase === 'reveal') nextRound(state, ctx);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'submit': {
				assert(state.phase === 'write', 'Writing time is over');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot play');
				const text = clampText(a.text, 140);
				assert(text, 'Write something');
				state.answers[a.playerId] = text;
				if (everyone(ctx, state.answers)) startVote(state, ctx);
				break;
			}
			case 'vote': {
				assert(state.phase === 'vote', 'Not voting now');
				const opt = state.options[Number(a.option)];
				assert(opt, 'Pick one');
				assert(opt.by !== a.playerId, "No voting for yourself!");
				state.votes[a.playerId] = opt.id;
				// Everyone (incl. spectators who voted) — finish when all players are in.
				if (everyone(ctx, state.votes)) doReveal(state, ctx);
				break;
			}
			case 'skip':
				assert(a.playerId === ctx.hostId, 'Host only');
				if (state.phase === 'write') startVote(state, ctx);
				else if (state.phase === 'vote') doReveal(state, ctx);
				else if (state.phase === 'reveal') nextRound(state, ctx);
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.phase = 'done';
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		const showBy = state.phase === 'reveal';
		return {
			pack: state.pack,
			phase: state.phase,
			round: state.round,
			rounds: state.prompts.length,
			prompt: state.prompt,
			deadline: state.deadline,
			secs: state.secs,
			submitted: Object.keys(state.answers),
			myAnswer: me ? state.answers[me] ?? null : null,
			options: state.options?.map((o) => ({ id: o.id, text: o.text, mine: o.by === me && me != null, by: showBy ? o.by : undefined })),
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : undefined,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
