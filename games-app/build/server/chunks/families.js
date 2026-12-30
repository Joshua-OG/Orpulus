var BY_GAME = new Map([
	{
		id: "would-you-rather",
		versions: [
			["wyr-party", "Classic"],
			["wyr-couples", "Couples"],
			["wyr-drink", "Drinking"],
			["pick-your-poison", "Pick Your Poison"],
			["wyr-filthy", "Filthy"]
		]
	},
	{
		id: "never-ever",
		versions: [
			["never-ever", "Classic"],
			["never-after-dark", "After Dark"],
			["never-filthy", "Filthy"]
		]
	},
	{
		id: "most-likely",
		versions: [["most-likely", "Classic"], ["most-likely-filthy", "Filthy"]]
	},
	{
		id: "hot-seat",
		versions: [["hot-seat", "Drinking"], ["hot-seat-dark", "After Dark"]]
	},
	{
		id: "imposter",
		versions: [["imposter", "Classic"], ["imposter-after-dark", "After Dark"]]
	},
	{
		id: "two-truths",
		versions: [["two-truths", "Classic"], ["two-truths-sip", "Drinking"]]
	},
	{
		id: "drawing",
		versions: [
			["draw-it-out", "Draw It Out"],
			["quick-draw", "Quick Draw"],
			["draw-together", "For couples"]
		]
	},
	{
		id: "hidden-roles",
		versions: [["werewolf", "Werewolf"], ["mafia-dinner", "Mafia"]]
	},
	{
		id: "trivia",
		versions: [
			["quiz-night", "Everything"],
			["music-trivia", "Music"],
			["emoji-decode", "Emoji"],
			["geography", "Geography"],
			["drunk-trivia", "Drinking"]
		]
	},
	{
		id: "write-and-vote",
		versions: [["caption-this", "Captions"], ["punchline", "Punchlines"]]
	},
	{
		id: "bluffing",
		versions: [["bluff-words", "Fake definitions"], ["fact-or-fib", "Fake facts"]]
	},
	{
		id: "wheel",
		versions: [["roulette", "Ring of Fire"], ["last-call", "Last Call"]]
	}
].flatMap((f) => f.versions.map(([id]) => [id, f])));
var familyOf = (gameId) => {
	var _BY_GAME$get;
	return (_BY_GAME$get = BY_GAME.get(gameId)) !== null && _BY_GAME$get !== void 0 ? _BY_GAME$get : null;
};
/**
* Collapse a list of games to one entry per family, keeping the list's order.
* The card shown is the family's first version that's playable (else the first in the list).
* @returns {{game: any, versions: number}[]}
*/
function collapse(games, playable = () => true) {
	const out = [];
	const seen = /* @__PURE__ */ new Set();
	for (const g of games) {
		var _members$find;
		const f = familyOf(g.id);
		if (!f) {
			out.push({
				game: g,
				versions: 1
			});
			continue;
		}
		if (seen.has(f.id)) continue;
		seen.add(f.id);
		const members = f.versions.map(([id]) => games.find((x) => x.id === id)).filter(Boolean);
		out.push({
			game: (_members$find = members.find(playable)) !== null && _members$find !== void 0 ? _members$find : members[0],
			versions: members.length
		});
	}
	return out;
}
export { familyOf as n, collapse as t };

//# sourceMappingURL=families.js.map