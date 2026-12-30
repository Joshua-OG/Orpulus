// Group play: split a room into teams. Everyone still plays their own turns; team score is the
// sum of its members' points. Shared by the server (standings) and the UI (names, colours).

export const TEAMS = [
	{ id: 0, name: 'Red Rockets', emoji: '🚀', color: '#f43f5e' },
	{ id: 1, name: 'Blue Sharks', emoji: '🦈', color: '#3b82f6' },
	{ id: 2, name: 'Green Geckos', emoji: '🦎', color: '#22c55e' },
	{ id: 3, name: 'Gold Lions', emoji: '🦁', color: '#f59e0b' }
];
export const TEAM_COUNTS = [0, 2, 3, 4];

// Competitive, points-based engines where adding up a team's points makes sense.
// (Not social deduction like werewolf/imposter, turn-based duels, or drinking tallies.)
const TEAM_ENGINES = new Set(['quiz', 'bluff', 'categories', 'describe', 'draw', 'hottakes', 'spectrum', 'survey', 'write', 'typing', 'reaction', 'auction', 'bingo', 'selfquiz', 'cluegrid', 'howwell', 'debate', 'telephone', 'memory', 'twotruths']);

/** Can this catalog entry be played in teams? */
export const supportsTeams = (g) => !!g && g.kind === 'room' && g.players[1] >= 4 && TEAM_ENGINES.has(g.engine);

/** Deal player ids into `count` teams as evenly as possible (ids should already be shuffled). */
export function dealTeams(ids, count) {
	const out = {};
	ids.forEach((id, i) => (out[id] = i % count));
	return out;
}

/** Index of the team with the fewest members (ties → lowest index). */
export function smallestTeam(teamOf, count) {
	const sizes = Array(count).fill(0);
	for (const t of Object.values(teamOf)) if (t != null && t < count) sizes[t]++;
	return sizes.indexOf(Math.min(...sizes));
}

/**
 * Team standings from individual results [{playerId, score}], best first.
 * @returns {{team:number, name:string, emoji:string, color:string, score:number, rank:number, members:string[]}[]}
 */
export function teamStandings(results, teamOf, count) {
	const rows = TEAMS.slice(0, count).map((t) => ({ team: t.id, name: t.name, emoji: t.emoji, color: t.color, score: 0, members: [] }));
	for (const r of results) {
		const t = teamOf[r.playerId];
		if (t == null || !rows[t]) continue;
		rows[t].score += Number(r.score) || 0;
		rows[t].members.push(r.playerId);
	}
	const live = rows.filter((r) => r.members.length).sort((a, b) => b.score - a.score);
	let rank = 0;
	let last = null;
	live.forEach((r, i) => {
		if (r.score !== last) rank = i + 1;
		last = r.score;
		r.rank = rank;
	});
	return live;
}
