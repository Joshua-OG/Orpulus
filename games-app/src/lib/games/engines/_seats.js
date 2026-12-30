// Two-seat turn-based helpers with an optional bot opponent.
export const BOT_NAMES = { easy: 'bot:Rookie', medium: 'bot:Ace', hard: 'bot:Master' };

/** seats[0] moves first. Solo players get a bot in the other seat. */
export function makeSeats(ctx) {
	const ids = ctx.shuffle(ctx.players.map((p) => p.id)).slice(0, 2);
	if (ids.length === 1) {
		const bot = BOT_NAMES[ctx.options.bot] || BOT_NAMES.medium;
		return ctx.rand() < 0.5 ? [ids[0], bot] : [bot, ids[0]];
	}
	return ids;
}
export const isBot = (id) => String(id).startsWith('bot');
export function finishSeats(ctx, seats, winnerSeat) {
	ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: winnerSeat === null ? 1 : seats[winnerSeat] === p.id ? 2 : 0 })));
}
