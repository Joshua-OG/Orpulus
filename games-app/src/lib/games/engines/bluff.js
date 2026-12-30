// Bluff engine: write a convincing fake answer, then find the truth among the fakes.
// pack 'words' (obscure word -> definition) or 'facts' (fill the blank).
import { BLUFF_WORDS, FACTS } from '../content/party.js';
import { assert, clampText, fuzzyMatch, zeroScores, freshPick } from './_util.js';
import { setPhase, isCurrentTimeout, everyone, isPlayer } from './_phase.js';

const VOTE_SECS = 40;
const REVEAL_SECS = 12;

function startRound(state, ctx) {
	state.prompt = state.prompts[state.round];
	state.fakes = {};
	state.votes = {};
	state.options = null;
	state.reveal = null;
	setPhase(state, ctx, 'write', Number(ctx.options.timer) || 75);
}

function startVote(state, ctx) {
	const opts = Object.entries(state.fakes).map(([by, text]) => ({ text, by }));
	opts.push({ text: state.prompt.answer, by: null });
	state.options = ctx.shuffle(opts).map((o, i) => ({ ...o, id: i }));
	setPhase(state, ctx, 'vote', VOTE_SECS);
}

function doReveal(state, ctx) {
	const truthId = state.options.find((o) => o.by === null).id;
	const gained = {};
	for (const [voter, optId] of Object.entries(state.votes)) {
		const opt = state.options[optId];
		if (opt.by === null) gained[voter] = (gained[voter] || 0) + 1000;
		else gained[opt.by] = (gained[opt.by] || 0) + 500;
	}
	for (const [id, g] of Object.entries(gained)) state.scores[id] = (state.scores[id] || 0) + g;
	state.reveal = { truthId, gained };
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
		const src = ctx.config.pack === 'facts' ? FACTS : BLUFF_WORDS;
		const n = Number(ctx.options.rounds) || 6;
		const state = { pack: ctx.config.pack || 'words', prompts: freshPick(ctx, 'bluff', src, n), round: 0, scores: zeroScores(ctx.players) };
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
				const text = clampText(a.text, 160);
				assert(text, 'Write something');
				assert(!fuzzyMatch(text, state.prompt.answer), "That's the real answer! Write a convincing fake instead 😉");
				state.fakes[a.playerId] = text;
				if (everyone(ctx, state.fakes)) startVote(state, ctx);
				break;
			}
			case 'vote': {
				assert(state.phase === 'vote', 'Not voting now');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot vote');
				const opt = state.options[Number(a.option)];
				assert(opt, 'Pick an answer');
				assert(opt.by !== a.playerId, "You can't pick your own fake!");
				state.votes[a.playerId] = opt.id;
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
			prompt: state.prompt?.prompt,
			answer: showBy ? state.prompt.answer : null,
			deadline: state.deadline,
			secs: state.secs,
			submitted: Object.keys(state.fakes),
			myFake: me ? state.fakes[me] ?? null : null,
			options: state.options?.map((o) => ({ id: o.id, text: o.text, mine: o.by === me && me != null, by: showBy ? o.by : undefined })),
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : undefined,
			votes: showBy ? state.votes : null,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
