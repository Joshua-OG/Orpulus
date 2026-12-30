// Survey Says: guess the most popular answers to a survey. Everyone guesses at once.
import { SURVEYS } from '../content/party.js';
import { assert, clampText, fuzzyMatch, zeroScores, freshPick } from './_util.js';
import { setPhase, isCurrentTimeout, everyone, isPlayer } from './_phase.js';

const GUESS_SECS = 45;
const MAX_GUESSES = 3;

function start(state, ctx) {
	state.survey = state.surveys[state.round];
	state.guesses = {};
	state.found = {}; // answerIndex -> [playerIds]
	state.strikes = {};
	setPhase(state, ctx, 'guess', GUESS_SECS);
}
function matchAnswer(survey, text) {
	return survey.a.findIndex(([ans, , ...aliases]) => fuzzyMatch(text, [ans, ...aliases]));
}
function finishRound(state, ctx) {
	setPhase(state, ctx, 'reveal', 0);
}

export default {
	setup(ctx) {
		const state = { surveys: freshPick(ctx, 'survey', SURVEYS, Number(ctx.options.rounds) || 5), round: 0, scores: zeroScores(ctx.players) };
		start(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'guess') finishRound(state, ctx);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'guess': {
				assert(state.phase === 'guess', "Time's up");
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot play');
				const mine = (state.guesses[a.playerId] = state.guesses[a.playerId] || []);
				assert(mine.length < MAX_GUESSES, 'No guesses left');
				const text = clampText(a.text, 40);
				assert(text, 'Type a guess');
				const idx = matchAnswer(state.survey, text);
				const dup = idx >= 0 && mine.some((g) => g.idx === idx);
				assert(!dup, 'You already got that one');
				mine.push({ text, idx });
				if (idx >= 0) {
					const pts = state.survey.a[idx][1];
					state.scores[a.playerId] = (state.scores[a.playerId] || 0) + pts;
					(state.found[idx] = state.found[idx] || []).push(a.playerId);
				} else state.strikes[a.playerId] = (state.strikes[a.playerId] || 0) + 1;
				const allDone = ctx.players.every((p) => (state.guesses[p.id] || []).length >= MAX_GUESSES);
				if (allDone) finishRound(state, ctx);
				break;
			}
			case 'next':
				assert(a.playerId === ctx.hostId, 'Host only');
				if (state.phase === 'guess') return finishRound(state, ctx);
				state.round++;
				if (state.round >= state.surveys.length) {
					state.phase = 'done';
					ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
				} else start(state, ctx);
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
		const open = state.phase !== 'guess';
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.surveys.length,
			question: state.survey.q,
			board: state.survey.a.map(([ans, pts], i) => ({ ans: open || state.found[i] ? ans : null, pts: open || state.found[i] ? pts : null, by: state.found[i] || [] })),
			deadline: state.deadline,
			secs: state.secs,
			myGuesses: me ? state.guesses[me] || [] : [],
			maxGuesses: MAX_GUESSES,
			guessCount: Object.fromEntries(Object.entries(state.guesses).map(([k, v]) => [k, v.length])),
			strikes: state.strikes,
			scores: state.scores
		};
	}
};
