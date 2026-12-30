// Standard 52-card deck helpers.
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUITS = ['♠', '♥', '♦', '♣'];
export const rankValue = (c) => RANKS.indexOf(c.r) + 1; // A=1 … K=13
export const isRed = (c) => c.s === '♥' || c.s === '♦';
export function newDeck(ctx, decks = 1) {
	const d = [];
	for (let k = 0; k < decks; k++) for (const s of SUITS) for (const r of RANKS) d.push({ r, s });
	return ctx.shuffle(d);
}
