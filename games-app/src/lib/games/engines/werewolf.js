// Werewolf Village / Mafia Dinner: hidden roles, night actions, day votes. The app narrates.
import { assert, nameOf } from './_util.js';
import { setPhase, isCurrentTimeout, isPlayer } from './_phase.js';

const NIGHT_SECS = 45;
const VOTE_SECS = 60;

const THEMES = {
	village: { wolf: 'Werewolf', wolves: 'Werewolves', seer: 'Seer', healer: 'Healer', villager: 'Villager', villagers: 'Villagers', killed: 'was found torn apart at dawn 🐺', saved: 'The Healer saved someone tonight! 🩹', nobody: 'Nobody died last night.', night: '🌙 Night falls on the village. Everyone close your eyes…', icon: { wolf: '🐺', seer: '🔮', healer: '🩹', villager: '🧑‍🌾' } },
	mafia: { wolf: 'Mafia', wolves: 'The Mafia', seer: 'Detective', healer: 'Doctor', villager: 'Civilian', villagers: 'Civilians', killed: 'was found sleeping with the fishes 🐟', saved: 'The Doctor saved someone tonight! 💉', nobody: 'A quiet night. Nobody was hit.', night: '🌃 The city sleeps. The Mafia goes to work…', icon: { wolf: '🕴️', seer: '🕵️', healer: '🧑‍⚕️', villager: '🧑' } }
};

function alive(state) {
	return Object.keys(state.roles).filter((id) => state.alive[id]);
}
function winCheck(state, ctx) {
	const a = alive(state);
	const wolves = a.filter((id) => state.roles[id] === 'wolf').length;
	const others = a.length - wolves;
	if (!wolves) return 'village';
	if (wolves >= others) return 'wolves';
	return null;
}
function finish(state, ctx, winner) {
	state.winner = winner;
	state.phase = 'over';
	ctx.finish(Object.keys(state.roles).map((id) => {
		const wolf = state.roles[id] === 'wolf';
		const won = (winner === 'wolves') === wolf;
		return { playerId: id, score: (won ? 3 : 0) + (state.alive[id] ? 1 : 0) };
	}));
}
function startNight(state, ctx) {
	state.night++;
	state.nightActs = { kill: {}, see: null, heal: null };
	state.seen = state.seen || {};
	state.log.unshift(THEMES[state.theme].night);
	setPhase(state, ctx, 'night', NIGHT_SECS);
}
function nightDone(state) {
	const a = alive(state);
	const wolves = a.filter((id) => state.roles[id] === 'wolf');
	const seer = a.find((id) => state.roles[id] === 'seer');
	const healer = a.find((id) => state.roles[id] === 'healer');
	return wolves.every((w) => state.nightActs.kill[w]) && (!seer || state.nightActs.see) && (!healer || state.nightActs.heal);
}
function resolveNight(state, ctx) {
	const T = THEMES[state.theme];
	const counts = {};
	for (const t of Object.values(state.nightActs.kill)) counts[t] = (counts[t] || 0) + 1;
	const max = Math.max(0, ...Object.values(counts));
	const top = Object.keys(counts).filter((k) => counts[k] === max);
	const victim = top.length ? top[ctx.randInt(top.length)] : null;
	let msg;
	if (victim && state.nightActs.heal === victim) msg = T.saved;
	else if (victim) {
		state.alive[victim] = false;
		msg = `${nameOf(ctx, victim)} ${T.killed}`;
		state.deaths.push({ id: victim, night: state.night, how: 'night' });
	} else msg = T.nobody;
	if (state.nightActs.see) {
		const seer = Object.keys(state.roles).find((id) => state.roles[id] === 'seer');
		state.seen[state.nightActs.see] = state.roles[state.nightActs.see] === 'wolf';
		state.seerId = seer;
	}
	state.dawn = { victim: victim && state.nightActs.heal !== victim ? victim : null, msg };
	state.log.unshift('☀️ ' + msg);
	const w = winCheck(state, ctx);
	if (w) return finish(state, ctx, w);
	state.votes = {};
	setPhase(state, ctx, 'day', Number(ctx.options.discussion) || 120);
}
function resolveVote(state, ctx) {
	const counts = {};
	for (const t of Object.values(state.votes)) counts[t] = (counts[t] || 0) + 1;
	const max = Math.max(0, ...Object.values(counts));
	const top = Object.keys(counts).filter((k) => counts[k] === max);
	let out = null;
	if (top.length === 1 && top[0] !== 'skip') {
		out = top[0];
		state.alive[out] = false;
		state.deaths.push({ id: out, day: state.night, how: 'vote' });
		state.log.unshift(`⚖️ The town voted out ${nameOf(ctx, out)}. They were a ${THEMES[state.theme][state.roles[out]]}.`);
	} else state.log.unshift('⚖️ No majority — nobody was voted out.');
	state.verdict = { out, role: out ? state.roles[out] : null, counts };
	const w = winCheck(state, ctx);
	if (w) return finish(state, ctx, w);
	setPhase(state, ctx, 'verdict', 8);
}

