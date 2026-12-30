// Client-side access helper mirroring server rules (server always re-checks).
export const RATING_ORDER = ['family', 'teen', 'adult', 'intimate'];

export function maxRating(user) {
	if (!user) return 'teen';
	if (user.role === 'child') return 'family';
	if (!user.adultOk) return 'teen';
	if (user.hasPin && user.pinUnlocked) return 'intimate';
	return 'adult';
}
export const canPlay = (game, user) => RATING_ORDER.indexOf(game.rating) <= RATING_ORDER.indexOf(maxRating(user));

/** Should this game appear in the library at all? */
export function visible(game, user) {
	if (user?.role === 'child') return game.rating === 'family';
	if (game.rating === 'intimate') return !!user?.adultOk;
	return true;
}
export function lockReason(game, user) {
	if (canPlay(game, user)) return null;
	if (game.rating === 'intimate') return user?.hasPin ? 'Unlock with your PIN' : 'Set a PIN in your profile';
	if (game.rating === 'adult') return user ? 'Enable 18+ in your profile' : 'Sign in (18+)';
	return 'Locked';
}
