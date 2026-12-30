// Clue Grid: two teams, two clue-givers. Link words with one-word clues; avoid the trap word.
import { CLUE_WORDS } from '../content/party.js';
import { assert, clampText, norm } from './_util.js';

const other = (t) => (t === 'red' ? 'blue' : 'red');

function teamOf(state, id) {
	return state.teams.red.includes(id) ? 'red' : state.teams.blue.includes(id) ? 'blue' : null;
}
function deal(state, ctx) {
	const words = ctx.shuffle(CLUE_WORDS).slice(0, 25);
	const first = ctx.rand() < 0.5 ? 'red' : 'blue';
	const keys = [...Array(first === 'red' ? 9 : 8).fill('red'), ...Array(first === 'blue' ? 9 : 8).fill('blue'), ...Array(7).fill('neutral'), 'trap'];
	const key = ctx.shuffle(keys);
	state.cards = words.map((w, i) => ({ w, k: key[i], up: false, by: null }));
	state.turn = first;
	state.clue = null;
	state.guessesLeft = 0;
	state.phase = 'clue';
	state.history = [];
	state.winner = null;
}
function remaining(state, team) {
	return state.cards.filter((c) => c.k === team && !c.up).length;
}
function endTurn(state) {
	state.turn = other(state.turn);
	state.clue = null;
	state.guessesLeft = 0;
	state.phase = 'clue';
}
function win(state, ctx, team, why) {
	state.winner = team;
	state.why = why;
	state.phase = 'over';
	ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: teamOf(state, p.id) === team ? 1 : 0 })));
}

export default {
	setup(ctx) {
		const ids = ctx.shuffle(ctx.players.map((p) => p.id));
		const state = { teams: { red: [], blue: [] }, masters: { red: null, blue: null }, phase: 'teams' };
		ids.forEach((id, i) => state.teams[i % 2 ? 'blue' : 'red'].push(id));
		state.masters.red = state.teams.red[0] ?? null;
		state.masters.blue = state.teams.blue[0] ?? null;
		return state;
	},
	join(state, p) {
		const t = state.teams.red.length <= state.teams.blue.length ? 'red' : 'blue';
		state.teams[t].push(p.id);
	},
	action(state, a, ctx) {
		const me = a.playerId;
		const myTeam = teamOf(state, me);
		switch (a.type) {
			case 'join': {
				assert(state.phase === 'teams', 'Teams are locked');
				const t = a.team === 'blue' ? 'blue' : 'red';
				for (const k of ['red', 'blue']) {
					state.teams[k] = state.teams[k].filter((x) => x !== me);
					if (state.masters[k] === me) state.masters[k] = null;
				}
				state.teams[t].push(me);
				break;
			}
			case 'master':
				assert(state.phase === 'teams', 'Teams are locked');
				assert(myTeam, 'Join a team first');
				state.masters[myTeam] = me;
				break;
			case 'shuffle': {
				assert(me === ctx.hostId && state.phase === 'teams', 'Host only');
				const ids = ctx.shuffle(ctx.players.map((p) => p.id));
				state.teams = { red: [], blue: [] };
				ids.forEach((id, i) => state.teams[i % 2 ? 'blue' : 'red'].push(id));
				state.masters = { red: state.teams.red[0], blue: state.teams.blue[0] };
				break;
			}
			case 'start':
				assert(me === ctx.hostId, 'Host only');
				assert(state.teams.red.length >= 2 && state.teams.blue.length >= 2, 'Each team needs at least 2 players');
				assert(state.masters.red && state.masters.blue, 'Each team needs a clue-giver');
				deal(state, ctx);
				break;
			case 'clue': {
				assert(state.phase === 'clue', 'Not clue time');
				assert(me === state.masters[state.turn], "Only this team's clue-giver can give a clue");
				const word = clampText(a.word, 30).split(/\s+/)[0];
				assert(word, 'Give a one-word clue');
				assert(!state.cards.some((c) => !c.up && norm(c.w) === norm(word)), "You can't use a word on the board");
				const n = Math.max(0, Math.min(9, Math.round(Number(a.n) || 0)));
				state.clue = { word, n, team: state.turn };
				state.guessesLeft = n === 0 ? 25 : n + 1;
				state.history.unshift({ ...state.clue, found: 0 });
				state.phase = 'guess';
				break;
			}
			case 'guess': {
				assert(state.phase === 'guess', 'Wait for the clue');
				assert(myTeam === state.turn && me !== state.masters[state.turn], 'Only guessers of the active team can tap');
				const c = state.cards[Number(a.index)];
				assert(c && !c.up, 'Pick a hidden word');
				c.up = true;
				c.by = me;
				if (c.k === 'trap') return win(state, ctx, other(state.turn), `${state.turn === 'red' ? 'Red' : 'Blue'} hit the trap word!`);
				if (remaining(state, 'red') === 0) return win(state, ctx, 'red', 'Red found all their words!');
				if (remaining(state, 'blue') === 0) return win(state, ctx, 'blue', 'Blue found all their words!');
				if (c.k === state.turn) {
					state.history[0].found++;
					state.guessesLeft--;
					if (state.guessesLeft <= 0) endTurn(state);
				} else endTurn(state);
				break;
			}
			case 'pass':
				assert(state.phase === 'guess', 'Not now');
				assert(myTeam === state.turn || me === ctx.hostId, 'Not your turn');
				endTurn(state);
				break;
			case 'end':
				assert(me === ctx.hostId, 'Host only');
				win(state, ctx, remaining(state, 'red') <= remaining(state, 'blue') ? 'red' : 'blue', 'Host ended the game.');
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		const isMaster = me && (state.masters.red === me || state.masters.blue === me);
		const over = state.phase === 'over';
		return {
			phase: state.phase,
			teams: state.teams,
			masters: state.masters,
			myTeam: me ? teamOf(state, me) : null,
			isMaster: !!isMaster,
			cards: state.cards?.map((c) => ({ w: c.w, up: c.up, by: c.by, k: c.up || isMaster || over ? c.k : null })),
			turn: state.turn,
			clue: state.clue,
			guessesLeft: state.guessesLeft,
			left: state.cards ? { red: remaining(state, 'red'), blue: remaining(state, 'blue') } : null,
			history: state.history,
			winner: state.winner,
			why: state.why
		};
	}
};
