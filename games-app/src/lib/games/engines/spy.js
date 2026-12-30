// Secret Agent: everyone knows the location except the spy. Find the spy before the spy finds the location.
import { SPY_LOCATIONS } from '../content/party.js';
import { assert, nameOf } from './_util.js';
import { setPhase, isCurrentTimeout, isPlayer } from './_phase.js';

function end(state, ctx, winner, why) {
	state.winner = winner; // 'spy' | 'agents'
	state.why = why;
	state.phase = 'over';
	const scores = ctx.players.map((p) => {
		const isSpy = state.spies.includes(p.id);
		let s = 0;
		if (winner === 'spy' && isSpy) s = 4;
		if (winner === 'agents' && !isSpy) s = 2 + (state.accuser === p.id ? 1 : 0);
		return { playerId: p.id, score: s };
	});
	ctx.finish(scores);
}

export default {
	setup(ctx) {
		const ids = ctx.players.map((p) => p.id);
		const nSpies = ids.length >= 8 ? 2 : 1;
		const loc = ctx.pick(SPY_LOCATIONS);
		const spies = ctx.shuffle(ids).slice(0, nSpies);
		const roles = {};
		const pool = ctx.shuffle(loc.roles);
		ids.filter((id) => !spies.includes(id)).forEach((id, i) => (roles[id] = pool[i % pool.length]));
		const state = { location: loc.name, spies, roles, first: ctx.pick(ids), vote: null, accuser: null, finalVotes: {}, winner: null, places: SPY_LOCATIONS.map((l) => l.name).sort() };
		setPhase(state, ctx, 'play', (Number(ctx.options.minutes) || 7) * 60);
		return state;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'play') {
				state.vote = null;
				setPhase(state, ctx, 'final', 60);
			} else if (state.phase === 'final') resolveFinal(state, ctx);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'accuse': {
				assert(state.phase === 'play', 'Not now');
				assert(!state.vote, 'A vote is already happening');
				assert(isPlayer(ctx, a.target) && a.target !== a.playerId, 'Accuse someone else');
				state.vote = { by: a.playerId, target: a.target, yes: { [a.playerId]: true }, no: {} };
				checkVote(state, ctx);
				break;
			}
			case 'voteAccuse': {
				assert(state.vote, 'No vote open');
				assert(a.playerId !== state.vote.target, "You can't vote on yourself");
				if (a.yes) {
					state.vote.yes[a.playerId] = true;
					delete state.vote.no[a.playerId];
				} else {
					state.vote.no[a.playerId] = true;
					delete state.vote.yes[a.playerId];
				}
				checkVote(state, ctx);
				break;
			}
			case 'guessLocation':
				assert(state.phase === 'play' || state.phase === 'final', 'Too late');
				assert(state.spies.includes(a.playerId), 'Only the spy can guess');
				if (a.place === state.location) end(state, ctx, 'spy', `${nameOf(ctx, a.playerId)} guessed the location!`);
				else end(state, ctx, 'agents', `${nameOf(ctx, a.playerId)} guessed "${String(a.place).slice(0, 40)}" — wrong!`);
				break;
			case 'finalVote':
				assert(state.phase === 'final', 'Not now');
				assert(isPlayer(ctx, a.target), 'Pick a player');
				state.finalVotes[a.playerId] = a.target;
				if (ctx.players.every((p) => state.finalVotes[p.id])) resolveFinal(state, ctx);
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				end(state, ctx, 'spy', 'The host ended the round.');
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me, ctx) {
		const isSpy = me && state.spies.includes(me);
		const over = state.phase === 'over';
		return {
			phase: state.phase,
			deadline: state.deadline,
			secs: state.secs,
			first: state.first,
			isSpy: !!isSpy,
			location: over || (me && !isSpy) ? state.location : null,
			role: me && !isSpy ? state.roles[me] : null,
			nSpies: state.spies.length,
			spies: over ? state.spies : null,
			roles: over ? state.roles : null,
			places: state.places,
			vote: state.vote ? { by: state.vote.by, target: state.vote.target, yes: Object.keys(state.vote.yes), no: Object.keys(state.vote.no) } : null,
			finalVoted: Object.keys(state.finalVotes),
			myFinal: me ? state.finalVotes[me] : null,
			winner: state.winner,
			why: state.why
		};
	}
};

function checkVote(state, ctx) {
	const v = state.vote;
	const voters = ctx.players.filter((p) => p.id !== v.target);
	if (Object.keys(v.no).length) {
		// Any "no" kills the accusation
		if (Object.keys(v.yes).length + Object.keys(v.no).length >= voters.length || Object.keys(v.no).length) {
			state.lastVote = { ...v, failed: true };
			state.vote = null;
		}
		return;
	}
	if (voters.every((p) => v.yes[p.id])) {
		state.accuser = v.by;
		state.vote = null;
		if (state.spies.includes(v.target)) end(state, ctx, 'agents', `${nameOf(ctx, v.target)} was the spy!`);
		else end(state, ctx, 'spy', `${nameOf(ctx, v.target)} was innocent. The spy escapes!`);
	}
}

function resolveFinal(state, ctx) {
	const counts = {};
	for (const t of Object.values(state.finalVotes)) counts[t] = (counts[t] || 0) + 1;
	const max = Math.max(0, ...Object.values(counts));
	const top = Object.keys(counts).filter((k) => counts[k] === max);
	if (top.length === 1 && state.spies.includes(top[0])) end(state, ctx, 'agents', `Time's up — the group caught ${nameOf(ctx, top[0])}!`);
	else end(state, ctx, 'spy', top.length === 1 ? `Time's up — ${nameOf(ctx, top[0])} was innocent!` : "Time's up — no agreement. The spy escapes!");
}
