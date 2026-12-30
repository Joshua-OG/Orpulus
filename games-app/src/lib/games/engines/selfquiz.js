// Self-quiz (Couple Trivia Duel / Family Trivia): everyone writes questions about themselves,
// then everyone else answers them, fastest-correct scoring.
import { assert, clampText, zeroScores } from './_util.js';
import { setPhase, isCurrentTimeout, everyone, isPlayer } from './_phase.js';

const WRITE_SECS = 300;
const ANSWER_SECS = 25;
const REVEAL_SECS = 7;

const IDEAS = ['What is my favorite food?', 'Where was I born?', 'What was my first job?', 'What am I most afraid of?', 'What is my dream holiday?', 'What did I want to be as a kid?', 'What is my favorite movie?', 'Which song do I sing in the shower?', 'What is my most-used emoji?', 'What is my hidden talent?', 'What is my go-to snack?', 'Which chore do I hate most?'];

function startQuiz(state, ctx) {
	const all = [];
	for (const [by, qs] of Object.entries(state.written)) for (const q of qs) all.push({ ...q, by });
	state.questions = ctx.shuffle(all);
	state.i = -1;
	nextQ(state, ctx);
}
function nextQ(state, ctx) {
	state.i++;
	state.answers = {};
	if (state.i >= state.questions.length) {
		state.phase = 'done';
		ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
		return;
	}
	const q = state.questions[state.i];
	const order = ctx.shuffle(q.choices.map((_, i) => i));
	state.shown = { q: q.q, choices: order.map((i) => q.choices[i]), answer: order.indexOf(0), by: q.by };
	state.startedAt = ctx.now();
	setPhase(state, ctx, 'answer', ANSWER_SECS);
}
function reveal(state, ctx) {
	const gained = {};
	for (const [id, a] of Object.entries(state.answers)) {
		if (a.choice !== state.shown.answer) continue;
		const g = 500 + Math.round(500 * Math.max(0, 1 - (a.at - state.startedAt) / (ANSWER_SECS * 1000)));
		gained[id] = g;
		state.scores[id] = (state.scores[id] || 0) + g;
	}
	// The author scores when people know them well
	const author = state.shown.by;
	const n = Object.keys(gained).length;
	if (n) {
		gained[author] = (gained[author] || 0) + n * 100;
		state.scores[author] = (state.scores[author] || 0) + n * 100;
	}
	state.gained = gained;
	setPhase(state, ctx, 'reveal', REVEAL_SECS);
}

export default {
	setup(ctx) {
		const state = { written: {}, perPlayer: Number(ctx.options.perPlayer) || 3, scores: zeroScores(ctx.players), ideas: IDEAS, questions: [], i: -1 };
		setPhase(state, ctx, 'write', WRITE_SECS);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'write') Object.keys(state.written).length ? startQuiz(state, ctx) : setPhase(state, ctx, 'write', WRITE_SECS);
			else if (state.phase === 'answer') reveal(state, ctx);
			else if (state.phase === 'reveal') nextQ(state, ctx);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'submit': {
				assert(state.phase === 'write', 'Writing is over');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot play');
				const qs = (a.questions || []).slice(0, state.perPlayer).map((q) => ({
					q: clampText(q.q, 160),
					choices: (q.choices || []).map((c) => clampText(c, 80)).filter(Boolean).slice(0, 4)
				}));
				assert(qs.length === state.perPlayer, `Write ${state.perPlayer} questions`);
				assert(qs.every((q) => q.q && q.choices.length >= 2), 'Each question needs the right answer + at least one wrong one');
				state.written[a.playerId] = qs;
				if (everyone(ctx, state.written)) startQuiz(state, ctx);
				break;
			}
			case 'answer': {
				assert(state.phase === 'answer', 'Too late');
				assert(a.playerId !== state.shown.by, "It's your question!");
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot play');
				assert(state.answers[a.playerId] === undefined, 'Already answered');
				const c = Number(a.choice);
				assert(c >= 0 && c < state.shown.choices.length, 'Pick one');
				state.answers[a.playerId] = { choice: c, at: ctx.now() };
				if (everyone(ctx, state.answers, [state.shown.by])) reveal(state, ctx);
				break;
			}
			case 'skip':
				assert(a.playerId === ctx.hostId, 'Host only');
				if (state.phase === 'write') {
					assert(Object.keys(state.written).length, 'Nobody has written questions yet');
					startQuiz(state, ctx);
				} else if (state.phase === 'answer') reveal(state, ctx);
				else nextQ(state, ctx);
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
		const rev = state.phase === 'reveal';
		return {
			phase: state.phase,
			deadline: state.deadline,
			secs: state.secs,
			perPlayer: state.perPlayer,
			ideas: state.ideas,
			submitted: Object.keys(state.written),
			iWrote: !!(me && state.written[me]),
			index: state.i,
			total: state.questions.length,
			shown: state.shown ? { q: state.shown.q, choices: state.shown.choices, by: state.shown.by, answer: rev ? state.shown.answer : undefined } : null,
			answered: Object.keys(state.answers || {}),
			myAnswer: me ? state.answers?.[me]?.choice : undefined,
			answers: rev ? Object.fromEntries(Object.entries(state.answers).map(([k, v]) => [k, v.choice])) : null,
			gained: rev ? state.gained : null,
			scores: state.scores
		};
	}
};
