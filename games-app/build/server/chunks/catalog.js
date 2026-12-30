// src/lib/games/catalog.js
var CATEGORIES = [
	{
		id: "party",
		name: "Party",
		emoji: "🎉",
		color: "#f43f5e",
		blurb: "Phones out, TV on — chaos for 3 to 16."
	},
	{
		id: "drinking",
		name: "Drinking",
		emoji: "🍻",
		color: "#f59e0b",
		blurb: "18+. Every game has a no-alcohol mode."
	},
	{
		id: "couples",
		name: "Couples",
		emoji: "💑",
		color: "#ec4899",
		blurb: "Connection, laughs and date-night fuel."
	},
	{
		id: "intimate",
		name: "Intimate",
		emoji: "🔥",
		color: "#dc2626",
		blurb: "18+, PIN-locked, consent-first."
	},
	{
		id: "family",
		name: "Family",
		emoji: "👨‍👩‍👧‍👦",
		color: "#22c55e",
		blurb: "All ages. Grandma-approved."
	},
	{
		id: "adventure",
		name: "Adventures",
		emoji: "🧭",
		color: "#06b6d4",
		blurb: "Solo quests, stories and puzzles."
	},
	{
		id: "arcade",
		name: "Arcade",
		emoji: "🕹️",
		color: "#8b5cf6",
		blurb: "Quick-reflex classics, solo or versus."
	},
	{
		id: "social",
		name: "Icebreakers",
		emoji: "🎲",
		color: "#3b82f6",
		blurb: "Get any group talking."
	},
	{
		id: "creator",
		name: "Create",
		emoji: "🛠️",
		color: "#64748b",
		blurb: "Build your own decks, quizzes and stories."
	}
];
var heat = (def = "medium", max = "hot") => ({
	key: "heat",
	label: "Heat level",
	type: "select",
	default: def,
	choices: [
		{
			value: "mild",
			label: "🌶️ Mild"
		},
		{
			value: "medium",
			label: "🌶️🌶️ Medium"
		},
		...max === "hot" || max === "xxx" ? [{
			value: "hot",
			label: "🌶️🌶️🌶️ Hot"
		}] : [],
		...max === "xxx" ? [{
			value: "xxx",
			label: "🔥 XXX — no limits but yours"
		}] : []
	]
});
var custom = (help = "One card per line") => ({
	key: "custom",
	label: "Add your own cards",
	type: "text",
	default: "",
	help,
	maxLength: 8e3
});
var customDeck = {
	key: "customDeck",
	label: "Use a saved deck",
	type: "custom",
	kind: "deck",
	default: ""
};
var onlyCustom = {
	key: "onlyCustom",
	label: "Only use my cards",
	type: "toggle",
	default: false
};
var rounds = (def = 8, min = 3, max = 30) => ({
	key: "rounds",
	label: "Rounds",
	type: "number",
	default: def,
	min,
	max
});
var timer = (def = 60, min = 10, max = 300) => ({
	key: "timer",
	label: "Seconds per round",
	type: "number",
	default: def,
	min,
	max
});
var deckOpts = (h = "medium", max = "hot") => [
	heat(h, max),
	custom(),
	customDeck,
	onlyCustom
];
var plainDeckOpts = [
	custom(),
	customDeck,
	onlyCustom
];
var D = (o) => ({
	kind: "room",
	engine: "deck",
	minutes: 20,
	...o
});
var L = (o) => ({
	kind: "local",
	players: [1, 1],
	minutes: 10,
	...o
});
var CATALOG = [
	D({
		id: "date-night-planner",
		name: "Date Night for Two",
		emoji: "🌙",
		category: "couples",
		rating: "family",
		engine: "dateplan",
		players: [2, 2],
		minutes: 5,
		tagline: "Build a date on your phones and reveal the evening on your TV.",
		howTo: [
			"Join together on two phones and open TV mode on the big screen.",
			"Pick the times, meals, activities and treats you would enjoy.",
			"Lock both ballots to reveal your shared itinerary."
		],
		config: {},
		options: []
	}),
	D({
		id: "never-ever",
		name: "Never Ever",
		emoji: "🙊",
		category: "drinking",
		rating: "adult",
		players: [2, 20],
		tagline: "Never have I ever… sip if you have.",
		howTo: [
			"A prompt appears for everyone.",
			"Tap \"I have\" if it applies to you — honesty is the whole game.",
			"Reveal shows who's guilty. Guilty players sip (or do the forfeit).",
			"Scoreboard tracks sips all night."
		],
		config: {
			decks: ["never-ever"],
			mode: "tally",
			drink: true
		},
		options: deckOpts("medium")
	}),
	{
		id: "royal-deck",
		name: "Royal Deck",
		emoji: "👑",
		category: "drinking",
		rating: "adult",
		kind: "room",
		engine: "royal",
		players: [2, 16],
		minutes: 30,
		tagline: "The classic one-rule-per-card circle game, digitized.",
		howTo: [
			"Take turns drawing from a shuffled 52-card deck.",
			"Each rank has a rule (edit them in House Rules).",
			"Drawing a King adds to the Royal Cup — the 4th King drinks it!",
			"Rules made with a Jack stay active on screen."
		],
		config: {},
		options: [{
			key: "rules",
			label: "House rules",
			type: "custom",
			kind: "rules",
			default: ""
		}]
	},
	D({
		id: "most-likely",
		name: "Most Likely",
		emoji: "👉",
		category: "drinking",
		rating: "adult",
		players: [3, 20],
		tagline: "Vote on who's most likely to… top pick drinks.",
		howTo: [
			"Everyone secretly votes for a player.",
			"Votes are revealed together.",
			"Whoever gets the most votes drinks one sip per vote."
		],
		config: {
			decks: ["most-likely"],
			mode: "who",
			drink: true
		},
		options: deckOpts("medium")
	}),
	D({
		id: "spin-bottle",
		name: "Spin the Bottle 2.0",
		emoji: "🍾",
		category: "drinking",
		rating: "adult",
		players: [3, 16],
		tagline: "The bottle picks a partner, the card picks the challenge.",
		howTo: [
			"On your turn, spin the bottle.",
			"It lands on someone — you two get a challenge card.",
			"Everything is optional: pass for a new card or take the forfeit."
		],
		config: {
			decks: ["bottle"],
			mode: "prompt",
			display: "bottle",
			turns: true,
			drink: true
		},
		options: deckOpts("medium")
	}),
	D({
		id: "hot-seat",
		name: "Hot Seat",
		emoji: "🔥",
		category: "drinking",
		rating: "adult",
		players: [3, 16],
		tagline: "Rapid-fire questions. Hesitate and you sip.",
		howTo: [
			"The player in the hot seat answers the question before the timer runs out.",
			"Hesitate, dodge or run out of time? Sip.",
			"The seat rotates every card."
		],
		config: {
			decks: ["hot-seat"],
			mode: "prompt",
			turns: true,
			drink: true,
			timer: 8
		},
		options: deckOpts("medium")
	}),
	D({
		id: "roulette",
		name: "Ring of Fire Roulette",
		emoji: "🎡",
		category: "drinking",
		rating: "adult",
		players: [2, 16],
		tagline: "Spin the wheel of rules and mini-challenges.",
		howTo: [
			"Spin on your turn.",
			"Do what the wheel says.",
			"Rules stack up — keep track of who made what!"
		],
		config: {
			decks: ["roulette"],
			mode: "prompt",
			display: "wheel",
			turns: true,
			drink: true
		},
		options: plainDeckOpts
	}),
	{
		id: "higher-lower",
		name: "Higher / Lower",
		emoji: "⬆️",
		category: "drinking",
		rating: "adult",
		kind: "room",
		engine: "cards",
		players: [1, 12],
		minutes: 15,
		tagline: "Build a streak. Break it and drink the streak.",
		howTo: [
			"Guess whether the next card is higher or lower.",
			"Each correct guess grows the pile.",
			"Wrong? Drink one sip per card in the pile, and the pile resets.",
			"Pass the turn after 3 correct guesses in a row."
		],
		config: {
			mode: "higherlower",
			drink: true
		},
		options: []
	},
	{
		id: "pyramid",
		name: "Pyramid",
		emoji: "🔺",
		category: "drinking",
		rating: "adult",
		kind: "room",
		engine: "pyramid",
		players: [2, 10],
		minutes: 20,
		tagline: "Bluff your way up the pyramid.",
		howTo: [
			"Everyone gets 4 secret cards. Memorize them!",
			"Pyramid cards flip one by one — higher rows are worth more sips.",
			"If you claim to hold the same rank, hand out sips to someone.",
			"They can call your bluff: if you were lying you drink double; if not, they do."
		],
		config: {},
		options: []
	},
	{
		id: "bus-ride",
		name: "Bus Ride",
		emoji: "🚌",
		category: "drinking",
		rating: "adult",
		kind: "room",
		engine: "cards",
		players: [1, 12],
		minutes: 15,
		tagline: "Four guesses to get off the bus.",
		howTo: [
			"Red or black? Higher or lower? Inside or outside? Which suit?",
			"Get all four right in a row to get off the bus.",
			"Every wrong guess is a sip and you start over."
		],
		config: {
			mode: "bus",
			drink: true
		},
		options: []
	},
	{
		id: "two-truths-sip",
		name: "Two Truths & a Sip",
		emoji: "🤥",
		category: "drinking",
		rating: "adult",
		kind: "room",
		engine: "twotruths",
		players: [3, 12],
		minutes: 20,
		tagline: "Spot the lie. Fooled players drink.",
		howTo: [
			"Everyone writes two truths and one lie.",
			"One at a time, everyone guesses which is the lie.",
			"Fooled guessers sip. Fool everyone for bonus points."
		],
		config: { drink: true },
		options: []
	},
	{
		id: "thumb-master",
		name: "Thumb Master",
		emoji: "👍",
		category: "drinking",
		rating: "adult",
		kind: "room",
		engine: "reaction",
		players: [3, 16],
		minutes: 15,
		tagline: "A secret master can trigger a reflex round any time.",
		howTo: [
			"One player is secretly the Thumb Master.",
			"Whenever they hit their button, everyone races to tap.",
			"Last to tap drinks. The master rotates each round."
		],
		config: {
			mode: "thumb",
			drink: true
		},
		options: [rounds(8, 3, 20)]
	},
	L({
		id: "power-hour",
		name: "Power Hour",
		emoji: "⏱️",
		category: "drinking",
		rating: "adult",
		engine: "powerhour",
		players: [1, 30],
		minutes: 60,
		tagline: "A tiny sip every minute for 60 minutes — with chaos events.",
		howTo: [
			"Start the timer and put on a playlist.",
			"Every minute: one small sip (beer, seltzer or water!).",
			"Random events pop up: social sips, water breaks, dance-offs.",
			"Pace yourself. Water counts."
		]
	}),
	{
		id: "drunk-trivia",
		name: "Drunk Trivia",
		emoji: "🥴",
		category: "drinking",
		rating: "adult",
		kind: "room",
		engine: "quiz",
		players: [1, 16],
		minutes: 20,
		tagline: "Trivia that gets easier as the night gets blurrier.",
		howTo: [
			"Answer fast — speed earns more points.",
			"Wrong answers sip.",
			"Questions start medium and get easier every round."
		],
		config: {
			packs: [
				"general",
				"popculture",
				"food"
			],
			drink: true,
			easing: true
		},
		options: [rounds(12, 5, 40), timer(20, 8, 60)]
	},
	{
		id: "paranoia",
		name: "Paranoia",
		emoji: "🤫",
		category: "drinking",
		rating: "adult",
		kind: "room",
		engine: "paranoia",
		players: [3, 12],
		minutes: 20,
		tagline: "A secret question, a name out loud — drink to find out why.",
		howTo: [
			"The asker secretly sends a \"who's most likely\" question to the answerer.",
			"The answerer names a player out loud.",
			"The named player can drink to reveal the question to everyone — or stay paranoid."
		],
		config: {},
		options: [heat("medium")]
	},
	{
		id: "dice-destiny",
		name: "Dice of Destiny",
		emoji: "🎲",
		category: "drinking",
		rating: "adult",
		kind: "room",
		engine: "dice",
		players: [1, 16],
		minutes: 15,
		tagline: "Roll two dice. The combo decides your fate.",
		howTo: [
			"Roll on your turn.",
			"Doubles, sevens, snake eyes… every combo has a rule.",
			"Edit the rules in the lobby to make it yours."
		],
		config: { set: "destiny" },
		options: [{
			key: "rules",
			label: "House rules",
			type: "custom",
			kind: "rules",
			default: ""
		}]
	},
	{
		id: "bar-crawl",
		name: "Bar Crawl Board",
		emoji: "🗺️",
		category: "drinking",
		rating: "adult",
		kind: "room",
		engine: "pathboard",
		players: [2, 8],
		minutes: 30,
		tagline: "A board game where every square is a drink or a dare.",
		howTo: [
			"Roll and move your token.",
			"Do what your square says.",
			"Shortcuts and setbacks along the way. First to the last bar wins."
		],
		config: { board: "barcrawl" },
		options: []
	},
	D({
		id: "sip-or-spill",
		name: "Sip or Spill",
		emoji: "🫖",
		category: "drinking",
		rating: "adult",
		age: 21,
		players: [2, 8],
		minutes: 20,
		tagline: "Spill the tea or take the sip. Perfect for a small table.",
		howTo: [
			"On your turn pick Truth, Dare or Random.",
			"Answer honestly or do the dare, or sip (twice for a dare) and move on.",
			"Pass any card that crosses a line; no penalty.",
			"Turn up the heat in the lobby once everyone is warmed up."
		],
		config: {
			decks: ["sip-spill"],
			mode: "truthdare",
			turns: true,
			drink: true
		},
		options: deckOpts("mild")
	}),
	D({
		id: "never-after-dark",
		name: "Never Ever: After Dark",
		emoji: "🌚",
		category: "drinking",
		rating: "adult",
		age: 21,
		players: [3, 30],
		minutes: 20,
		tagline: "The spicy never-have-I-ever. Works for 3 or a packed house.",
		howTo: [
			"A prompt appears for everyone at once.",
			"Tap \"I have\" if it is true for you. Be honest!",
			"The reveal shows who is guilty; guilty players sip.",
			"The TV keeps the running tally all night."
		],
		config: {
			decks: ["never-after-dark"],
			mode: "tally",
			drink: true
		},
		options: deckOpts("medium")
	}),
	D({
		id: "pick-your-poison",
		name: "Pick Your Poison",
		emoji: "☠️",
		category: "drinking",
		rating: "adult",
		age: 21,
		players: [2, 30],
		minutes: 15,
		tagline: "Brutal would-you-rathers. The losing side drinks.",
		howTo: [
			"Everyone secretly picks A or B.",
			"Reveal the split on the TV.",
			"Whoever is in the minority drinks, then defends their choice."
		],
		config: {
			decks: ["poison"],
			mode: "choice",
			drink: true
		},
		options: deckOpts("medium")
	}),
	D({
		id: "crowd-control",
		name: "Crowd Control",
		emoji: "📣",
		category: "drinking",
		rating: "adult",
		age: 21,
		players: [6, 30],
		minutes: 30,
		tagline: "Group rules for big parties: everyone who… drinks.",
		howTo: [
			"Put it on the TV. The host taps for the next card.",
			"Everyone the card calls out drinks (or does the forfeit).",
			"Rule cards stick for the rest of the night.",
			"Water rounds are mandatory. Yes, really."
		],
		config: {
			decks: ["crowd-control"],
			mode: "prompt",
			drink: true
		},
		options: deckOpts("medium")
	}),
	D({
		id: "last-call",
		name: "Last Call Wheel",
		emoji: "🎯",
		category: "drinking",
		rating: "adult",
		age: 21,
		players: [2, 20],
		minutes: 15,
		tagline: "Spin for your fate. Sips, rules, freebies and water breaks.",
		howTo: [
			"Spin the wheel on your turn.",
			"Do whatever it lands on.",
			"Add your own segments in the lobby, one per line."
		],
		config: {
			decks: ["last-call"],
			mode: "prompt",
			display: "wheel",
			turns: true,
			drink: true
		},
		options: plainDeckOpts
	}),
	D({
		id: "wyr-drink",
		name: "Would You Drink Rather",
		emoji: "🤔",
		category: "drinking",
		rating: "adult",
		players: [2, 20],
		tagline: "Pick a side. The minority drinks.",
		howTo: [
			"Everyone picks A or B secretly.",
			"Reveal the split.",
			"Whoever is in the minority sips."
		],
		config: {
			decks: ["wyr-party"],
			mode: "choice",
			drink: true
		},
		options: deckOpts("medium")
	}),
	{
		id: "how-well",
		name: "How Well Do You Know Me",
		emoji: "🧠",
		category: "couples",
		rating: "family",
		kind: "room",
		engine: "howwell",
		players: [2, 8],
		minutes: 15,
		tagline: "Answer about yourself — they guess. Matches score.",
		howTo: [
			"Each round one player is the subject.",
			"The subject answers a question about themselves secretly.",
			"Everyone else guesses what they said.",
			"Matching answers score points. Works for friends too!"
		],
		config: {},
		options: [rounds(10, 4, 30)]
	},
	D({
		id: "thirty-six",
		name: "36 Questions Plus",
		emoji: "💞",
		category: "couples",
		rating: "family",
		players: [2, 4],
		tagline: "Questions that slowly get deeper, in three levels.",
		howTo: [
			"Take turns asking the question on screen.",
			"Both answer — no rushing.",
			"Level 1 is light, level 3 is deep. Go in order or pick a level."
		],
		config: {
			decks: ["thirty-six"],
			mode: "prompt",
			turns: true,
			sequential: true
		},
		options: [{
			key: "level",
			label: "Level",
			type: "select",
			default: "all",
			choices: [
				{
					value: "all",
					label: "All, in order"
				},
				{
					value: "1",
					label: "Level 1 — warm up"
				},
				{
					value: "2",
					label: "Level 2 — open up"
				},
				{
					value: "3",
					label: "Level 3 — go deep"
				}
			]
		}]
	}),
	L({
		id: "love-language",
		name: "Love Language Quest",
		emoji: "💌",
		category: "couples",
		rating: "family",
		engine: "lovelanguage",
		players: [1, 2],
		tagline: "Discover how you give and receive love — then try daily challenges.",
		howTo: [
			"Answer 15 quick either/or questions.",
			"See your love-language mix.",
			"Get a 7-day challenge plan for you or your partner."
		]
	}),
	D({
		id: "wyr-couples",
		name: "Would You Rather: Couples",
		emoji: "⚖️",
		category: "couples",
		rating: "adult",
		players: [2, 2],
		tagline: "Pick secretly, then see if you matched.",
		howTo: [
			"Both choose A or B on your own phones.",
			"Reveal — did you match?",
			"Talk about the ones you didn't."
		],
		config: {
			decks: ["wyr-couples"],
			mode: "choice",
			match: true
		},
		options: deckOpts("mild")
	}),
	L({
		id: "date-roulette",
		name: "Date Night Roulette",
		emoji: "🎰",
		category: "couples",
		rating: "family",
		engine: "slots",
		players: [1, 2],
		tagline: "Spin for a date idea, a budget and a twist.",
		howTo: [
			"Pull the lever.",
			"Lock any reel you like and re-spin the rest.",
			"Save your favorite combos for later."
		],
		config: {
			reels: [
				{
					deck: "date-ideas",
					label: "The date"
				},
				{
					deck: "date-budget",
					label: "Budget"
				},
				{
					deck: "date-twist",
					label: "The twist"
				}
			],
			saveKey: "date-roulette"
		}
	}),
	{
		id: "date-match",
		name: "Date Ideas Match",
		emoji: "💘",
		category: "couples",
		rating: "family",
		kind: "room",
		engine: "match",
		players: [2, 2],
		minutes: 10,
		tagline: "Swipe privately on date ideas. See only your mutual yeses.",
		howTo: [
			"Each of you swipes Yes / Maybe / No on your own phone.",
			"Nobody sees the other's answers.",
			"At the end, only the ideas you BOTH liked are revealed."
		],
		config: { items: "date-ideas" },
		options: []
	},
	D({
		id: "memory-lane",
		name: "Memory Lane",
		emoji: "📸",
		category: "couples",
		rating: "family",
		players: [2, 2],
		tagline: "Relive your best moments together.",
		howTo: ["Take turns answering prompts about your shared history.", "Tap ⭐ to save a favorite answer to your private timeline."],
		config: {
			decks: ["memory-lane"],
			mode: "prompt",
			turns: true
		},
		options: plainDeckOpts
	}),
	D({
		id: "future-us",
		name: "Future Us",
		emoji: "🔮",
		category: "couples",
		rating: "family",
		players: [2, 2],
		tagline: "Dream, plan, and build your bucket list.",
		howTo: ["Take turns answering prompts about your future.", "Turn the best ideas into a shared bucket list in Dream Builder."],
		config: {
			decks: ["future-us"],
			mode: "prompt",
			turns: true
		},
		options: plainDeckOpts
	}),
	{
		id: "couple-trivia",
		name: "Couple Trivia Duel",
		emoji: "🎯",
		category: "couples",
		rating: "family",
		kind: "room",
		engine: "selfquiz",
		players: [2, 8],
		minutes: 20,
		tagline: "Write trivia about yourself. See who really pays attention.",
		howTo: [
			"Everyone writes 3 questions about themselves (with the answer).",
			"Then everyone answers everyone else's questions.",
			"The question's author judges answers. Most correct wins."
		],
		config: {},
		options: [{
			key: "perPlayer",
			label: "Questions each",
			type: "number",
			default: 3,
			min: 1,
			max: 8
		}]
	},
	D({
		id: "compliment-battle",
		name: "Compliment Battle",
		emoji: "💐",
		category: "couples",
		rating: "family",
		players: [2, 12],
		tagline: "Timed compliment rounds. Everyone wins.",
		howTo: ["When it's your turn, deliver the compliment before the timer ends.", "The group votes 👏 for their favorites."],
		config: {
			decks: ["compliments"],
			mode: "prompt",
			turns: true,
			timer: 30
		},
		options: plainDeckOpts
	}),
	D({
		id: "tod-couples",
		name: "Truth or Dare: Couples",
		emoji: "😈",
		category: "couples",
		rating: "adult",
		players: [2, 2],
		tagline: "Sweet to spicy — you set the heat.",
		howTo: [
			"On your turn choose Truth, Dare or Random.",
			"Pass any card, no penalty.",
			"A check-in appears every few cards. Red means pause, always."
		],
		config: {
			decks: ["tod-couples"],
			mode: "truthdare",
			turns: true,
			checkin: 8
		},
		options: deckOpts("mild")
	}),
	L({
		id: "long-distance",
		name: "Long-Distance Daily",
		emoji: "🌍",
		category: "couples",
		rating: "family",
		engine: "daily",
		players: [2, 2],
		minutes: 2,
		tagline: "One question a day, answered by both of you, revealed together.",
		howTo: [
			"Pick your partner (they need an account here).",
			"Answer today's question.",
			"Once both of you answer, you can see each other's replies. Keep your streak alive!"
		]
	}),
	L({
		id: "checkin",
		name: "Relationship Check-In",
		emoji: "🫶",
		category: "couples",
		rating: "family",
		engine: "checkin",
		players: [1, 2],
		minutes: 20,
		tagline: "A gentle monthly conversation: wins, needs and goals.",
		howTo: [
			"Sit together with one device.",
			"Go step by step — no skipping the appreciation part!",
			"Save a summary for next month."
		]
	}),
	{
		id: "coop-escape",
		name: "Co-op Escape",
		emoji: "🗝️",
		category: "couples",
		rating: "family",
		kind: "room",
		engine: "escape",
		players: [2, 2],
		minutes: 25,
		tagline: "Two phones, two halves of every clue. Talk to escape.",
		howTo: [
			"Each player sees different clues.",
			"Describe what you see — you can't show your screen!",
			"Enter codes together to unlock each room."
		],
		config: {},
		options: []
	},
	{
		id: "draw-together",
		name: "Draw Together",
		emoji: "🎨",
		category: "couples",
		rating: "family",
		kind: "room",
		engine: "draw",
		players: [2, 12],
		minutes: 15,
		tagline: "Draw for your partner to guess — on a live shared canvas.",
		howTo: [
			"The drawer gets a secret word.",
			"Everyone else types guesses while watching live.",
			"Faster guesses score more. Take turns."
		],
		config: { pack: "couples" },
		options: [rounds(2, 1, 6), timer(80, 30, 180)]
	},
	L({
		id: "love-coupons",
		name: "Love Coupons",
		emoji: "🎟️",
		category: "couples",
		rating: "family",
		engine: "coupons",
		players: [1, 2],
		minutes: 5,
		tagline: "Create, gift and redeem digital coupons.",
		howTo: [
			"Design a coupon: \"Breakfast in bed\", \"I do the dishes\", …",
			"Gift it to your partner's account.",
			"They redeem it when they want — you get notified on your coupon wall."
		]
	}),
	D({
		id: "spark-deck",
		name: "Spark Deck",
		emoji: "✨",
		category: "intimate",
		rating: "intimate",
		players: [2, 2],
		tagline: "Flirty to steamy prompts, at your pace.",
		howTo: [
			"Take turns drawing prompts.",
			"Set the heat in the lobby — you can lower it any time.",
			"Pass freely. Check-ins every few cards. Pause anytime."
		],
		config: {
			decks: ["spark"],
			mode: "prompt",
			turns: true,
			checkin: 6
		},
		options: deckOpts("mild", "xxx")
	}),
	{
		id: "desire-match",
		name: "Desire Match",
		emoji: "💗",
		category: "intimate",
		rating: "intimate",
		kind: "room",
		engine: "match",
		players: [2, 2],
		minutes: 15,
		tagline: "Privately mark Yes / Maybe / No. Only mutual yeses are revealed.",
		howTo: [
			"Each partner answers privately on their own phone.",
			"Nobody ever sees a \"no\".",
			"At the end you see only what you both said yes (or yes + maybe) to."
		],
		config: { items: "desires" },
		options: [{
			key: "showMaybe",
			label: "Also reveal yes + maybe matches",
			type: "toggle",
			default: true
		}]
	},
	L({
		id: "slow-burn",
		name: "Slow Burn",
		emoji: "🕯️",
		category: "intimate",
		rating: "intimate",
		engine: "guided",
		players: [2, 2],
		minutes: 25,
		tagline: "Guided touch and massage timers with a calm pace.",
		howTo: [
			"Put the phone where you can both see it.",
			"Follow each gentle step; the timer moves you along.",
			"Swap roles halfway. Pause any time."
		],
		config: { script: "slowburn" }
	}),
	{
		id: "dice-romance",
		name: "Dice of Romance",
		emoji: "🎲",
		category: "intimate",
		rating: "intimate",
		kind: "room",
		engine: "dice",
		players: [1, 2],
		minutes: 15,
		tagline: "An action die and a place die. Customize every face.",
		howTo: [
			"Roll both dice.",
			"Do the action on the place, for as long as the timer says.",
			"Edit the faces in the lobby to fit your comfort zone."
		],
		config: { set: "romance" },
		options: [heat("medium", "xxx")]
	},
	{
		id: "fantasy-builder",
		name: "Fantasy Builder",
		emoji: "🌙",
		category: "intimate",
		rating: "intimate",
		kind: "room",
		engine: "fantasy",
		players: [2, 2],
		minutes: 15,
		tagline: "Each of you secretly picks ingredients. Claude weaves a romantic story.",
		howTo: [
			"Each partner privately picks a setting, a mood and a detail.",
			"Claude writes a tasteful, sensual short story mixing both.",
			"Read it aloud together. Keep it, or roll again."
		],
		config: {},
		options: [heat("medium")]
	},
	{
		id: "strip-trivia",
		name: "Strip Trivia",
		emoji: "🧦",
		category: "intimate",
		rating: "intimate",
		kind: "room",
		engine: "quiz",
		players: [2, 2],
		minutes: 20,
		tagline: "Trivia for two where wrong answers cost a layer (or a forfeit).",
		howTo: [
			"Answer trivia questions.",
			"Wrong answer? Remove one item of clothing — or choose a sweet forfeit instead.",
			"Socks count. Jewelry counts. Be generous with the rules."
		],
		config: {
			packs: [
				"general",
				"popculture",
				"science"
			],
			forfeit: "strip"
		},
		options: [rounds(12, 5, 30), timer(25, 10, 60)]
	},
	L({
		id: "seven-nights",
		name: "Seven Nights",
		emoji: "🌹",
		category: "intimate",
		rating: "intimate",
		engine: "nights",
		players: [2, 2],
		minutes: 30,
		tagline: "A week-long challenge. One sealed envelope unlocks each night.",
		howTo: [
			"Open tonight's envelope together.",
			"Complete it, mark it done — tomorrow's unlocks after midnight.",
			"Seven nights, seven new experiences."
		]
	}),
	D({
		id: "sensual-tod",
		name: "Sensual Truth or Dare",
		emoji: "💋",
		category: "intimate",
		rating: "intimate",
		players: [2, 2],
		tagline: "The grown-up deck. Limits always respected.",
		howTo: [
			"Choose Truth, Dare or Random on your turn.",
			"Add hard-limit words in the menu — matching cards disappear.",
			"Check-ins every few cards. Red pauses everything."
		],
		config: {
			decks: ["sensual-tod"],
			mode: "truthdare",
			turns: true,
			checkin: 6
		},
		options: deckOpts("medium", "xxx")
	}),
	D({
		id: "wheel-pleasure",
		name: "Wheel of Pleasure",
		emoji: "🎡",
		category: "intimate",
		rating: "intimate",
		players: [2, 2],
		tagline: "Spin for a custom activity. Each of you can add segments.",
		howTo: [
			"Spin the wheel.",
			"Do what it lands on.",
			"Add your own segments in the lobby (one per line)."
		],
		config: {
			decks: ["wheel-pleasure"],
			mode: "prompt",
			display: "wheel",
			turns: true,
			checkin: 6
		},
		options: deckOpts("medium", "xxx")
	}),
	D({
		id: "position-roulette",
		name: "Position Roulette",
		emoji: "🎰",
		category: "intimate",
		rating: "intimate",
		players: [2, 2],
		minutes: 30,
		tagline: "Draw a sex position, try it, rate it. From lazy Sunday to \"we need to stretch first\".",
		howTo: [
			"Draw a position on your turn — each card says how it works.",
			"Give it a proper go, then draw again or stay a while.",
			"Heat sets how adventurous it gets; 🔥 XXX includes oral, toys, bondage and anal (pass anything).",
			"Add hard-limit words (e.g. \"anal\") and those cards never show."
		],
		config: {
			decks: ["positions"],
			mode: "prompt",
			turns: true,
			checkin: 6
		},
		options: deckOpts("hot", "xxx")
	}),
	D({
		id: "filthy-mouth",
		name: "Filthy Mouth",
		emoji: "👄",
		category: "intimate",
		rating: "intimate",
		players: [2, 2],
		minutes: 20,
		tagline: "Dirty-talk training. Shy people start here; shameless people finish here.",
		howTo: [
			"Take turns drawing a dirty-talk challenge.",
			"Say it out loud, to their face. Blushing is allowed; stopping isn't (unless you pass).",
			"Turn the heat up as your vocabulary gets worse."
		],
		config: {
			decks: ["filthy-mouth"],
			mode: "prompt",
			turns: true,
			checkin: 8
		},
		options: deckOpts("xxx", "xxx")
	}),
	D({
		id: "tease-deny",
		name: "Tease & Deny",
		emoji: "⏳",
		category: "intimate",
		rating: "intimate",
		players: [2, 2],
		minutes: 30,
		tagline: "Edging, teasing and orgasm control. Whoever waits longest wins.",
		howTo: [
			"Take turns drawing a tease.",
			"Nobody finishes until a card (or your partner) says so.",
			"Red pauses everything, yellow turns the heat down a notch. Agree your limits first."
		],
		config: {
			decks: ["tease-deny"],
			mode: "prompt",
			turns: true,
			checkin: 5
		},
		options: deckOpts("xxx", "xxx")
	}),
	D({
		id: "power-play",
		name: "Power Play",
		emoji: "⛓️",
		category: "intimate",
		rating: "intimate",
		players: [2, 2],
		minutes: 30,
		tagline: "One leads, one obeys, then you switch. Commands, restraint, spanking — your rules.",
		howTo: [
			"Whoever draws the card is in charge for that card.",
			"Agree a safeword before you start (the red check-in works too).",
			"Mark anything off-limits with hard-limit words. Always end with the aftercare card."
		],
		config: {
			decks: ["power-play"],
			mode: "prompt",
			turns: true,
			checkin: 5
		},
		options: deckOpts("xxx", "xxx")
	}),
	{
		id: "kink-menu",
		name: "Kink Menu",
		emoji: "🍽️",
		category: "intimate",
		rating: "intimate",
		kind: "room",
		engine: "match",
		players: [2, 2],
		minutes: 10,
		tagline: "50 kinks, privately rated. You only ever see what you BOTH want.",
		howTo: [
			"Each of you rates every item Yes / Maybe / No on your own phone.",
			"Nobody ever sees the other's \"no\" — or even their \"maybe\" unless you both said it.",
			"At the end you get your shared menu. Order from it tonight."
		],
		config: { items: "kink-menu" },
		options: [{
			key: "showMaybe",
			label: "Also reveal yes + maybe matches",
			type: "toggle",
			default: true
		}]
	},
	L({
		id: "mood-setter",
		name: "Mood Setter",
		emoji: "🎶",
		category: "intimate",
		rating: "adult",
		engine: "mood",
		players: [1, 2],
		minutes: 2,
		tagline: "Ambient light screen, playlist picks and a starter prompt.",
		howTo: [
			"Pick a vibe.",
			"Turn your phone or TV into soft mood lighting.",
			"Get a playlist suggestion and an opening line."
		]
	}),
	{
		id: "bluff-words",
		name: "Bluff Words",
		emoji: "📖",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "bluff",
		players: [3, 12],
		minutes: 20,
		tagline: "Invent fake definitions for real, ridiculous words.",
		howTo: [
			"A strange real word appears.",
			"Everyone writes a believable fake definition.",
			"Vote for what you think is real.",
			"Points for finding the truth AND for fooling others."
		],
		config: { pack: "words" },
		options: [rounds(6, 3, 15), timer(75, 30, 180)]
	},
	{
		id: "caption-this",
		name: "Caption This",
		emoji: "🖼️",
		category: "party",
		rating: "teen",
		kind: "room",
		engine: "write",
		players: [3, 12],
		minutes: 20,
		tagline: "Caption the scene. Funniest caption wins.",
		howTo: [
			"A scene appears on screen.",
			"Write your funniest caption.",
			"Vote for your favorite (not your own!)."
		],
		config: { pack: "captions" },
		options: [rounds(6, 3, 15), timer(60, 20, 180)]
	},
	{
		id: "punchline",
		name: "Punchline",
		emoji: "🎤",
		category: "party",
		rating: "teen",
		kind: "room",
		engine: "write",
		players: [3, 12],
		minutes: 20,
		tagline: "Fill in the blank. The room picks the best punchline.",
		howTo: [
			"Everyone gets the same setup with a blank.",
			"Write the funniest punchline you can.",
			"Vote, laugh, repeat."
		],
		config: { pack: "punchlines" },
		options: [rounds(6, 3, 15), timer(60, 20, 180)]
	},
	{
		id: "doodle-telephone",
		name: "Doodle Telephone",
		emoji: "📞",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "telephone",
		players: [3, 12],
		minutes: 15,
		tagline: "Write, draw, describe, draw… watch it fall apart.",
		howTo: [
			"Everyone writes a weird prompt.",
			"Pass it on: the next person draws it.",
			"The next describes the drawing, and so on.",
			"At the end, replay every chain together."
		],
		config: {},
		options: [timer(60, 30, 180)]
	},
	{
		id: "secret-agent",
		name: "Secret Agent",
		emoji: "🕵️",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "spy",
		players: [3, 12],
		minutes: 10,
		tagline: "Everyone knows the location… except the spy.",
		howTo: [
			"Everyone sees the same location and a role — except the spy.",
			"Take turns asking each other questions.",
			"Find the spy before the timer ends — or the spy guesses the location to win."
		],
		config: {},
		options: [{
			key: "minutes",
			label: "Round minutes",
			type: "number",
			default: 7,
			min: 3,
			max: 15
		}]
	},
	{
		id: "werewolf",
		name: "Werewolf Village",
		emoji: "🐺",
		category: "party",
		rating: "teen",
		kind: "room",
		engine: "werewolf",
		players: [5, 16],
		minutes: 30,
		tagline: "Night falls. The wolves hunt. The village votes.",
		howTo: [
			"Everyone gets a secret role on their phone.",
			"At night, wolves pick a victim; the seer and doctor act.",
			"By day, discuss and vote someone out.",
			"Villagers win by finding all wolves; wolves win by outnumbering the village."
		],
		config: { theme: "village" },
		options: [{
			key: "discussion",
			label: "Day discussion (sec)",
			type: "number",
			default: 120,
			min: 30,
			max: 600
		}]
	},
	{
		id: "mafia-dinner",
		name: "Mafia Dinner",
		emoji: "🍝",
		category: "party",
		rating: "teen",
		kind: "room",
		engine: "werewolf",
		players: [5, 16],
		minutes: 30,
		tagline: "A dinner party. A family business. Someone won't make dessert.",
		howTo: [
			"Secret roles: Mafia, Detective, Medic, Guests.",
			"Each night the Mafia strikes; the Detective investigates.",
			"Each day the table accuses and votes."
		],
		config: { theme: "mafia" },
		options: [{
			key: "discussion",
			label: "Day discussion (sec)",
			type: "number",
			default: 120,
			min: 30,
			max: 600
		}]
	},
	{
		id: "imposter",
		name: "Imposter",
		emoji: "🫣",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "imposter",
		players: [3, 16],
		minutes: 15,
		tagline: "Everyone knows the secret word… except the imposter. Blend in or get caught.",
		howTo: [
			"Everyone peeks at the secret word on their phone (or passes one phone round). The imposter only sees the category.",
			"Go round the circle giving a one-word clue — vague enough to fool the imposter, clear enough to prove you know it.",
			"Talk it over, then everyone votes for who they think is faking.",
			"Catch the imposter and the crew scores — unless the imposter then guesses the word and steals the round!",
			"Put the room on the TV to see whose turn it is, the clues so far and the big reveal."
		],
		config: {},
		options: [
			{
				key: "category",
				label: "Word category",
				type: "select",
				default: "mixed",
				choices: [
					{
						value: "mixed",
						label: "🎲 Mixed"
					},
					{
						value: "food",
						label: "🍕 Food"
					},
					{
						value: "animals",
						label: "🐾 Animals"
					},
					{
						value: "places",
						label: "📍 Places"
					},
					{
						value: "jobs",
						label: "💼 Jobs"
					},
					{
						value: "home",
						label: "🏠 Around the house"
					},
					{
						value: "sports",
						label: "⚽ Sports & games"
					},
					{
						value: "transport",
						label: "🚗 Getting around"
					},
					{
						value: "things",
						label: "🎒 Everyday things"
					},
					{
						value: "fun",
						label: "🎉 Party & fun"
					},
					{
						value: "nature",
						label: "🌦️ Nature & weather"
					}
				]
			},
			{
				key: "imposters",
				label: "Imposters",
				type: "select",
				default: "auto",
				choices: [
					{
						value: "auto",
						label: "Auto (2 from 8 players)"
					},
					{
						value: "1",
						label: "1"
					},
					{
						value: "2",
						label: "2"
					}
				]
			},
			{
				key: "clueMode",
				label: "Clues",
				type: "select",
				default: "say",
				choices: [{
					value: "say",
					label: "🗣️ Say them out loud (tap when done)"
				}, {
					value: "type",
					label: "⌨️ Type them (shows on the TV)"
				}]
			},
			{
				key: "clueRounds",
				label: "Clues each",
				type: "number",
				default: 2,
				min: 1,
				max: 3
			},
			{
				key: "discuss",
				label: "Discussion (sec, 0 = straight to vote)",
				type: "number",
				default: 60,
				min: 0,
				max: 300
			},
			{
				key: "hint",
				label: "Imposter sees the category",
				type: "toggle",
				default: true
			},
			{
				key: "rounds",
				label: "Rounds",
				type: "number",
				default: 3,
				min: 1,
				max: 10
			}
		]
	},
	{
		id: "imposter-after-dark",
		name: "Imposter: After Dark",
		emoji: "😈",
		category: "party",
		rating: "adult",
		kind: "room",
		engine: "imposter",
		players: [3, 16],
		minutes: 15,
		tagline: "Imposter with grown-up words: bars, dating, nights out and spicy stuff.",
		howTo: [
			"Everyone peeks at the secret word (own phones, or pass one round). The imposter only sees the category.",
			"Go round giving one-word clues. Bonus points for keeping a straight face.",
			"Vote for who is faking it. A caught imposter can still steal the round by guessing the word.",
			"Two imposters kick in automatically from 8 players."
		],
		config: { pack: "adult" },
		options: [
			{
				key: "category",
				label: "Word category",
				type: "select",
				default: "mixed",
				choices: [
					{
						value: "mixed",
						label: "🎲 Mixed"
					},
					{
						value: "bar",
						label: "🍸 At the bar"
					},
					{
						value: "dating",
						label: "💘 Dating"
					},
					{
						value: "night",
						label: "🪩 Night out"
					},
					{
						value: "spicy",
						label: "🌶️ Spicy"
					}
				]
			},
			{
				key: "imposters",
				label: "Imposters",
				type: "select",
				default: "auto",
				choices: [
					{
						value: "auto",
						label: "Auto (2 from 8 players)"
					},
					{
						value: "1",
						label: "1"
					},
					{
						value: "2",
						label: "2"
					}
				]
			},
			{
				key: "clueMode",
				label: "Clues",
				type: "select",
				default: "say",
				choices: [{
					value: "say",
					label: "🗣️ Say them out loud (tap when done)"
				}, {
					value: "type",
					label: "⌨️ Type them (shows on the TV)"
				}]
			},
			{
				key: "clueRounds",
				label: "Clues each",
				type: "number",
				default: 2,
				min: 1,
				max: 3
			},
			{
				key: "discuss",
				label: "Discussion (sec, 0 = straight to vote)",
				type: "number",
				default: 60,
				min: 0,
				max: 300
			},
			{
				key: "hint",
				label: "Imposter sees the category",
				type: "toggle",
				default: true
			},
			{
				key: "rounds",
				label: "Rounds",
				type: "number",
				default: 3,
				min: 1,
				max: 10
			}
		]
	},
	D({
		id: "receipts",
		name: "Receipts",
		emoji: "🧾",
		category: "party",
		rating: "adult",
		players: [4, 30],
		minutes: 15,
		tagline: "\"Who in this room…\" Everyone votes. The top pick owns it.",
		howTo: [
			"A \"who here is most likely…\" card appears.",
			"Everyone secretly votes for a player.",
			"Votes are revealed together on the TV. Top pick explains themselves.",
			"Bigger groups make it better."
		],
		config: {
			decks: ["receipts"],
			mode: "who"
		},
		options: deckOpts("medium")
	}),
	D({
		id: "hot-seat-dark",
		name: "Hot Seat: After Dark",
		emoji: "🪑",
		category: "party",
		rating: "adult",
		players: [3, 8],
		minutes: 15,
		tagline: "Personal questions, eight seconds to answer. Best with a small crew.",
		howTo: [
			"The player in the hot seat answers before the timer runs out.",
			"Dodge or freeze and the group picks your forfeit.",
			"The seat rotates every card. Pass anything that is too much."
		],
		config: {
			decks: ["hot-seat-dark"],
			mode: "prompt",
			turns: true,
			timer: 8
		},
		options: deckOpts("medium")
	}),
	D({
		id: "dare-devil",
		name: "Dare Devil",
		emoji: "🤘",
		category: "party",
		rating: "adult",
		players: [3, 20],
		minutes: 20,
		tagline: "Embarrassing (not explicit) dares for brave groups.",
		howTo: [
			"Draw a dare on your turn.",
			"Do it, or take the forfeit the group picks.",
			"Pass any dare that crosses a line. Nobody has to do anything they don't want to."
		],
		config: {
			decks: ["dare-devil"],
			mode: "prompt",
			turns: true
		},
		options: deckOpts("mild")
	}),
	D({
		id: "never-filthy",
		name: "Never Ever: Filthy",
		emoji: "💦",
		category: "party",
		rating: "adult",
		players: [3, 30],
		minutes: 20,
		tagline: "Never have I ever… the sex edition. Confessions only — nobody touches anybody.",
		howTo: [
			"A filthy \"never have I ever\" appears for everyone.",
			"Tap \"I have\" if it's true. Honesty is the whole game.",
			"Reveal shows who's guilty — they owe the room the story (or pass).",
			"Talk-only: there are no physical dares in this game."
		],
		config: {
			decks: ["never-filthy"],
			mode: "tally"
		},
		options: deckOpts("hot")
	}),
	D({
		id: "most-likely-filthy",
		name: "Most Likely: Filthy",
		emoji: "👀",
		category: "party",
		rating: "adult",
		players: [3, 20],
		minutes: 15,
		tagline: "Who's the screamer? Who has the toy drawer? The room decides.",
		howTo: [
			"Everyone secretly votes for a player.",
			"Votes are revealed together on the TV.",
			"The winner confirms, denies, or tells the story. Pass anything."
		],
		config: {
			decks: ["most-likely-filthy"],
			mode: "who"
		},
		options: deckOpts("hot")
	}),
	D({
		id: "wyr-filthy",
		name: "Would You Rather: Filthy",
		emoji: "😏",
		category: "party",
		rating: "adult",
		players: [2, 20],
		minutes: 15,
		tagline: "Impossible bedroom choices. Pick a side, defend it, regret it.",
		howTo: [
			"Everyone picks A or B privately.",
			"The split is revealed — the minority has to defend themselves.",
			"Talk-only: nothing here asks anyone to do anything."
		],
		config: {
			decks: ["wyr-filthy"],
			mode: "choice"
		},
		options: deckOpts("hot")
	}),
	{
		id: "undercover",
		name: "Undercover Words",
		emoji: "🎭",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "undercover",
		players: [3, 12],
		minutes: 15,
		tagline: "Everyone has the same word — except one, who has a sneaky twin word.",
		howTo: [
			"Each player sees a word. One player's word is slightly different.",
			"Take turns giving a one-word clue about your word.",
			"Vote out who you think is undercover.",
			"The undercover wins by surviving to the final two."
		],
		config: {},
		options: []
	},
	{
		id: "clue-grid",
		name: "Clue Grid",
		emoji: "🟥",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "cluegrid",
		players: [4, 12],
		minutes: 20,
		tagline: "Two teams, one grid, one-word clues. Avoid the trap.",
		howTo: [
			"Two teams, each with a clue-giver who sees the secret map.",
			"Clue-givers give one word and a number.",
			"Teammates tap tiles they think match.",
			"Hit the trap tile and your team loses instantly!"
		],
		config: {},
		options: []
	},
	{
		id: "forbidden-words",
		name: "Forbidden Words",
		emoji: "🚫",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "describe",
		players: [4, 16],
		minutes: 20,
		tagline: "Describe the word without saying the banned ones.",
		howTo: [
			"Split into two teams automatically.",
			"The describer sees a word and the words they can't say.",
			"Their team shouts guesses. Tap ✅ for correct, skip if stuck.",
			"Opponents can buzz 🚨 if you slip!"
		],
		config: { pack: "forbidden" },
		options: [rounds(4, 1, 10), timer(60, 30, 120)]
	},
	{
		id: "charades",
		name: "Charades Live",
		emoji: "🙆",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "describe",
		players: [2, 16],
		minutes: 20,
		tagline: "Act it out. No words, no sounds.",
		howTo: [
			"The actor sees the word on their phone.",
			"Act it out silently for your team.",
			"Tap ✅ when they get it, ⏭️ to skip."
		],
		config: {
			pack: "charades",
			act: true
		},
		options: [rounds(4, 1, 10), timer(60, 30, 120)]
	},
	{
		id: "draw-it-out",
		name: "Draw It Out",
		emoji: "🖍️",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "draw",
		players: [2, 12],
		minutes: 15,
		tagline: "Pick a secret clue, sketch on your phone and race to guess on the big screen.",
		howTo: [
			"Choose a difficulty and invite friends using the room code.",
			"The artist picks one of three private clues and sketches it. Everyone else types guesses on their phone.",
			"Watch the canvas and scores in TV mode. The artist rotates each turn."
		],
		config: { difficultyPacks: true },
		options: [
			{
				key: "difficulty",
				label: "Clue difficulty",
				type: "select",
				default: "easy",
				choices: [
					{
						value: "easy",
						label: "Easy · simple objects"
					},
					{
						value: "medium",
						label: "Medium · places and actions"
					},
					{
						value: "hard",
						label: "Hard · unusual scenes"
					}
				]
			},
			rounds(2, 1, 6),
			timer(80, 30, 180)
		]
	},
	{
		id: "quick-draw",
		name: "Quick Draw",
		emoji: "✏️",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "draw",
		players: [2, 12],
		minutes: 15,
		tagline: "One draws, everyone guesses — live.",
		howTo: [
			"Drawer picks one of three words.",
			"Everyone watches the drawing live and types guesses.",
			"Faster correct guesses earn more; the drawer earns too."
		],
		config: { pack: "general" },
		options: [rounds(2, 1, 6), timer(80, 30, 180)]
	},
	{
		id: "hot-takes",
		name: "Hot Takes",
		emoji: "🌶️",
		category: "party",
		rating: "teen",
		kind: "room",
		engine: "hottakes",
		players: [3, 16],
		minutes: 15,
		tagline: "Rate the opinion, then guess where the room landed.",
		howTo: [
			"Rate each hot take from 0 (no way) to 10 (absolutely).",
			"Also guess the group average.",
			"Closest guess wins the round."
		],
		config: {},
		options: [rounds(8, 3, 20)]
	},
	{
		id: "spectrum",
		name: "Spectrum Dial",
		emoji: "🎛️",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "spectrum",
		players: [2, 16],
		minutes: 20,
		tagline: "A secret target on a spectrum. One clue. Can your team find it?",
		howTo: [
			"The psychic sees a hidden target on a spectrum like Cold ↔ Hot.",
			"They give one clue that sits at that spot.",
			"Everyone else drags the dial to guess.",
			"Closer = more points."
		],
		config: {},
		options: [rounds(8, 3, 20)]
	},
	{
		id: "fact-or-fib",
		name: "Fact or Fib",
		emoji: "🧐",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "bluff",
		players: [3, 12],
		minutes: 20,
		tagline: "Fill in the blank of a true fact with a convincing lie.",
		howTo: [
			"A bizarre true fact appears with a blank.",
			"Write a fake answer that sounds true.",
			"Find the real answer among the lies."
		],
		config: { pack: "facts" },
		options: [rounds(6, 3, 15), timer(60, 20, 180)]
	},
	{
		id: "quiz-night",
		name: "Quiz Night",
		emoji: "🧠",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "quiz",
		players: [1, 16],
		minutes: 20,
		tagline: "Hosted trivia with buzzer speed scoring and categories.",
		howTo: [
			"Answer on your phone; faster is better.",
			"Streak bonuses for consecutive right answers.",
			"Pick categories in the lobby, or use your own quiz from Quiz Builder."
		],
		config: { packs: [
			"general",
			"science",
			"history",
			"geography",
			"popculture",
			"sports",
			"food",
			"music"
		] },
		options: [
			{
				key: "category",
				label: "Category",
				type: "select",
				default: "all",
				choices: [
					{
						value: "all",
						label: "Everything"
					},
					{
						value: "general",
						label: "General"
					},
					{
						value: "science",
						label: "Science & Nature"
					},
					{
						value: "history",
						label: "History"
					},
					{
						value: "geography",
						label: "Geography"
					},
					{
						value: "popculture",
						label: "Pop culture"
					},
					{
						value: "sports",
						label: "Sports"
					},
					{
						value: "food",
						label: "Food & Drink"
					},
					{
						value: "music",
						label: "Music"
					}
				]
			},
			{
				key: "customQuiz",
				label: "Use a saved quiz",
				type: "custom",
				kind: "quiz",
				default: ""
			},
			rounds(12, 5, 40),
			timer(20, 8, 60)
		]
	},
	{
		id: "music-trivia",
		name: "Music Trivia",
		emoji: "🎵",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "quiz",
		players: [1, 16],
		minutes: 15,
		tagline: "Artists, instruments, history and one-hit wonders.",
		howTo: ["Answer fast for more points.", "Streaks earn bonuses."],
		config: { packs: ["music"] },
		options: [rounds(10, 5, 30), timer(20, 8, 60)]
	},
	{
		id: "emoji-decode",
		name: "Emoji Decode",
		emoji: "🤔",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "quiz",
		players: [1, 16],
		minutes: 15,
		tagline: "Guess the movie, phrase or thing from emoji.",
		howTo: ["An emoji puzzle appears.", "Pick the answer it spells out — fast!"],
		config: { packs: ["emoji"] },
		options: [rounds(10, 5, 30), timer(20, 8, 60)]
	},
	{
		id: "auction-house",
		name: "Auction House",
		emoji: "🔨",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "auction",
		players: [3, 10],
		minutes: 20,
		tagline: "Bid on mystery lots with fake money. Some are treasure, some are junk.",
		howTo: [
			"Everyone starts with $1,000.",
			"Each lot comes with a hint. Bid live!",
			"Hidden values are revealed at the end. Richest collection wins."
		],
		config: {},
		options: [rounds(8, 4, 15)]
	},
	{
		id: "debate-club",
		name: "Debate Club",
		emoji: "🎙️",
		category: "party",
		rating: "teen",
		kind: "room",
		engine: "debate",
		players: [3, 16],
		minutes: 20,
		tagline: "Argue absurd positions. The crowd decides.",
		howTo: [
			"Two debaters get opposite sides of a ridiculous topic.",
			"Each gets 45 seconds to make their case.",
			"Everyone else votes for the winner."
		],
		config: {},
		options: [rounds(4, 1, 12), {
			key: "speech",
			label: "Seconds per speech",
			type: "number",
			default: 45,
			min: 15,
			max: 180
		}]
	},
	{
		id: "last-one-standing",
		name: "Last One Standing",
		emoji: "⚡",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "reaction",
		players: [2, 16],
		minutes: 10,
		tagline: "A gauntlet of reflex mini-games. Slowest each round is out.",
		howTo: [
			"Each round is a surprise mini-game: tap on green, find the odd emoji, count the dots…",
			"The slowest or wrong player is eliminated.",
			"Last player standing wins."
		],
		config: { mode: "gauntlet" },
		options: []
	},
	{
		id: "category-clash",
		name: "Category Clash",
		emoji: "🔤",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "categories",
		players: [2, 12],
		minutes: 20,
		tagline: "One letter, many categories. Unique answers score.",
		howTo: [
			"A random letter and a list of categories appear.",
			"Write an answer for each starting with that letter.",
			"Unique answers score; duplicates score zero.",
			"Players can veto silly answers."
		],
		config: {},
		options: [rounds(3, 1, 8), timer(90, 30, 240)]
	},
	{
		id: "two-truths",
		name: "Two Truths & a Lie",
		emoji: "🤥",
		category: "party",
		rating: "family",
		kind: "room",
		engine: "twotruths",
		players: [3, 12],
		minutes: 20,
		tagline: "The classic icebreaker, with scoring.",
		howTo: [
			"Everyone writes two truths and one lie.",
			"Guess each player's lie.",
			"Points for spotting lies and for fooling people."
		],
		config: { drink: false },
		options: []
	},
	D({
		id: "wyr-party",
		name: "Would You Rather",
		emoji: "🤷",
		category: "party",
		rating: "teen",
		players: [2, 20],
		tagline: "Impossible choices. See how the room splits.",
		howTo: ["Everyone picks A or B.", "See the split and defend your choice!"],
		config: {
			decks: ["wyr-party"],
			mode: "choice"
		},
		options: deckOpts("medium", "medium")
	}),
	{
		id: "survey-says",
		name: "Survey Says",
		emoji: "📋",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "survey",
		players: [2, 12],
		minutes: 20,
		tagline: "Guess the most popular survey answers.",
		howTo: [
			"\"Name something you take to the beach…\"",
			"Type guesses to uncover the board.",
			"More popular answers score more points. Three strikes and the round ends."
		],
		config: {},
		options: [rounds(5, 2, 12)]
	},
	{
		id: "picture-bingo",
		name: "Picture Bingo",
		emoji: "🎱",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "bingo",
		players: [1, 20],
		minutes: 15,
		tagline: "Bingo with pictures for little ones and words for big ones.",
		howTo: [
			"Everyone gets a unique card on their phone.",
			"The caller (the TV or host) draws pictures.",
			"Tap matches. Get a line and hit BINGO!"
		],
		config: {
			mode: "call",
			pack: "pictures"
		},
		options: [{
			key: "speed",
			label: "Seconds between calls",
			type: "number",
			default: 8,
			min: 3,
			max: 30
		}]
	},
	L({
		id: "scavenger-hunt",
		name: "Scavenger Hunt",
		emoji: "🔍",
		category: "family",
		rating: "family",
		engine: "scavenger",
		players: [1, 20],
		minutes: 30,
		tagline: "Indoor or outdoor hunts with photo proof.",
		howTo: [
			"Pick indoor or outdoor and the age group.",
			"Find each item and snap a photo.",
			"Race the clock or play relaxed."
		]
	}),
	{
		id: "story-chain",
		name: "Story Chain",
		emoji: "📜",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "storychain",
		players: [2, 12],
		minutes: 15,
		tagline: "Each person adds a sentence. Claude gives it a title and a finale.",
		howTo: [
			"A story starter appears.",
			"Take turns adding one sentence — you only see the last line!",
			"At the end, read the whole wild story. Claude writes a grand finale and title."
		],
		config: {},
		options: [rounds(3, 1, 8)]
	},
	{
		id: "animal-sounds",
		name: "Animal Sounds",
		emoji: "🐮",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "quiz",
		players: [1, 12],
		minutes: 10,
		tagline: "Which animal says that? For ages 3 and up.",
		howTo: [
			"The device reads the sound out loud.",
			"Tap the right animal picture.",
			"Everyone gets stickers — no losers here."
		],
		config: {
			packs: ["animals"],
			kids: true,
			speak: true
		},
		options: [rounds(10, 5, 20), timer(30, 10, 60)]
	},
	{
		id: "math-race",
		name: "Math Race",
		emoji: "➕",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "quiz",
		players: [1, 12],
		minutes: 10,
		tagline: "Timed math with age-scaled difficulty.",
		howTo: [
			"Pick a difficulty for the group.",
			"Answer as fast as you can.",
			"Streaks earn bonuses!"
		],
		config: { generator: "math" },
		options: [
			{
				key: "difficulty",
				label: "Difficulty",
				type: "select",
				default: "medium",
				choices: [
					{
						value: "easy",
						label: "Easy (ages 5–7)"
					},
					{
						value: "medium",
						label: "Medium (ages 8–11)"
					},
					{
						value: "hard",
						label: "Hard (12+)"
					}
				]
			},
			rounds(15, 5, 40),
			timer(15, 5, 60)
		]
	},
	{
		id: "spelling-bee",
		name: "Spelling Bee Arena",
		emoji: "🐝",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "quiz",
		players: [1, 12],
		minutes: 15,
		tagline: "Hear the word, type it right.",
		howTo: [
			"Each device speaks the word aloud (tap 🔊 to repeat).",
			"Type the spelling.",
			"Correct and fast earns the most points."
		],
		config: {
			generator: "spelling",
			speak: true
		},
		options: [
			{
				key: "difficulty",
				label: "Difficulty",
				type: "select",
				default: "medium",
				choices: [
					{
						value: "easy",
						label: "Easy"
					},
					{
						value: "medium",
						label: "Medium"
					},
					{
						value: "hard",
						label: "Hard"
					}
				]
			},
			rounds(10, 5, 30),
			timer(30, 10, 90)
		]
	},
	{
		id: "geography",
		name: "Geography Explorer",
		emoji: "🌍",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "quiz",
		players: [1, 16],
		minutes: 15,
		tagline: "Flags, capitals and landmarks.",
		howTo: ["Answer flag, capital and landmark questions.", "Fast answers earn more."],
		config: { packs: ["geography", "flags"] },
		options: [rounds(12, 5, 40), timer(20, 8, 60)]
	},
	{
		id: "memory-match",
		name: "Memory Match",
		emoji: "🃏",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "memory",
		players: [1, 6],
		minutes: 10,
		tagline: "Flip two cards. Find the pairs. Take turns.",
		howTo: [
			"Flip two cards on your turn.",
			"Match? Keep them and go again.",
			"Most pairs wins."
		],
		config: {},
		options: [{
			key: "theme",
			label: "Theme",
			type: "select",
			default: "animals",
			choices: [
				{
					value: "animals",
					label: "🐶 Animals"
				},
				{
					value: "food",
					label: "🍕 Food"
				},
				{
					value: "space",
					label: "🚀 Space"
				},
				{
					value: "sports",
					label: "⚽ Sports"
				}
			]
		}, {
			key: "pairs",
			label: "Pairs",
			type: "number",
			default: 10,
			min: 4,
			max: 18
		}]
	},
	{
		id: "tic-tac-toe",
		name: "Tic-Tac-Toe",
		emoji: "⭕",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "tictactoe",
		players: [1, 2],
		minutes: 5,
		tagline: "The classic. Play a friend or the bot.",
		howTo: ["Get three in a row.", "Alone? You'll play the bot."],
		config: {},
		options: [{
			key: "bot",
			label: "Bot difficulty",
			type: "select",
			default: "medium",
			choices: [
				{
					value: "easy",
					label: "Easy"
				},
				{
					value: "medium",
					label: "Medium"
				},
				{
					value: "hard",
					label: "Unbeatable"
				}
			]
		}]
	},
	{
		id: "four-in-a-row",
		name: "Four in a Row",
		emoji: "🔴",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "connect4",
		players: [1, 2],
		minutes: 10,
		tagline: "Drop discs, connect four.",
		howTo: [
			"Drop a disc into a column.",
			"Four in a row — any direction — wins.",
			"Alone? Play the bot."
		],
		config: {},
		options: [{
			key: "bot",
			label: "Bot difficulty",
			type: "select",
			default: "medium",
			choices: [
				{
					value: "easy",
					label: "Easy"
				},
				{
					value: "medium",
					label: "Medium"
				},
				{
					value: "hard",
					label: "Hard"
				}
			]
		}]
	},
	{
		id: "checkers",
		name: "Checkers",
		emoji: "⚫",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "checkers",
		players: [1, 2],
		minutes: 20,
		tagline: "Jump, capture, king me.",
		howTo: [
			"Move diagonally forward.",
			"Jumps are mandatory and can chain.",
			"Reach the far side to become a king.",
			"Alone? Play the bot."
		],
		config: {},
		options: []
	},
	{
		id: "dots-boxes",
		name: "Dots & Boxes",
		emoji: "🔲",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "dots",
		players: [2, 4],
		minutes: 10,
		tagline: "Draw lines, close boxes, go again.",
		howTo: [
			"Draw one line per turn.",
			"Close a box to claim it and take another turn.",
			"Most boxes wins."
		],
		config: {},
		options: [{
			key: "size",
			label: "Grid size",
			type: "number",
			default: 5,
			min: 3,
			max: 8
		}]
	},
	D({
		id: "ocho",
		name: "Ocho",
		emoji: "🃏",
		category: "family",
		rating: "family",
		engine: "ocho",
		players: [2, 8],
		minutes: 15,
		tagline: "Race to empty your hand with wilds, skips and reverses.",
		howTo: [
			"Match the active color or rank, or play a wild and choose a color.",
			"Draw one and pass if you prefer. A +2 makes the next player draw two and skip.",
			"Empty your hand first to win."
		],
		config: {},
		options: []
	}),
	D({
		id: "dungeons-dragons-pg13",
		name: "Dungeons & Dragons · The Glass Bell",
		emoji: "🐉",
		category: "adventure",
		rating: "teen",
		engine: "quests",
		players: [2, 4],
		minutes: 15,
		tagline: "A PG-13 fantasy quest to free a village from a glass dragon.",
		howTo: [
			"Pick fighter, bard or mage on your first turn.",
			"Lead encounters in turn. Roll a d20 with a bonus for your specialty.",
			"Win three of four encounters to earn the triumphant ending."
		],
		config: { campaign: "glass" },
		options: []
	}),
	D({
		id: "dungeons-dragons-after-dark",
		name: "Dungeons & Dragons · The Velvet Vice",
		emoji: "😈",
		category: "intimate",
		rating: "intimate",
		engine: "quests",
		players: [2, 4],
		minutes: 15,
		tagline: "An adults-only dungeon crawl through a devil’s scandalous cabaret.",
		howTo: [
			"Choose a class and take turns leading four encounters.",
			"Outwit the club with strength, charm or magic. Your class gives its specialty +5.",
			"Beat three encounters to reclaim your shadows and stick the devil with the bill."
		],
		config: { campaign: "velvet" },
		options: []
	}),
	{
		id: "ludo",
		name: "Ludo",
		emoji: "🎯",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "ludo",
		players: [2, 4],
		minutes: 30,
		tagline: "Race your four tokens home. Roll a 6 to get out.",
		howTo: [
			"Roll a 6 to bring a token out.",
			"Land on an opponent to send them home.",
			"A 6 gives you another roll.",
			"Get all four tokens home first."
		],
		config: {},
		options: []
	},
	{
		id: "snakes-ladders",
		name: "Snakes & Ladders",
		emoji: "🐍",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "pathboard",
		players: [1, 6],
		minutes: 15,
		tagline: "Climb ladders, dodge snakes, reach 100.",
		howTo: [
			"Roll and move.",
			"Ladders take you up, snakes slide you down.",
			"Land exactly on 100 to win."
		],
		config: { board: "ladders" },
		options: []
	},
	{
		id: "chess",
		name: "Chess",
		emoji: "♟️",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "chess",
		players: [1, 2],
		minutes: 30,
		tagline: "Full rules, a friendly bot, and a tutor mode that shows legal moves.",
		howTo: [
			"Tap a piece, then tap where to move.",
			"Tutor mode highlights legal moves and warns about hanging pieces.",
			"Alone? Play the bot."
		],
		config: {},
		options: [{
			key: "bot",
			label: "Bot level",
			type: "select",
			default: "medium",
			choices: [
				{
					value: "easy",
					label: "Beginner"
				},
				{
					value: "medium",
					label: "Club"
				},
				{
					value: "hard",
					label: "Tough"
				}
			]
		}, {
			key: "tutor",
			label: "Tutor mode",
			type: "toggle",
			default: true
		}]
	},
	L({
		id: "echo-pattern",
		name: "Echo Pattern",
		emoji: "🟢",
		category: "family",
		rating: "family",
		engine: "echo",
		tagline: "Watch the lights and sounds, then repeat the pattern.",
		howTo: [
			"Watch the pattern.",
			"Repeat it.",
			"Each round adds one more step."
		]
	}),
	{
		id: "family-trivia",
		name: "Family Trivia",
		emoji: "👪",
		category: "family",
		rating: "family",
		kind: "room",
		engine: "selfquiz",
		players: [2, 12],
		minutes: 20,
		tagline: "Questions about your own family, written by relatives.",
		howTo: [
			"Everyone writes questions about the family (\"Where did Grandma grow up?\").",
			"Everyone answers.",
			"The question writer judges. Learn family lore!"
		],
		config: { family: true },
		options: [{
			key: "perPlayer",
			label: "Questions each",
			type: "number",
			default: 3,
			min: 1,
			max: 8
		}]
	},
	L({
		id: "i-spy",
		name: "I Spy Camera",
		emoji: "📷",
		category: "family",
		rating: "family",
		engine: "ispy",
		players: [1, 6],
		tagline: "Find something of that color and snap it!",
		howTo: [
			"A color target appears.",
			"Find something that color and take a photo.",
			"The camera scores how close you got."
		]
	}),
	L({
		id: "bedtime",
		name: "Bedtime Adventure",
		emoji: "🌙",
		category: "family",
		rating: "family",
		engine: "bedtime",
		players: [1, 4],
		tagline: "A gentle choose-your-path story that always ends calmly.",
		howTo: [
			"Pick a hero and a place.",
			"Choose what happens next.",
			"Or ask Claude to write a brand-new story starring your child."
		]
	}),
	L({
		id: "chore-quest",
		name: "Chore Quest",
		emoji: "🧹",
		category: "family",
		rating: "family",
		engine: "chores",
		players: [1, 8],
		tagline: "Chores earn XP, levels and rewards.",
		howTo: [
			"Parents add chores with XP values and rewards.",
			"Kids complete chores to level up.",
			"Spend points on rewards parents create."
		]
	}),
	D({
		id: "holiday-cards",
		name: "Holiday Packs",
		emoji: "🎄",
		category: "family",
		rating: "family",
		players: [2, 20],
		tagline: "Seasonal conversation cards for every celebration.",
		howTo: ["Pick a holiday pack.", "Take turns answering cards around the table."],
		config: {
			decks: ["holiday-christmas"],
			mode: "prompt",
			turns: true
		},
		options: [{
			key: "deck",
			label: "Pack",
			type: "select",
			default: "holiday-christmas",
			choices: [
				{
					value: "holiday-christmas",
					label: "🎄 Christmas"
				},
				{
					value: "holiday-halloween",
					label: "🎃 Halloween"
				},
				{
					value: "holiday-thanksgiving",
					label: "🦃 Thanksgiving"
				},
				{
					value: "holiday-eid",
					label: "🌙 Eid"
				},
				{
					value: "holiday-newyear",
					label: "🎆 New Year"
				},
				{
					value: "holiday-birthday",
					label: "🎂 Birthday"
				},
				{
					value: "holiday-valentine",
					label: "💝 Valentine's"
				}
			]
		}, custom()]
	}),
	L({
		id: "life-quest",
		name: "Life Quest RPG",
		emoji: "🗡️",
		category: "adventure",
		rating: "family",
		engine: "lifequest",
		minutes: 5,
		tagline: "Your real goals become quests. Level up your actual life.",
		howTo: [
			"Create your character.",
			"Add quests (daily habits, side quests, epic goals).",
			"Complete them for XP and skill points.",
			"Ask Claude to break a big goal into a quest line."
		]
	}),
	L({
		id: "choose-path",
		name: "Choose Your Path",
		emoji: "📚",
		category: "adventure",
		rating: "teen",
		engine: "story",
		minutes: 15,
		tagline: "Branching interactive fiction: fantasy, sci-fi, noir and spooky.",
		howTo: [
			"Pick a story.",
			"Make choices — some are permanent!",
			"Find every ending. Play stories from Story Builder too."
		]
	}),
	L({
		id: "ai-dungeon",
		name: "AI Dungeon Master",
		emoji: "🐉",
		category: "adventure",
		rating: "teen",
		engine: "dungeon",
		minutes: 30,
		tagline: "An open-ended text RPG narrated by Claude — with dice, HP and inventory.",
		howTo: [
			"Pick a world and a character.",
			"Type anything you want to do.",
			"Claude narrates and rolls dice for risky actions.",
			"Your adventure auto-saves."
		]
	}),
	L({
		id: "daily-word",
		name: "Daily Word",
		emoji: "🟩",
		category: "adventure",
		rating: "family",
		engine: "dailyword",
		minutes: 5,
		tagline: "Guess the five-letter word in six tries. New word every day.",
		howTo: [
			"Type a five-letter word.",
			"Green = right letter, right spot. Yellow = wrong spot. Gray = not in word.",
			"Keep your streak going!"
		]
	}),
	L({
		id: "escape-solo",
		name: "Escape Room Solo",
		emoji: "🚪",
		category: "adventure",
		rating: "family",
		engine: "escaperoom",
		minutes: 20,
		tagline: "Search, combine items, crack codes, escape.",
		howTo: [
			"Tap objects to inspect them.",
			"Collect items and use them.",
			"Enter codes into locks. Hints available."
		]
	}),
	L({
		id: "detective",
		name: "Mystery Detective",
		emoji: "🔎",
		category: "adventure",
		rating: "teen",
		engine: "mystery",
		minutes: 25,
		tagline: "Examine evidence, interview suspects, name the culprit.",
		howTo: [
			"Read the case file.",
			"Inspect evidence and question suspects.",
			"Make your accusation — you only get one shot.",
			"Or have Claude generate a fresh case."
		]
	}),
	L({
		id: "journal",
		name: "Journal Odyssey",
		emoji: "📓",
		category: "adventure",
		rating: "family",
		engine: "journal",
		minutes: 10,
		tagline: "Reflection prompts framed as a hero's journey.",
		howTo: [
			"Each chapter has a prompt.",
			"Write freely; entries are private to your account.",
			"Optionally ask Claude for a gentle reflection on your entry."
		]
	}),
	L({
		id: "survival",
		name: "Survival Sim",
		emoji: "🏝️",
		category: "adventure",
		rating: "teen",
		engine: "survival",
		minutes: 15,
		tagline: "Shipwrecked. Manage food, water, energy and morale for 20 days.",
		howTo: [
			"Each day choose an action.",
			"Random events will test you.",
			"Survive 20 days or signal a rescue."
		]
	}),
	L({
		id: "dream-builder",
		name: "Dream Builder",
		emoji: "🌈",
		category: "adventure",
		rating: "family",
		engine: "dreams",
		minutes: 10,
		tagline: "A vision board plus 30-day challenges.",
		howTo: [
			"Add dreams to your board.",
			"Start a 30-day challenge and check off each day.",
			"Ask Claude to turn a dream into a 30-day plan."
		]
	}),
	L({
		id: "mindful",
		name: "Mindful Moments",
		emoji: "🫧",
		category: "adventure",
		rating: "family",
		engine: "breathe",
		minutes: 5,
		tagline: "Breathing exercises and calm mini-games.",
		howTo: [
			"Pick a pattern: box breathing, 4-7-8, or calm.",
			"Follow the circle.",
			"Try the pop-the-bubbles calm game."
		]
	}),
	L({
		id: "travel-roulette",
		name: "Travel Roulette",
		emoji: "✈️",
		category: "adventure",
		rating: "family",
		engine: "slots",
		tagline: "Spin for where, when, how — and a mission.",
		howTo: [
			"Spin the reels.",
			"Lock what you like, respin the rest.",
			"Save your adventure ideas."
		],
		config: {
			reels: [
				{
					deck: "travel-where",
					label: "Where"
				},
				{
					deck: "travel-when",
					label: "When"
				},
				{
					deck: "travel-how",
					label: "How"
				},
				{
					deck: "travel-quest",
					label: "Mission"
				}
			],
			saveKey: "travel-roulette"
		}
	}),
	L({
		id: "snake",
		name: "Snake Arena",
		emoji: "🐍",
		category: "arcade",
		rating: "family",
		engine: "snake",
		players: [1, 2],
		minutes: 5,
		tagline: "Eat, grow, don't bite yourself. Local 2-player versus too.",
		howTo: ["Arrow keys / WASD or swipe.", "2-player: P1 uses WASD, P2 uses arrows."]
	}),
	L({
		id: "block-drop",
		name: "Block Drop",
		emoji: "🧱",
		category: "arcade",
		rating: "family",
		engine: "blocks",
		minutes: 10,
		tagline: "Falling blocks. Clear lines. Go fast.",
		howTo: ["← → move, ↑ rotate, ↓ soft drop, space hard drop.", "On mobile use the on-screen buttons."]
	}),
	{
		id: "pong-party",
		name: "Pong Party",
		emoji: "🏓",
		category: "arcade",
		rating: "family",
		kind: "room",
		engine: "pong",
		players: [1, 4],
		minutes: 5,
		tagline: "Up to 4 players — your phone is your paddle. Bots fill empty sides.",
		howTo: [
			"Put the room on a TV (TV mode) or play on your phone.",
			"Drag on your phone to move your paddle.",
			"Miss the ball and you lose a life. Last paddle standing wins."
		],
		config: {},
		options: [{
			key: "lives",
			label: "Lives",
			type: "number",
			default: 5,
			min: 1,
			max: 15
		}]
	},
	L({
		id: "asteroids",
		name: "Asteroid Field",
		emoji: "☄️",
		category: "arcade",
		rating: "family",
		engine: "asteroids",
		minutes: 10,
		tagline: "Thrust, rotate, blast rocks.",
		howTo: ["← → rotate, ↑ thrust, space shoots.", "Mobile: on-screen controls."]
	}),
	L({
		id: "merge-mania",
		name: "Merge Mania",
		emoji: "🔢",
		category: "arcade",
		rating: "family",
		engine: "merge",
		minutes: 10,
		tagline: "Slide tiles, merge numbers, reach 2048 and beyond.",
		howTo: ["Swipe or use arrow keys.", "Matching numbers merge."]
	}),
	L({
		id: "minesweeper",
		name: "Minesweeper",
		emoji: "💣",
		category: "arcade",
		rating: "family",
		engine: "minesweeper",
		minutes: 10,
		tagline: "Logic, numbers, and a few explosions.",
		howTo: ["Tap to reveal, long-press (or flag mode) to flag.", "Numbers count adjacent mines."]
	}),
	L({
		id: "sudoku",
		name: "Sudoku",
		emoji: "9️⃣",
		category: "arcade",
		rating: "family",
		engine: "sudoku",
		minutes: 15,
		tagline: "Fresh puzzles at four difficulty levels.",
		howTo: ["Fill every row, column and box with 1–9.", "Pencil mode for notes."]
	}),
	L({
		id: "solitaire",
		name: "Solitaire",
		emoji: "🂡",
		category: "arcade",
		rating: "family",
		engine: "solitaire",
		minutes: 15,
		tagline: "Classic Klondike patience.",
		howTo: [
			"Build foundations Ace to King by suit.",
			"Tableau: alternate colors, descending.",
			"Tap a card to auto-move it when possible."
		]
	}),
	{
		id: "typing-racer",
		name: "Typing Racer",
		emoji: "⌨️",
		category: "arcade",
		rating: "family",
		kind: "room",
		engine: "typing",
		players: [1, 10],
		minutes: 5,
		tagline: "Race friends at typing. Watch the cars move live.",
		howTo: [
			"Type the passage exactly.",
			"Mistakes must be fixed before moving on.",
			"Fastest WPM wins."
		],
		config: {},
		options: [rounds(3, 1, 10)]
	},
	{
		id: "reaction-duel",
		name: "Reaction Duel",
		emoji: "🤠",
		category: "arcade",
		rating: "family",
		kind: "room",
		engine: "reaction",
		players: [1, 10],
		minutes: 5,
		tagline: "Wait for it… DRAW! Fastest tap wins.",
		howTo: [
			"Wait for the screen to turn green.",
			"Tap as fast as you can.",
			"Tap too early and you're penalized."
		],
		config: { mode: "duel" },
		options: [rounds(5, 1, 15)]
	},
	D({
		id: "get-to-know",
		name: "Get To Know You",
		emoji: "👋",
		category: "social",
		rating: "family",
		players: [2, 20],
		tagline: "Light, fun questions for new groups.",
		howTo: ["Take turns answering.", "Anyone can ask a follow-up!"],
		config: {
			decks: ["get-to-know"],
			mode: "prompt",
			turns: true
		},
		options: plainDeckOpts
	}),
	D({
		id: "this-or-that",
		name: "This or That",
		emoji: "🔀",
		category: "social",
		rating: "family",
		players: [2, 30],
		tagline: "Quick binary choices — see who agrees.",
		howTo: ["Tap a side.", "See the room split instantly."],
		config: {
			decks: ["this-or-that"],
			mode: "choice"
		},
		options: plainDeckOpts
	}),
	{
		id: "human-bingo",
		name: "Human Bingo",
		emoji: "🙋",
		category: "social",
		rating: "family",
		kind: "room",
		engine: "bingo",
		players: [3, 40],
		minutes: 20,
		tagline: "\"Find someone who…\" — mingle to fill your card.",
		howTo: [
			"Each player gets a card of \"Find someone who…\" squares.",
			"Mingle! When someone matches, tap the square and pick their name.",
			"First full line wins."
		],
		config: {
			mode: "self",
			pack: "human"
		},
		options: []
	},
	D({
		id: "superlatives",
		name: "Superlatives",
		emoji: "🏆",
		category: "social",
		rating: "family",
		players: [3, 30],
		tagline: "Fun awards voted on at the end of the night.",
		howTo: [
			"Each card is an award.",
			"Everyone votes secretly.",
			"The winner gets the trophy — tracked on the scoreboard."
		],
		config: {
			decks: ["superlatives"],
			mode: "who"
		},
		options: plainDeckOpts
	}),
	D({
		id: "deep-talk",
		name: "Deep Talk",
		emoji: "🌊",
		category: "social",
		rating: "family",
		players: [2, 12],
		tagline: "Philosophical questions for friend groups.",
		howTo: ["One question at a time.", "Everyone can answer — no wrong answers."],
		config: {
			decks: ["deep-talk"],
			mode: "prompt",
			turns: true
		},
		options: plainDeckOpts
	}),
	{
		id: "deck-builder",
		name: "Deck Builder",
		emoji: "🃏",
		category: "creator",
		rating: "family",
		kind: "tool",
		href: "/create/deck",
		players: [1, 1],
		minutes: 5,
		tagline: "Write your own prompt decks for any card game.",
		howTo: ["Write cards, tag them with heat.", "Pick your deck in any card game's lobby."]
	},
	{
		id: "quiz-builder",
		name: "Quiz Builder",
		emoji: "❓",
		category: "creator",
		rating: "family",
		kind: "tool",
		href: "/create/quiz",
		players: [1, 1],
		minutes: 10,
		tagline: "Make trivia from your own content.",
		howTo: ["Write questions with 2–4 choices.", "Play it in Quiz Night."]
	},
	{
		id: "story-builder",
		name: "Story Builder",
		emoji: "🧵",
		category: "creator",
		rating: "family",
		kind: "tool",
		href: "/create/story",
		players: [1, 1],
		minutes: 20,
		tagline: "A visual editor for branching stories.",
		howTo: ["Add scenes and choices.", "Play it in Choose Your Path."]
	},
	{
		id: "house-rules",
		name: "House Rules Editor",
		emoji: "📏",
		category: "creator",
		rating: "adult",
		kind: "tool",
		href: "/create/rules",
		players: [1, 1],
		minutes: 5,
		tagline: "Customize Royal Deck and dice rules.",
		howTo: ["Change any card's rule.", "Pick your rule set in the lobby."]
	},
	{
		id: "ai-generator",
		name: "AI Pack Generator",
		emoji: "🤖",
		category: "creator",
		rating: "family",
		kind: "tool",
		href: "/create/ai",
		players: [1, 1],
		minutes: 2,
		tagline: "Describe a theme; Claude drafts a deck or quiz you can edit.",
		howTo: [
			"Describe what you want.",
			"Review and edit the draft.",
			"Save it and play."
		]
	}
];
var CATALOG_BY_ID = Object.fromEntries(CATALOG.map((g) => [g.id, g]));
var RATING_INFO = {
	family: {
		label: "Family",
		badge: "🟢",
		short: "All ages"
	},
	teen: {
		label: "Party 13+",
		badge: "🟡",
		short: "13+"
	},
	adult: {
		label: "Adults 18+",
		badge: "🔴",
		short: "18+"
	},
	intimate: {
		label: "Intimate 18+",
		badge: "🔥",
		short: "18+ 🔒"
	}
};
export { RATING_INFO as i, CATALOG_BY_ID as n, CATEGORIES as r, CATALOG as t };

//# sourceMappingURL=catalog.js.map