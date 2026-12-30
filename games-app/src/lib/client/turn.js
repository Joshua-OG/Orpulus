// Reads "whose turn is it" and "who has already acted" out of any game's view, using the
// field names the engines share. Used by pass-and-play and the TV status strip.

/** Player id whose turn it is, or null for simultaneous / finished phases. */
export function turnOf(v, players) {
	if (!v || v.over || v.phase === 'over' || v.winner) return null;
	const seatTurn = Array.isArray(v.seats) && typeof v.turn === 'number' ? v.seats[v.turn] : null;
	const ids = [v.actor, v.speaker, v.writer, typeof v.current === 'string' ? v.current : null, typeof v.turn === 'string' ? v.turn : null, seatTurn?.id ?? seatTurn, v.upId];
	return ids.find((id) => typeof id === 'string' && players?.some((p) => p.id === id)) ?? null;
}

/** Ids of players who've done this phase's thing (voted, answered, ready, submitted…). */
export function doneOf(v) {
	if (!v) return new Set();
	return new Set([v.voted, v.answered, v.ready, v.submitted, Array.isArray(v.done) ? v.done : null].filter(Array.isArray).flat());
}

/** Scores keyed by player id, if the game keeps them. */
export function scoresOf(v) {
	return v?.scores && typeof v.scores === 'object' && !Array.isArray(v.scores) ? v.scores : null;
}
