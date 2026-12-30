// src/lib/components/access.js
var RATING_ORDER = [
	"family",
	"teen",
	"adult",
	"intimate"
];
function maxRating(user) {
	if (!user) return "teen";
	if (user.role === "child") return "family";
	if (!user.adultOk) return "teen";
	if (user.hasPin && user.pinUnlocked) return "intimate";
	return "adult";
}
var canPlay = (game, user) => RATING_ORDER.indexOf(game.rating) <= RATING_ORDER.indexOf(maxRating(user));
/** Should this game appear in the library at all? */
function visible(game, user) {
	if ((user === null || user === void 0 ? void 0 : user.role) === "child") return game.rating === "family";
	if (game.rating === "intimate") return !!(user === null || user === void 0 ? void 0 : user.adultOk);
	return true;
}
function lockReason(game, user) {
	if (canPlay(game, user)) return null;
	if (game.rating === "intimate") return (user === null || user === void 0 ? void 0 : user.hasPin) ? "Unlock with your PIN" : "Set a PIN in your profile";
	if (game.rating === "adult") return user ? "Enable 18+ in your profile" : "Sign in (18+)";
	return "Locked";
}
export { visible as i, canPlay as n, lockReason as r, RATING_ORDER as t };

//# sourceMappingURL=access.js.map