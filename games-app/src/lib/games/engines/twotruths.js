// Two Truths & a Lie (and the sip variant). Everyone writes 3 statements, then each is judged in turn.
import { assert, clampText, zeroScores } from './_util.js';
import { setPhase, isCurrentTimeout, everyone, isPlayer } from './_phase.js';

const WRITE_SECS = 150;
const VOTE_SECS = 45;
const REVEAL_SECS = 10;

function startJudging(state, ctx) {
	state.queue = ctx.shuffle(Object.keys(state.entries));
	state.qi = -1;
	nextSubject(state, ctx);
}
function nextSubject(state, ctx) {
	state.qi++;
	state.votes = {};
	state.reveal = null;
	if (state.qi >= state.queue.length) {
		state.phase = 'done';
		ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
		return;
	}
	const e = state.entries[state.queue[state.qi]];
	const order = ctx.shuffle([0, 1, 2]);
	state.shown = order.map((i) => e.items[i]);
	state.lieShown = order.indexOf(e.lie);
	setPhase(state, ctx, 'vote', VOTE_SECS);
}
function doReveal(state, ctx) {
	const subject = state.queue[state.qi];
	const voters = Object.keys(state.votes);
	const right = voters.filter((v) => state.votes[v] === state.lieShown);
	const fooled = voters.filter((v) => state.votes[v] !== state.lieShown);
	for (const id of right) state.scores[id] = (state.scores[id] || 0) + 500;
	state.scores[subject] = (state.scores[subject] || 0) + fooled.length * 500;
	if (ctx.config.drink) {
		for (const id of fooled) state.sips[id] = (state.sips[id] || 0) + 1;
		if (voters.length && !fooled.length) state.sips[subject] = (state.sips[subject] || 0) + 2;
	}
	state.reveal = { right, fooled, lie: state.lieShown };
	setPhase(state, ctx, 'reveal', REVEAL_SECS);
}

export default {
	setup(ctx) {
		const state = { entries: {}, scores: zeroScores(ctx.players), sips: {}, queue: [], qi: -1, votes: {}, shown: null, reveal: null };
		setPhase(state, ctx, 'write', WRITE_SECS);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'write') Object.keys(state.entries).length ? startJudging(state, ctx) : setPhase(state, ctx, 'write', WRITE_SECS);
			else if (state.phase === 'vote') doReveal(state, ctx);
			else if (state.phase === 'reveal') nextSubject(state, ctx);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'submit': {
				assert(state.phase === 'write', 'Writing is over');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot play');
				const items = (a.items || []).map((t) => clampText(t, 160));
				assert(items.length === 3 && items.every(Boolean), 'Write all three');
				const lie = Number(a.lie);
				assert(lie >= 0 && lie < 3, 'Mark which one is the lie');
				state.entries[a.playerId] = { items, lie };
				if (everyone(ctx, state.entries)) startJudging(state, ctx);
				break;
			}
			case 'vote': {
				assert(state.phase === 'vote', 'Not voting now');
				const subject = state.queue[state.qi];
				assert(a.playerId !== subject, 'You know the answer!');
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot vote');
				const c = Number(a.choice);
				assert(c >= 0 && c < 3, 'Pick one');
				state.votes[a.playerId] = c;
				if (everyone(ctx, state.votes, [subject])) doReveal(state, ctx);
				break;
			}
			case 'skip':
				assert(a.playerId === ctx.hostId, 'Host only');
				if (state.phase === 'write') {
					assert(Object.keys(state.entries).length, 'Nobody has written yet');
					startJudging(state, ctx);
				} else if (state.phase === 'vote') doReveal(state, ctx);
				else if (state.phase === 'reveal') nextSubject(state, ctx);
				break;
			case 'sip':
				if (isPlayer(ctx, a.target)) state.sips[a.target] = Math.max(0, (state.sips[a.target] || 0) + (a.delta < 0 ? -1 : 1));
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
	view(state, me, ctx) {
		return {
			phase: state.phase,
			deadline: state.deadline,
			secs: state.secs,
			submitted: Object.keys(state.entries),
			mine: me ? state.entries[me] ?? null : null,
			subject: state.queue[state.qi] ?? null,
			index: state.qi,
			total: state.queue.length,
			shown: state.shown,
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : undefined,
			votes: state.phase === 'reveal' ? state.votes : null,
			reveal: state.reveal,
			scores: state.scores,
			sips: ctx.config.drink ? state.sips : null
		};
	}
};
