// Game families: the same game with a different deck, theme or twist. Each version keeps its own id
// (so links, stats, favorites and AI apps keep working), but the library shows one card per family
// and the game page lets you switch version.
//
// PIN-locked (intimate) games never belong to a family: an open game's page must not hint at them.

export const FAMILIES = [
	{ id: 'would-you-rather', versions: [['wyr-party', 'Classic'], ['wyr-couples', 'Couples'], ['wyr-drink', 'Drinking'], ['pick-your-poison', 'Pick Your Poison'], ['wyr-filthy', 'Filthy']] },
	{ id: 'never-ever', versions: [['never-ever', 'Classic'], ['never-after-dark', 'After Dark'], ['never-filthy', 'Filthy']] },
	{ id: 'most-likely', versions: [['most-likely', 'Classic'], ['most-likely-filthy', 'Filthy']] },
	{ id: 'hot-seat', versions: [['hot-seat', 'Drinking'], ['hot-seat-dark', 'After Dark']] },
	{ id: 'imposter', versions: [['imposter', 'Classic'], ['imposter-after-dark', 'After Dark']] },
	{ id: 'two-truths', versions: [['two-truths', 'Classic'], ['two-truths-sip', 'Drinking']] },
	{ id: 'drawing', versions: [['draw-it-out', 'Draw It Out'], ['quick-draw', 'Quick Draw'], ['draw-together', 'For couples']] },
	{ id: 'hidden-roles', versions: [['werewolf', 'Werewolf'], ['mafia-dinner', 'Mafia']] },
	{ id: 'trivia', versions: [['quiz-night', 'Everything'], ['music-trivia', 'Music'], ['emoji-decode', 'Emoji'], ['geography', 'Geography'], ['drunk-trivia', 'Drinking']] },
	{ id: 'write-and-vote', versions: [['caption-this', 'Captions'], ['punchline', 'Punchlines']] },
	{ id: 'bluffing', versions: [['bluff-words', 'Fake definitions'], ['fact-or-fib', 'Fake facts']] },
	{ id: 'wheel', versions: [['roulette', 'Ring of Fire'], ['last-call', 'Last Call']] }
];

const BY_GAME = new Map(FAMILIES.flatMap((f) => f.versions.map(([id]) => [id, f])));

export const familyOf = (gameId) => BY_GAME.get(gameId) ?? null;

/** Short name of a game inside its family ("After Dark"), or null. */
export const versionLabel = (gameId) => familyOf(gameId)?.versions.find(([id]) => id === gameId)?.[1] ?? null;

/**
 * Collapse a list of games to one entry per family, keeping the list's order.
 * The card shown is the family's first version that's playable (else the first in the list).
 * @returns {{game: any, versions: number}[]}
 */
export function collapse(games, playable = () => true) {
	const out = [];
	const seen = new Set();
	for (const g of games) {
		const f = familyOf(g.id);
		if (!f) {
			out.push({ game: g, versions: 1 });
			continue;
		}
		if (seen.has(f.id)) continue;
		seen.add(f.id);
		const members = f.versions.map(([id]) => games.find((x) => x.id === id)).filter(Boolean);
		out.push({ game: members.find(playable) ?? members[0], versions: members.length });
	}
	return out;
}
