// How Well Do You Know Me: the subject answers about themselves; everyone else guesses.
import { HOWWELL } from '../content/party.js';
import { assert, zeroScores, nextTurn, fresh } from './_util.js';
import { setPhase, isCurrentTimeout, everyone, isPlayer } from './_phase.js';

const SECS = 40;
const REVEAL_SECS = 9;

function start(state, ctx) {
	state.q = state.questions[state.round % state.questions.length];
	state.subjectAnswer = null;
	state.guesses = {};
	state.reveal = null;
	setPhase(state, ctx, 'answer', SECS);
}
function reveal(state, ctx) {
	const subject = state.order[state.turn];
	const right = Object.entries(state.guesses).filter(([, g]) => g === state.subjectAnswer).map(([id]) => id);
	for (const id of right) state.scores[id] = (state.scores[id] || 0) + 500;
	state.scores[subject] = (state.scores[subject] || 0) + right.length * 100;
	state.reveal = { right, answer: state.subjectAnswer };
	setPhase(state, ctx, 'reveal', REVEAL_SECS);
}
function next(state, ctx) {
	state.round++;
	if (state.round >= state.rounds) {
		state.phase = 'done';
		ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
		return;
	}
	state.turn = nextTurn(state.order, state.turn, ctx);
	start(state, ctx);
}

export default {
	setup(ctx) {
		const state = { questions: fresh(ctx, 'howwell', HOWWELL, Number(ctx.options.rounds) || 10), order: ctx.shuffle(ctx.players.map((p) => p.id)), turn: 0, round: 0, rounds: Number(ctx.options.rounds) || 10, scores: zeroScores(ctx.players) };
		start(state, ctx);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const subject = state.order[state.turn];
		const ready = () => state.subjectAnswer !== null && everyone(ctx, state.guesses, [subject]);
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'answer') state.subjectAnswer === null ? next(state, ctx) : reveal(state, ctx);
			else if (state.phase === 'reveal') next(state, ctx);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'pick': {
				assert(state.phase === 'answer', 'Too late');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot play');
				const c = Number(a.choice);
				assert(c >= 0 && c < state.q.choices.length, 'Pick one');
				if (a.playerId === subject) state.subjectAnswer = c;
				else state.guesses[a.playerId] = c;
				if (ready()) reveal(state, ctx);
				break;
			}
			case 'skip':
				assert(a.playerId === ctx.hostId, 'Host only');
				if (state.phase === 'answer' && state.subjectAnswer !== null) reveal(state, ctx);
				else next(state, ctx);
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
		const subject = state.order[state.turn];
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.rounds,
			subject,
			q: state.q.q,
			choices: state.q.choices,
			deadline: state.deadline,
			secs: state.secs,
			subjectDone: state.subjectAnswer !== null,
			guessed: Object.keys(state.guesses),
			myPick: me === subject ? state.subjectAnswer : me ? state.guesses[me] : undefined,
			guesses: state.phase === 'reveal' ? state.guesses : null,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
