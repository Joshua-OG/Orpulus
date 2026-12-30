// Board layouts for the pathboard engine.

// Bar Crawl: 32 squares. move: +n / -n jumps. Every "drink" has a no-alcohol alternative.
export const BARCRAWL = [
	{ t: '🚪 Start — the night begins!', k: 'start' },
	{ t: 'Pre-game: take a sip.', k: 'drink' },
	{ t: 'Toast to the person on your left. Both sip.', k: 'drink' },
	{ t: 'Taxi! Skip ahead 2.', k: 'jump', move: 2 },
	{ t: 'Tell the group your worst bar story.', k: 'dare' },
	{ t: 'Social! Everybody drinks.', k: 'drink' },
	{ t: 'Lost your ID… go back 3.', k: 'jump', move: -3 },
	{ t: 'Order for someone else: they sip, you pick who.', k: 'drink' },
	{ t: '🍹 Bar #1 — Happy hour: hand out 3 sips.', k: 'bar' },
	{ t: 'Do your best bartender impression.', k: 'dare' },
	{ t: 'Water break 💧 — everyone hydrates.', k: 'safe' },
	{ t: 'Dance-off with the player of your choice. Loser sips.', k: 'dare' },
	{ t: 'Shortcut through the alley: jump ahead 3.', k: 'jump', move: 3 },
	{ t: 'Spilled your drink. Sip twice.', k: 'drink' },
	{ t: 'Truth: who here would you call at 3am?', k: 'dare' },
	{ t: 'Wrong turn — back 2.', k: 'jump', move: -2 },
	{ t: '🍺 Bar #2 — karaoke night: sing a line or sip 3.', k: 'bar' },
	{ t: 'Everyone younger than you sips.', k: 'drink' },
	{ t: 'Make a rule that lasts until someone lands here again.', k: 'dare' },
	{ t: 'Snack stop 🍟 — safe square.', k: 'safe' },
	{ t: 'Phone check: show your last text or sip 2.', k: 'dare' },
	{ t: 'Bouncer says no. Back 4!', k: 'jump', move: -4 },
	{ t: 'Cheers! Pick a drinking buddy for the rest of the game.', k: 'drink' },
	{ t: 'Speak in an accent until your next turn.', k: 'dare' },
	{ t: '🍷 Bar #3 — rooftop views: everyone else sips.', k: 'bar' },
	{ t: 'Tell a joke. No laughs = sip.', k: 'dare' },
	{ t: 'Free ride home? Jump ahead 2.', k: 'jump', move: 2 },
	{ t: 'Last call! Finish what is in your glass (or drink a full water).', k: 'drink' },
	{ t: 'Compliment every player.', k: 'dare' },
	{ t: 'Kebab shop 🌯 — refuel, safe square.', k: 'safe' },
	{ t: 'Group photo! Everyone poses.', k: 'dare' },
	{ t: '🏁 Home! You survived the crawl.', k: 'finish' }
];

// Snakes & Ladders: 100 squares. from -> to.
export const LADDERS = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 };
export const SNAKES = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };
