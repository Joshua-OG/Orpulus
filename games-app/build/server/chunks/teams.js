// src/lib/games/teams.js
var TEAMS = [
	{
		id: 0,
		name: "Red Rockets",
		emoji: "🚀",
		color: "#f43f5e"
	},
	{
		id: 1,
		name: "Blue Sharks",
		emoji: "🦈",
		color: "#3b82f6"
	},
	{
		id: 2,
		name: "Green Geckos",
		emoji: "🦎",
		color: "#22c55e"
	},
	{
		id: 3,
		name: "Gold Lions",
		emoji: "🦁",
		color: "#f59e0b"
	}
];
var TEAM_COUNTS = [
	0,
	2,
	3,
	4
];
var TEAM_ENGINES = /* @__PURE__ */ new Set([
	"quiz",
	"bluff",
	"categories",
	"describe",
	"draw",
	"hottakes",
	"spectrum",
	"survey",
	"write",
	"typing",
	"reaction",
	"auction",
	"bingo",
	"selfquiz",
	"cluegrid",
	"howwell",
	"debate",
	"telephone",
	"memory",
	"twotruths"
]);
/** Can this catalog entry be played in teams? */
var supportsTeams = (g) => !!g && g.kind === "room" && g.players[1] >= 4 && TEAM_ENGINES.has(g.engine);
/** Index of the team with the fewest members (ties → lowest index). */
function smallestTeam(teamOf, count) {
	const sizes = Array(count).fill(0);
	for (const t of Object.values(teamOf)) if (t != null && t < count) sizes[t]++;
	return sizes.indexOf(Math.min(...sizes));
}
/**
* Team standings from individual results [{playerId, score}], best first.
* @returns {{team:number, name:string, emoji:string, color:string, score:number, rank:number, members:string[]}[]}
*/
function teamStandings(results, teamOf, count) {
	const rows = TEAMS.slice(0, count).map((t) => ({
		team: t.id,
		name: t.name,
		emoji: t.emoji,
		color: t.color,
		score: 0,
		members: []
	}));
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
export { teamStandings as a, supportsTeams as i, TEAM_COUNTS as n, smallestTeam as r, TEAMS as t };

//# sourceMappingURL=teams.js.map