export default {
	setup(ctx) {
		const ids = ctx.shuffle(ctx.players.map((p) => p.id));
		const n = ids.length;
		const nWolves = n >= 12 ? 3 : n >= 7 ? 2 : 1;
		const roles = {};
		ids.forEach((id, i) => (roles[id] = i < nWolves ? 'wolf' : i === nWolves ? 'seer' : i === nWolves + 1 && n >= 6 ? 'healer' : 'villager'));
		const state = { theme: ctx.config.theme || 'village', roles, alive: Object.fromEntries(ids.map((id) => [id, true])), night: 0, log: [], deaths: [], votes: {}, seen: {}, winner: null, ready: {} };
		setPhase(state, ctx, 'roles', 25);
		return state;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'roles') startNight(state, ctx);
			else if (state.phase === 'night') resolveNight(state, ctx);
			else if (state.phase === 'day') {
				state.votes = {};
				setPhase(state, ctx, 'vote', VOTE_SECS);
			} else if (state.phase === 'vote') resolveVote(state, ctx);
			else if (state.phase === 'verdict') startNight(state, ctx);
			return;
		}
		const me = a.playerId;
		const myRole = state.roles[me];
		const amAlive = !!state.alive[me];
		switch (a.type) {
			case 'timeout':
				return;
			case 'ready':
				assert(state.phase === 'roles', 'Not now');
				state.ready[me] = true;
				if (Object.keys(state.roles).every((id) => state.ready[id] || !isPlayer(ctx, id))) startNight(state, ctx);
				break;
			case 'night': {
				assert(state.phase === 'night', "It's not night");
				assert(amAlive, 'The dead rest in peace');
				const t = a.target;
				assert(state.alive[t], 'Pick someone alive');
				if (myRole === 'wolf') {
					assert(state.roles[t] !== 'wolf', "Don't eat your own pack!");
					state.nightActs.kill[me] = t;
				} else if (myRole === 'seer') {
					assert(t !== me, 'You know yourself');
					assert(!state.nightActs.see, 'One vision per night');
					state.nightActs.see = t;
					state.seen[t] = state.roles[t] === 'wolf'; // visible to the seer right away
				} else if (myRole === 'healer') {
					assert(state.lastHeal !== t || alive(state).length <= 3, "You can't protect the same person two nights in a row");
					state.nightActs.heal = t;
					state.lastHeal = t;
				} else throw new Error('You have no night action — just sleep 😴');
				if (nightDone(state)) resolveNight(state, ctx);
				break;
			}
			case 'callVote':
				assert(state.phase === 'day', 'Not now');
				assert(me === ctx.hostId || amAlive, 'Only the living may call a vote');
				state.votes = {};
				setPhase(state, ctx, 'vote', VOTE_SECS);
				break;
			case 'vote': {
				assert(state.phase === 'vote', 'No vote right now');
				assert(amAlive, 'Ghosts cannot vote 👻');
				assert(a.target === 'skip' || state.alive[a.target], 'Pick someone alive');
				state.votes[me] = a.target;
				if (alive(state).every((id) => state.votes[id] || !isPlayer(ctx, id))) resolveVote(state, ctx);
				break;
			}
			case 'next':
				assert(me === ctx.hostId, 'Host only');
				if (state.phase === 'roles' || state.phase === 'verdict') startNight(state, ctx);
				else if (state.phase === 'night') resolveNight(state, ctx);
				else if (state.phase === 'day') setPhase(state, ctx, 'vote', VOTE_SECS);
				else if (state.phase === 'vote') resolveVote(state, ctx);
				break;
			case 'end':
				assert(me === ctx.hostId, 'Host only');
				finish(state, ctx, winCheck(state, ctx) || 'village');
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		const T = THEMES[state.theme];
		const over = state.phase === 'over';
		const dead = me && state.roles[me] && !state.alive[me];
		const myRole = me ? state.roles[me] : null;
		const allKnown = over || dead || !me;
		const wolfTeam = myRole === 'wolf' ? Object.keys(state.roles).filter((id) => state.roles[id] === 'wolf') : null;
		const revealed = Object.fromEntries(state.deaths.map((d) => [d.id, state.roles[d.id]]));
		return {
			theme: state.theme,
			names: { wolf: T.wolf, wolves: T.wolves, seer: T.seer, healer: T.healer, villager: T.villager, villagers: T.villagers },
			icons: T.icon,
			phase: state.phase,
			night: state.night,
			deadline: state.deadline,
			secs: state.secs,
			myRole,
			alive: state.alive,
			wolfTeam,
			wolfVotes: myRole === 'wolf' && state.phase === 'night' ? state.nightActs.kill : null,
			seen: myRole === 'seer' ? state.seen : null,
			myAct: state.phase === 'night' && me ? (myRole === 'wolf' ? state.nightActs.kill[me] : myRole === 'seer' ? state.nightActs.see : myRole === 'healer' ? state.nightActs.heal : null) : null,
			roles: allKnown && !(!me && !over) ? state.roles : revealed,
			tvMode: !me,
			dawn: state.dawn,
			votes: state.phase === 'vote' ? Object.keys(state.votes) : null,
			myVote: me ? state.votes[me] : null,
			verdict: state.verdict,
			log: state.log.slice(0, 12),
			ready: Object.keys(state.ready),
			winner: state.winner,
			// spectators/dead see the night actions live (no talking!)
			nightActs: dead && state.phase === 'night' ? state.nightActs : null
		};
	}
};
