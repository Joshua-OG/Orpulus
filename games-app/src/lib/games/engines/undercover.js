// Undercover Words: civilians share a word, the undercover has a similar one, Mr. White has none.
// Give one clue each per round, then vote someone out.
import { UNDERCOVER_PAIRS } from '../content/party.js';
import { assert, clampText, norm, nameOf } from './_util.js';
import { setPhase, isCurrentTimeout, isPlayer } from './_phase.js';

const CLUE_SECS = 40;
const VOTE_SECS = 45;

const aliveIds = (s) => s.order.filter((id) => s.alive[id]);

function startRound(state, ctx) {
	state.round++;
	state.clues[state.round] = {};
	state.votes = {};
	state.turnIdx = 0;
	// first speaker can't be Mr White on round 1
	let order = aliveIds(state);
	if (state.round === 1) order = order.filter((id) => state.roles[id] !== 'white').concat(order.filter((id) => state.roles[id] === 'white'));
	state.speakOrder = order;
	setPhase(state, ctx, 'clue', CLUE_SECS);
}
function nextSpeaker(state, ctx) {
	state.turnIdx++;
	while (state.turnIdx < state.speakOrder.length && !state.alive[state.speakOrder[state.turnIdx]]) state.turnIdx++;
	if (state.turnIdx >= state.speakOrder.length) setPhase(state, ctx, 'vote', VOTE_SECS);
	else setPhase(state, ctx, 'clue', CLUE_SECS);
}
function winCheck(state) {
	const a = aliveIds(state);
	const bad = a.filter((id) => state.roles[id] !== 'civilian').length;
	const civ = a.length - bad;
	if (!bad) return 'civilians';
	if (civ <= 1 || bad >= civ) return 'undercover';
	return null;
}
function finish(state, ctx, winner, why) {
	state.winner = winner;
	state.why = why;
	state.phase = 'over';
	ctx.finish(state.order.map((id) => {
		const civ = state.roles[id] === 'civilian';
		let s = 0;
		if (winner === 'civilians' && civ) s = 2;
		if (winner === 'undercover' && state.roles[id] === 'undercover') s = 10;
		if (winner === 'white' && state.roles[id] === 'white') s = 6;
		if (winner === 'undercover' && state.roles[id] === 'white') s = 6;
		return { playerId: id, score: s + (state.alive[id] ? 1 : 0) };
	}));
}
function resolveVote(state, ctx) {
	const counts = {};
	for (const t of Object.values(state.votes)) counts[t] = (counts[t] || 0) + 1;
	const max = Math.max(0, ...Object.values(counts));
	const top = Object.keys(counts).filter((k) => counts[k] === max);
	if (top.length !== 1) {
		state.lastOut = { tie: true };
		return startRound(state, ctx);
	}
	const out = top[0];
	state.alive[out] = false;
	state.lastOut = { id: out, role: state.roles[out] };
	if (state.roles[out] === 'white') return setPhase(state, ctx, 'whiteGuess', 45);
	const w = winCheck(state);
	if (w) return finish(state, ctx, w, w === 'civilians' ? 'All impostors found!' : 'The impostors survived!');
	startRound(state, ctx);
}

export default {
	setup(ctx) {
		const ids = ctx.shuffle(ctx.players.map((p) => p.id));
		const n = ids.length;
		let [civWord, ucWord] = ctx.pick(UNDERCOVER_PAIRS);
		if (ctx.rand() < 0.5) [civWord, ucWord] = [ucWord, civWord];
		const nUnder = n >= 8 ? 2 : 1;
		const nWhite = n >= 5 ? 1 : 0;
		const roles = {};
		ids.forEach((id, i) => (roles[id] = i < nUnder ? 'undercover' : i < nUnder + nWhite ? 'white' : 'civilian'));
		const state = { order: ctx.shuffle(ids), roles, civWord, ucWord, alive: Object.fromEntries(ids.map((id) => [id, true])), round: 0, clues: {}, votes: {}, lastOut: null, winner: null };
		startRound(state, ctx);
		return state;
	},
	action(state, a, ctx) {
		const speaker = state.speakOrder?.[state.turnIdx];
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'clue') {
				state.clues[state.round][speaker] = '…(silence)';
				nextSpeaker(state, ctx);
			} else if (state.phase === 'vote') resolveVote(state, ctx);
			else if (state.phase === 'whiteGuess') {
				const w = winCheck(state);
				w ? finish(state, ctx, w, 'Mr. White ran out of time.') : startRound(state, ctx);
			}
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'clue': {
				assert(state.phase === 'clue', 'Not clue time');
				assert(a.playerId === speaker, `It's ${nameOf(ctx, speaker)}'s turn`);
				const text = clampText(a.text, 40);
				assert(text, 'Say something');
				const mine = state.roles[a.playerId] === 'undercover' ? state.ucWord : state.civWord;
				assert(state.roles[a.playerId] === 'white' || !norm(text).includes(norm(mine)), "Don't say your word!");
				state.clues[state.round][a.playerId] = text;
				nextSpeaker(state, ctx);
				break;
			}
			case 'vote':
				assert(state.phase === 'vote', 'Not voting');
				assert(state.alive[a.playerId], 'Eliminated players cannot vote');
				assert(state.alive[a.target] && a.target !== a.playerId, 'Pick another player still in');
				state.votes[a.playerId] = a.target;
				if (aliveIds(state).every((id) => state.votes[id] || !isPlayer(ctx, id))) resolveVote(state, ctx);
				break;
			case 'whiteGuess': {
				assert(state.phase === 'whiteGuess' && state.lastOut?.id === a.playerId, 'Not your guess');
				if (norm(a.text) === norm(state.civWord)) return finish(state, ctx, 'white', `Mr. White guessed "${state.civWord}"!`);
				state.lastOut.guess = clampText(a.text, 40);
				const w = winCheck(state);
				w ? finish(state, ctx, w, `Mr. White guessed "${state.lastOut.guess}" — wrong!`) : startRound(state, ctx);
				break;
			}
			case 'skip':
				assert(a.playerId === ctx.hostId, 'Host only');
				if (state.phase === 'clue') {
					state.clues[state.round][speaker] = '…(skipped)';
					nextSpeaker(state, ctx);
				} else if (state.phase === 'vote') resolveVote(state, ctx);
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				finish(state, ctx, winCheck(state) || 'undercover', 'Host ended the game.');
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		const over = state.phase === 'over';
		const role = me ? state.roles[me] : null;
		const out = Object.fromEntries(state.order.filter((id) => !state.alive[id]).map((id) => [id, state.roles[id]]));
		return {
			phase: state.phase,
			round: state.round,
			deadline: state.deadline,
			secs: state.secs,
			order: state.order,
			speaker: state.speakOrder?.[state.turnIdx],
			myWord: role === 'white' ? null : role === 'undercover' ? state.ucWord : role === 'civilian' ? state.civWord : null,
			isWhite: role === 'white',
			alive: state.alive,
			clues: state.clues,
			voted: Object.keys(state.votes),
			myVote: me ? state.votes[me] : null,
			lastOut: state.lastOut,
			outRoles: out,
			roles: over ? state.roles : null,
			words: over ? { civilian: state.civWord, undercover: state.ucWord } : null,
			winner: state.winner,
			why: state.why
		};
	}
};
