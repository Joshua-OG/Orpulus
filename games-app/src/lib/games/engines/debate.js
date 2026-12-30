// Debate Club: two players get random sides of a silly topic, speak in turn, the crowd votes.
import { DEBATES } from '../content/party.js';
import { assert, zeroScores, fresh } from './_util.js';
import { setPhase, isCurrentTimeout, everyone, isPlayer } from './_phase.js';

const PREP_SECS = 20;
const VOTE_SECS = 25;
const REVEAL_SECS = 8;

function start(state, ctx) {
	state.topic = state.topics[state.round % state.topics.length];
	// Pick the two players who have debated least
	const ids = ctx.shuffle(ctx.players.map((p) => p.id)).sort((x, y) => (state.debated[x] || 0) - (state.debated[y] || 0));
	state.a = ids[0];
	state.b = ids[1] ?? ids[0];
	state.debated[state.a] = (state.debated[state.a] || 0) + 1;
	state.debated[state.b] = (state.debated[state.b] || 0) + 1;
	state.votes = {};
	state.reveal = null;
	setPhase(state, ctx, 'prep', PREP_SECS);
}
function reveal(state, ctx) {
	const a = Object.values(state.votes).filter((v) => v === 'a').length;
	const b = Object.values(state.votes).filter((v) => v === 'b').length;
	const winner = a === b ? null : a > b ? state.a : state.b;
	if (winner) state.scores[winner] = (state.scores[winner] || 0) + 1000;
	else {
		state.scores[state.a] += 400;
		state.scores[state.b] += 400;
	}
	// voters who backed the winner get a little
	for (const [id, v] of Object.entries(state.votes)) if ((v === 'a' ? state.a : state.b) === winner) state.scores[id] = (state.scores[id] || 0) + 100;
	state.reveal = { a, b, winner };
	setPhase(state, ctx, 'reveal', REVEAL_SECS);
}
function next(state, ctx) {
	state.round++;
	if (state.round >= state.rounds) {
		state.phase = 'done';
		ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
	} else start(state, ctx);
}

export default {
	setup(ctx) {
		const state = { topics: fresh(ctx, 'debate', DEBATES, Number(ctx.options.rounds) || 4), round: 0, rounds: Number(ctx.options.rounds) || 4, debated: {}, scores: zeroScores(ctx.players) };
		start(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const speech = Number(ctx.options.speech) || 45;
		const advance = () => {
			if (state.phase === 'prep') setPhase(state, ctx, 'speechA', speech);
			else if (state.phase === 'speechA') setPhase(state, ctx, 'speechB', speech);
			else if (state.phase === 'speechB') setPhase(state, ctx, 'vote', VOTE_SECS);
			else if (state.phase === 'vote') reveal(state, ctx);
			else if (state.phase === 'reveal') next(state, ctx);
		};
		if (isCurrentTimeout(state, a)) return advance();
		switch (a.type) {
			case 'timeout':
				return;
			case 'done': // speaker finishes early / host advances
				assert(
					a.playerId === ctx.hostId || (state.phase === 'speechA' && a.playerId === state.a) || (state.phase === 'speechB' && a.playerId === state.b) || (state.phase === 'prep' && [state.a, state.b].includes(a.playerId)),
					'Not your turn to speak'
				);
				advance();
				break;
			case 'vote': {
				assert(state.phase === 'vote', 'Not voting yet');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot vote');
				assert(![state.a, state.b].includes(a.playerId) || ctx.players.length <= 2, 'Debaters cannot vote');
				state.votes[a.playerId] = a.side === 'b' ? 'b' : 'a';
				if (everyone(ctx, state.votes, ctx.players.length > 2 ? [state.a, state.b] : [])) reveal(state, ctx);
				break;
			}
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
			rounds: state.rounds,
			topic: state.topic,
			a: state.a,
			b: state.b,
			deadline: state.deadline,
			secs: state.secs,
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : undefined,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
