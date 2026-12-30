// Hot Takes: agree or disagree, then predict how much of the room agrees.
import { HOT_TAKES } from '../content/party.js';
import { assert, zeroScores, freshPick } from './_util.js';
import { setPhase, isCurrentTimeout, everyone, isPlayer } from './_phase.js';

const VOTE_SECS = 30;
const REVEAL_SECS = 10;

function start(state, ctx) {
	state.take = state.takes[state.round];
	state.votes = {};
	state.reveal = null;
	setPhase(state, ctx, 'vote', VOTE_SECS);
}
function reveal(state, ctx) {
	const vs = Object.entries(state.votes);
	const agree = vs.filter(([, v]) => v.agree).length;
	const pct = vs.length ? Math.round((agree / vs.length) * 100) : 0;
	const gained = {};
	for (const [id, v] of vs) {
		const g = Math.max(0, 1000 - Math.abs(v.guess - pct) * 20);
		gained[id] = g;
		state.scores[id] = (state.scores[id] || 0) + g;
	}
	// Lone wolf bonus: the only person on their side
	const lone = vs.filter(([, v]) => vs.filter(([, w]) => w.agree === v.agree).length === 1 && vs.length > 2).map(([id]) => id);
	for (const id of lone) {
		state.scores[id] += 250;
		gained[id] += 250;
	}
	state.reveal = { agree, total: vs.length, pct, gained, lone };
	setPhase(state, ctx, 'reveal', REVEAL_SECS);
}
function next(state, ctx) {
	state.round++;
	if (state.round >= state.takes.length) {
		state.phase = 'done';
		ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
	} else start(state, ctx);
}

export default {
	setup(ctx) {
		const state = { takes: freshPick(ctx, 'hottakes', HOT_TAKES, Number(ctx.options.rounds) || 8), round: 0, scores: zeroScores(ctx.players) };
		start(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) return state.phase === 'vote' ? reveal(state, ctx) : state.phase === 'reveal' ? next(state, ctx) : undefined;
		switch (a.type) {
			case 'timeout':
				return;
			case 'vote': {
				assert(state.phase === 'vote', 'Too late');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot vote');
				const guess = Math.max(0, Math.min(100, Math.round(Number(a.guess) || 0)));
				state.votes[a.playerId] = { agree: !!a.agree, guess };
				if (everyone(ctx, state.votes)) reveal(state, ctx);
				break;
			}
			case 'skip':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.phase === 'vote' ? reveal(state, ctx) : next(state, ctx);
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
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.takes.length,
			take: state.take,
			deadline: state.deadline,
			secs: state.secs,
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : undefined,
			votes: state.phase === 'reveal' ? state.votes : null,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
