// Category Clash: a letter + categories. Unique valid answers score; duplicates cancel out.
import { CATEGORIES_LIST } from '../content/party.js';
import { assert, clampText, norm, zeroScores, freshPick } from './_util.js';
import { setPhase, isCurrentTimeout, everyone, isPlayer } from './_phase.js';

const LETTERS = 'ABCDEFGHIJKLMNOPRSTW'.split('');
const PER_ROUND = 6;

function start(state, ctx) {
	const unused = LETTERS.filter((l) => !state.usedLetters.includes(l));
	state.letter = ctx.pick(unused.length ? unused : LETTERS);
	state.usedLetters.push(state.letter);
	state.cats = freshPick(ctx, 'categories', CATEGORIES_LIST, PER_ROUND);
	state.answers = {};
	state.challenges = {};
	state.result = null;
	setPhase(state, ctx, 'write', Number(ctx.options.timer) || 90);
}

function score(state, ctx) {
	const n = ctx.players.length;
	const result = {};
	for (let c = 0; c < state.cats.length; c++) {
		const counts = {};
		for (const [, ans] of Object.entries(state.answers)) {
			const k = norm(ans[c] || '');
			if (k) counts[k] = (counts[k] || 0) + 1;
		}
		for (const [id, ans] of Object.entries(state.answers)) {
			const raw = ans[c] || '';
			const k = norm(raw);
			const key = `${id}:${c}`;
			const challengers = Object.keys(state.challenges[key] || {}).length;
			let pts = 0;
			let why = '';
			if (!k) why = 'blank';
			else if (k[0] !== state.letter.toLowerCase()) why = `doesn't start with ${state.letter}`;
			else if (challengers > (n - 1) / 2) why = 'vetoed';
			else if (counts[k] > 1) why = 'duplicate';
			else pts = k.includes(' ') ? 2 : 1; // multi-word answers are worth more
			result[key] = { pts, why };
			state.scores[id] = (state.scores[id] || 0) + pts;
		}
	}
	state.result = result;
}

export default {
	setup(ctx) {
		const state = { round: 0, rounds: Number(ctx.options.rounds) || 3, usedLetters: [], scores: zeroScores(ctx.players) };
		start(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'write') setPhase(state, ctx, 'review', 0);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'save': // autosave while typing; 'final' locks in
				assert(state.phase === 'write', "Time's up!");
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot play');
				state.answers[a.playerId] = (a.answers || []).slice(0, state.cats.length).map((t) => clampText(t, 40));
				if (a.final) {
					state.done = state.done || {};
					state.done[a.playerId] = true;
					if (everyone(ctx, state.done)) setPhase(state, ctx, 'review', 0);
				}
				break;
			case 'stop': // first to finish can call STOP: 10 seconds left for everyone
				assert(state.phase === 'write', 'Not now');
				assert(state.answers[a.playerId]?.filter(Boolean).length === state.cats.length, 'Fill every category first');
				if (state.deadline - ctx.now() > 10000) setPhase(state, ctx, 'write', 10);
				state.stoppedBy = a.playerId;
				break;
			case 'challenge': {
				assert(state.phase === 'review', 'Not reviewing');
				const key = String(a.key);
				assert(!key.startsWith(a.playerId + ':'), "Can't veto yourself");
				state.challenges[key] = state.challenges[key] || {};
				if (state.challenges[key][a.playerId]) delete state.challenges[key][a.playerId];
				else state.challenges[key][a.playerId] = true;
				break;
			}
			case 'score':
				assert(a.playerId === ctx.hostId, 'Host only');
				assert(state.phase === 'review', 'Not reviewing');
				score(state, ctx);
				state.phase = 'scored';
				break;
			case 'next':
				assert(a.playerId === ctx.hostId, 'Host only');
				assert(state.phase === 'scored', 'Score the round first');
				state.round++;
				state.done = {};
				state.stoppedBy = null;
				if (state.round >= state.rounds) {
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
		const open = state.phase !== 'write';
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.rounds,
			letter: state.letter,
			cats: state.cats,
			deadline: state.deadline,
			secs: state.secs,
			mine: me ? state.answers[me] ?? [] : [],
			done: Object.keys(state.done || {}),
			stoppedBy: state.stoppedBy,
			answers: open ? state.answers : null,
			challenges: open ? Object.fromEntries(Object.entries(state.challenges).map(([k, v]) => [k, Object.keys(v)])) : null,
			result: state.result,
			scores: state.scores
		};
	}
};
