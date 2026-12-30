// Spectrum Dial: a psychic sees a hidden target on a spectrum, gives a clue; everyone else guesses.
import { SPECTRUMS } from '../content/party.js';
import { assert, clampText, zeroScores, nextTurn, fresh } from './_util.js';
import { setPhase, isCurrentTimeout, everyone, isPlayer } from './_phase.js';

const CLUE_SECS = 60;
const GUESS_SECS = 40;
const REVEAL_SECS = 10;

const pointsFor = (d) => (d <= 4 ? 4 : d <= 10 ? 3 : d <= 17 ? 2 : 0);

function start(state, ctx) {
	state.pair = state.pairs[state.round % state.pairs.length];
	state.target = 5 + ctx.randInt(91);
	state.clue = null;
	state.guesses = {};
	state.reveal = null;
	setPhase(state, ctx, 'clue', CLUE_SECS);
}
function reveal(state, ctx) {
	const gained = {};
	const psychic = state.order[state.turn];
	let total = 0;
	for (const [id, g] of Object.entries(state.guesses)) {
		const pts = pointsFor(Math.abs(g - state.target));
		gained[id] = pts;
		total += pts;
		state.scores[id] = (state.scores[id] || 0) + pts;
	}
	const n = Object.keys(state.guesses).length;
	const pts = n ? Math.round(total / n) : 0;
	gained[psychic] = (gained[psychic] || 0) + pts;
	state.scores[psychic] = (state.scores[psychic] || 0) + pts;
	state.reveal = { target: state.target, gained };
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
		const state = {
			pairs: fresh(ctx, 'spectrum', SPECTRUMS, Number(ctx.options.rounds) || 8),
			order: ctx.shuffle(ctx.players.map((p) => p.id)),
			turn: 0,
			round: 0,
			rounds: Number(ctx.options.rounds) || 8,
			scores: zeroScores(ctx.players)
		};
		start(state, ctx);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const psychic = state.order[state.turn];
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'clue') {
				state.clue = '(no clue — go with your gut!)';
				setPhase(state, ctx, 'guess', GUESS_SECS);
			} else if (state.phase === 'guess') reveal(state, ctx);
			else if (state.phase === 'reveal') next(state, ctx);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'clue':
				assert(state.phase === 'clue', 'Not now');
				assert(a.playerId === psychic, 'Only the psychic gives the clue');
				state.clue = clampText(a.text, 80);
				assert(state.clue, 'Write a clue');
				setPhase(state, ctx, 'guess', GUESS_SECS);
				if (ctx.players.length < 2) reveal(state, ctx);
				break;
			case 'guess': {
				assert(state.phase === 'guess', 'Not guessing now');
				assert(a.playerId !== psychic, 'The psychic knows already!');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot guess');
				state.guesses[a.playerId] = Math.max(0, Math.min(100, Math.round(Number(a.value) || 0)));
				if (everyone(ctx, state.guesses, [psychic])) reveal(state, ctx);
				break;
			}
			case 'skip':
				assert(a.playerId === ctx.hostId, 'Host only');
				if (state.phase === 'clue') {
					state.clue = state.clue || '(skipped)';
					setPhase(state, ctx, 'guess', GUESS_SECS);
				} else if (state.phase === 'guess') reveal(state, ctx);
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
		const psychic = state.order[state.turn];
		const showTarget = me === psychic || state.phase === 'reveal';
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.rounds,
			psychic,
			left: state.pair[0],
			right: state.pair[1],
			target: showTarget ? state.target : null,
			clue: state.clue,
			deadline: state.deadline,
			secs: state.secs,
			guessed: Object.keys(state.guesses),
			myGuess: me ? state.guesses[me] : undefined,
			guesses: state.phase === 'reveal' ? state.guesses : null,
			reveal: state.reveal,
			scores: state.scores
		};
	}
};
