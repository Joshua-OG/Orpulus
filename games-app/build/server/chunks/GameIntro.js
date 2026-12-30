import { i as derived, l as stringify, n as attr_style, t as attr_class } from "./server2.js";
import "./index-server.js";
// src/lib/games/themes.js
var P = {
	tavern: {
		colors: [
			"#f59e0b",
			"#fbbf24",
			"#fb923c"
		],
		sim: {
			kind: "bubbles",
			colors: [
				"#fde68a",
				"#fbbf24",
				"#fff7d6"
			]
		},
		burst: [
			"🍻",
			"🍺",
			"✨"
		],
		intro: "clink"
	},
	champagne: {
		colors: [
			"#facc15",
			"#f9a8d4",
			"#fde68a"
		],
		sim: {
			kind: "bubbles",
			colors: [
				"#fff7d6",
				"#fde68a",
				"#fbcfe8"
			],
			density: 1.3
		},
		burst: [
			"🍾",
			"🥂",
			"✨"
		],
		intro: "spin"
	},
	wheel: {
		colors: [
			"#f43f5e",
			"#f59e0b",
			"#22d3ee"
		],
		sim: { kind: "confetti" },
		burst: [
			"🎡",
			"🎉",
			"⭐"
		],
		intro: "spin"
	},
	cards: {
		colors: [
			"#ef4444",
			"#e2e8f0",
			"#22c55e"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"♠",
				"♥",
				"♦",
				"♣"
			],
			colors: ["#e2e8f0", "#ef4444"],
			motion: "tumble"
		},
		burst: [
			"🃏",
			"♥️",
			"♠️",
			"♦️",
			"♣️"
		],
		intro: "deal"
	},
	dice: {
		colors: [
			"#f43f5e",
			"#f8fafc",
			"#38bdf8"
		],
		sim: {
			kind: "glyphs",
			glyphs: ["🎲"],
			motion: "tumble",
			density: .6
		},
		burst: [
			"🎲",
			"✨",
			"🎉"
		],
		intro: "roll"
	},
	poison: {
		colors: [
			"#22c55e",
			"#a3e635",
			"#a855f7"
		],
		sim: {
			kind: "bubbles",
			colors: [
				"#86efac",
				"#a3e635",
				"#c084fc"
			]
		},
		burst: [
			"☠️",
			"🧪",
			"💚"
		],
		intro: "flicker"
	},
	romance: {
		colors: [
			"#ec4899",
			"#f472b6",
			"#fb7185"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"❤",
				"♥",
				"💕"
			],
			colors: [
				"#f472b6",
				"#fb7185",
				"#f9a8d4"
			],
			motion: "rise"
		},
		burst: [
			"💖",
			"💕",
			"💘"
		],
		intro: "heartbeat"
	},
	candle: {
		colors: [
			"#dc2626",
			"#f97316",
			"#f472b6"
		],
		sim: {
			kind: "embers",
			colors: [
				"#f97316",
				"#ef4444",
				"#fbbf24"
			]
		},
		burst: [
			"🔥",
			"💋",
			"✨"
		],
		intro: "flicker"
	},
	velvet: {
		colors: [
			"#be185d",
			"#7c3aed",
			"#f43f5e"
		],
		sim: {
			kind: "embers",
			colors: [
				"#f472b6",
				"#a855f7",
				"#fb7185"
			],
			density: .8
		},
		burst: [
			"😈",
			"💋",
			"🍷"
		],
		intro: "flicker"
	},
	roses: {
		colors: [
			"#e11d48",
			"#f43f5e",
			"#fda4af"
		],
		sim: {
			kind: "glyphs",
			glyphs: ["🌹", "🥀"],
			motion: "fall",
			density: .5
		},
		burst: [
			"🌹",
			"💋",
			"💖"
		],
		intro: "heartbeat"
	},
	memories: {
		colors: [
			"#f472b6",
			"#fbbf24",
			"#a78bfa"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"📸",
				"✨",
				"💞"
			],
			motion: "drift",
			density: .6
		},
		burst: [
			"📸",
			"💞",
			"✨"
		],
		intro: "pop"
	},
	future: {
		colors: [
			"#a855f7",
			"#22d3ee",
			"#f472b6"
		],
		sim: {
			kind: "stars",
			colors: [
				"#e9d5ff",
				"#a5f3fc",
				"#fbcfe8"
			]
		},
		burst: [
			"🔮",
			"✨",
			"💫"
		],
		intro: "zoom"
	},
	party: {
		colors: [
			"#f43f5e",
			"#a78bfa",
			"#22d3ee"
		],
		sim: { kind: "confetti" },
		burst: [
			"🎉",
			"🎊",
			"✨"
		],
		intro: "pop"
	},
	night: {
		colors: [
			"#6366f1",
			"#94a3b8",
			"#ef4444"
		],
		sim: {
			kind: "fog",
			moon: true
		},
		burst: [
			"🌕",
			"🐺",
			"✨"
		],
		intro: "flicker"
	},
	mafia: {
		colors: [
			"#b91c1c",
			"#d4d4d8",
			"#f59e0b"
		],
		sim: {
			kind: "fog",
			moon: false,
			colors: ["#7f1d1d", "#3f3f46"]
		},
		burst: [
			"🍝",
			"🕴️",
			"💰"
		],
		intro: "spotlight"
	},
	sneaky: {
		colors: [
			"#8b5cf6",
			"#f472b6",
			"#22d3ee"
		],
		sim: {
			kind: "fog",
			moon: false,
			colors: ["#4c1d95", "#1e1b4b"]
		},
		burst: [
			"🫣",
			"🕵️",
			"✨"
		],
		intro: "scan"
	},
	spy: {
		colors: [
			"#22c55e",
			"#4ade80",
			"#06b6d4"
		],
		sim: {
			kind: "matrix",
			colors: ["#22c55e"]
		},
		burst: [
			"🕵️",
			"🔐",
			"💚"
		],
		intro: "scan"
	},
	stage: {
		colors: [
			"#f59e0b",
			"#f43f5e",
			"#a78bfa"
		],
		sim: { kind: "spotlight" },
		burst: [
			"🎤",
			"👏",
			"⭐"
		],
		intro: "spotlight"
	},
	spice: {
		colors: [
			"#ef4444",
			"#f97316",
			"#facc15"
		],
		sim: {
			kind: "embers",
			colors: [
				"#ef4444",
				"#f97316",
				"#facc15"
			],
			density: 1.2
		},
		burst: [
			"🌶️",
			"🔥",
			"💥"
		],
		intro: "flicker"
	},
	quiz: {
		colors: [
			"#6366f1",
			"#22d3ee",
			"#facc15"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"?",
				"!",
				"★",
				"?"
			],
			colors: [
				"#818cf8",
				"#22d3ee",
				"#facc15"
			],
			motion: "drift"
		},
		burst: [
			"🧠",
			"💡",
			"⭐"
		],
		intro: "zoom"
	},
	music: {
		colors: [
			"#d946ef",
			"#22d3ee",
			"#f472b6"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"♪",
				"♫",
				"♬",
				"♩"
			],
			colors: [
				"#f0abfc",
				"#67e8f9",
				"#f9a8d4"
			],
			motion: "rise"
		},
		burst: [
			"🎵",
			"🎶",
			"🎤"
		],
		intro: "heartbeat"
	},
	studio: {
		colors: [
			"#f97316",
			"#22d3ee",
			"#a3e635"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"✏️",
				"🖍️",
				"🎨",
				"✨"
			],
			motion: "drift",
			density: .55
		},
		burst: [
			"🎨",
			"🖍️",
			"⭐"
		],
		intro: "pop"
	},
	auction: {
		colors: [
			"#eab308",
			"#f59e0b",
			"#22c55e"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"🪙",
				"💰",
				"💎"
			],
			motion: "fall",
			density: .6
		},
		burst: [
			"💰",
			"🪙",
			"💎"
		],
		intro: "drop"
	},
	lightning: {
		colors: [
			"#facc15",
			"#22d3ee",
			"#f43f5e"
		],
		sim: {
			kind: "embers",
			colors: ["#fef08a", "#67e8f9"],
			speed: 2.2
		},
		burst: [
			"⚡",
			"💥",
			"🏆"
		],
		intro: "glitch"
	},
	letters: {
		colors: [
			"#38bdf8",
			"#a78bfa",
			"#facc15"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"A",
				"B",
				"C",
				"Z",
				"Q",
				"X"
			],
			colors: [
				"#7dd3fc",
				"#c4b5fd",
				"#fde68a"
			],
			motion: "fall"
		},
		burst: [
			"🔤",
			"⭐",
			"🎉"
		],
		intro: "drop"
	},
	family: {
		colors: [
			"#22c55e",
			"#facc15",
			"#38bdf8"
		],
		sim: {
			kind: "glyphs",
			glyphs: ["🎈"],
			motion: "rise",
			density: .5
		},
		burst: [
			"🎈",
			"🌟",
			"🎉"
		],
		intro: "bounce"
	},
	animals: {
		colors: [
			"#84cc16",
			"#f59e0b",
			"#38bdf8"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"🐮",
				"🐷",
				"🐔",
				"🐶",
				"🐸",
				"🐑"
			],
			motion: "wander",
			density: .5
		},
		burst: [
			"🐮",
			"🐷",
			"🐣"
		],
		intro: "bounce"
	},
	bees: {
		colors: [
			"#facc15",
			"#f59e0b",
			"#1c1917"
		],
		sim: {
			kind: "glyphs",
			glyphs: ["🐝"],
			motion: "wander",
			density: .5
		},
		burst: [
			"🐝",
			"🍯",
			"🌼"
		],
		intro: "bounce"
	},
	math: {
		colors: [
			"#38bdf8",
			"#22c55e",
			"#f472b6"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"+",
				"−",
				"×",
				"÷",
				"=",
				"7",
				"3",
				"9"
			],
			colors: [
				"#7dd3fc",
				"#86efac",
				"#f9a8d4"
			],
			motion: "fall"
		},
		burst: [
			"➕",
			"✖️",
			"⭐"
		],
		intro: "drop"
	},
	globe: {
		colors: [
			"#0ea5e9",
			"#22c55e",
			"#f8fafc"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"✈️",
				"☁️",
				"🌍",
				"☁️"
			],
			motion: "drift",
			density: .5
		},
		burst: [
			"🌍",
			"✈️",
			"🗺️"
		],
		intro: "spin"
	},
	board: {
		colors: [
			"#eab308",
			"#f8fafc",
			"#78716c"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"♞",
				"♜",
				"♝",
				"♛",
				"♟"
			],
			colors: ["#fef3c7", "#a8a29e"],
			motion: "drift",
			density: .5
		},
		burst: [
			"♟️",
			"👑",
			"⭐"
		],
		intro: "drop"
	},
	discs: {
		colors: [
			"#ef4444",
			"#facc15",
			"#3b82f6"
		],
		sim: {
			kind: "bubbles",
			colors: ["#ef4444", "#facc15"],
			fall: true,
			size: 1.8,
			density: .5
		},
		burst: [
			"🔴",
			"🟡",
			"🎉"
		],
		intro: "drop"
	},
	xo: {
		colors: [
			"#22d3ee",
			"#f472b6",
			"#facc15"
		],
		sim: {
			kind: "glyphs",
			glyphs: ["X", "O"],
			colors: ["#67e8f9", "#f9a8d4"],
			motion: "tumble"
		},
		burst: [
			"⭕",
			"❌",
			"🎉"
		],
		intro: "pop"
	},
	bingo: {
		colors: [
			"#f43f5e",
			"#facc15",
			"#22c55e"
		],
		sim: {
			kind: "bubbles",
			colors: [
				"#f43f5e",
				"#facc15",
				"#22c55e",
				"#3b82f6"
			],
			size: 1.6,
			density: .6
		},
		burst: [
			"🎱",
			"🎉",
			"⭐"
		],
		intro: "roll"
	},
	survey: {
		colors: [
			"#2563eb",
			"#facc15",
			"#ef4444"
		],
		sim: {
			kind: "spotlight",
			colors: ["#fde68a", "#93c5fd"]
		},
		burst: [
			"📋",
			"⭐",
			"🎉"
		],
		intro: "spotlight"
	},
	snakes: {
		colors: [
			"#22c55e",
			"#f59e0b",
			"#a855f7"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"🐍",
				"🪜",
				"🎲"
			],
			motion: "wander",
			density: .45
		},
		burst: [
			"🐍",
			"🪜",
			"🎉"
		],
		intro: "roll"
	},
	holiday: {
		colors: [
			"#dc2626",
			"#16a34a",
			"#fbbf24"
		],
		sim: { kind: "snow" },
		burst: [
			"🎄",
			"🎁",
			"⭐"
		],
		intro: "bounce"
	},
	cozy: {
		colors: [
			"#818cf8",
			"#fbbf24",
			"#38bdf8"
		],
		sim: {
			kind: "stars",
			colors: ["#fef3c7", "#c7d2fe"],
			density: .7
		},
		burst: [
			"🌙",
			"⭐",
			"✨"
		],
		intro: "breathe"
	},
	sparkle: {
		colors: [
			"#22c55e",
			"#38bdf8",
			"#f472b6"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"✨",
				"🧽",
				"🫧"
			],
			motion: "rise",
			density: .5
		},
		burst: [
			"✨",
			"🏅",
			"🧹"
		],
		intro: "bounce"
	},
	cosmos: {
		colors: [
			"#06b6d4",
			"#a78bfa",
			"#f472b6"
		],
		sim: { kind: "stars" },
		burst: [
			"✨",
			"⭐",
			"🌟"
		],
		intro: "zoom"
	},
	dragon: {
		colors: [
			"#f59e0b",
			"#ef4444",
			"#a78bfa"
		],
		sim: {
			kind: "embers",
			colors: [
				"#fbbf24",
				"#f97316",
				"#fde68a"
			],
			density: .9
		},
		burst: [
			"🐉",
			"⚔️",
			"✨"
		],
		intro: "flicker"
	},
	mystery: {
		colors: [
			"#a3a3a3",
			"#facc15",
			"#6366f1"
		],
		sim: {
			kind: "fog",
			moon: false,
			colors: ["#334155", "#1e293b"]
		},
		burst: [
			"🔎",
			"🗝️",
			"✨"
		],
		intro: "scan"
	},
	island: {
		colors: [
			"#06b6d4",
			"#22c55e",
			"#facc15"
		],
		sim: {
			kind: "bubbles",
			colors: [
				"#a5f3fc",
				"#67e8f9",
				"#ecfeff"
			],
			density: .8
		},
		burst: [
			"🏝️",
			"🥥",
			"🌊"
		],
		intro: "zoom"
	},
	dream: {
		colors: [
			"#f472b6",
			"#a78bfa",
			"#38bdf8"
		],
		sim: {
			kind: "stars",
			colors: [
				"#fbcfe8",
				"#ddd6fe",
				"#bae6fd",
				"#fde68a"
			],
			density: 1.2
		},
		burst: [
			"🌈",
			"💫",
			"✨"
		],
		intro: "breathe"
	},
	zen: {
		colors: [
			"#14b8a6",
			"#818cf8",
			"#a7f3d0"
		],
		sim: { kind: "rings" },
		burst: [
			"🫧",
			"🌿",
			"✨"
		],
		intro: "breathe"
	},
	ocean: {
		colors: [
			"#0ea5e9",
			"#22d3ee",
			"#818cf8"
		],
		sim: {
			kind: "bubbles",
			colors: [
				"#bae6fd",
				"#a5f3fc",
				"#c7d2fe"
			],
			density: .8
		},
		burst: [
			"🌊",
			"🐚",
			"✨"
		],
		intro: "breathe"
	},
	words: {
		colors: [
			"#22c55e",
			"#facc15",
			"#94a3b8"
		],
		sim: {
			kind: "glyphs",
			glyphs: [
				"W",
				"O",
				"R",
				"D",
				"S"
			],
			colors: [
				"#86efac",
				"#fde68a",
				"#cbd5e1"
			],
			motion: "fall",
			density: .7
		},
		burst: [
			"🟩",
			"🟨",
			"⭐"
		],
		intro: "drop"
	},
	synth: {
		colors: [
			"#d946ef",
			"#22d3ee",
			"#f97316"
		],
		sim: { kind: "grid" },
		burst: [
			"👾",
			"⭐",
			"💥"
		],
		intro: "glitch"
	},
	space: {
		colors: [
			"#22d3ee",
			"#a78bfa",
			"#f97316"
		],
		sim: {
			kind: "stars",
			warp: true
		},
		burst: [
			"☄️",
			"🚀",
			"💥"
		],
		intro: "zoom"
	},
	code: {
		colors: [
			"#22c55e",
			"#22d3ee",
			"#facc15"
		],
		sim: {
			kind: "matrix",
			colors: ["#22d3ee"]
		},
		burst: [
			"⌨️",
			"⚡",
			"🏁"
		],
		intro: "glitch"
	},
	icebreak: {
		colors: [
			"#3b82f6",
			"#22d3ee",
			"#a78bfa"
		],
		sim: {
			kind: "bubbles",
			colors: [
				"#bfdbfe",
				"#a5f3fc",
				"#ddd6fe"
			],
			density: .7
		},
		burst: [
			"👋",
			"💬",
			"✨"
		],
		intro: "pop"
	},
	trophy: {
		colors: [
			"#facc15",
			"#f59e0b",
			"#a78bfa"
		],
		sim: {
			kind: "confetti",
			colors: [
				"#facc15",
				"#fde68a",
				"#a78bfa"
			]
		},
		burst: [
			"🏆",
			"🥇",
			"✨"
		],
		intro: "drop"
	},
	tools: {
		colors: [
			"#94a3b8",
			"#a78bfa",
			"#22d3ee"
		],
		sim: {
			kind: "stars",
			density: .5
		},
		burst: [
			"🛠️",
			"✨",
			"⭐"
		],
		intro: "pop"
	}
};
/** Specific games. */
var BY_GAME = {
	"never-ever": "tavern",
	"royal-deck": "cards",
	"most-likely": "tavern",
	"spin-bottle": "champagne",
	"hot-seat": "spice",
	roulette: "wheel",
	"higher-lower": "cards",
	pyramid: "cards",
	"bus-ride": "cards",
	"two-truths-sip": "tavern",
	"thumb-master": "lightning",
	"power-hour": "tavern",
	"drunk-trivia": "tavern",
	paranoia: "sneaky",
	"dice-destiny": "dice",
	"bar-crawl": "tavern",
	"sip-or-spill": "champagne",
	"never-after-dark": "velvet",
	"pick-your-poison": "poison",
	"crowd-control": "tavern",
	"last-call": "wheel",
	"wyr-drink": "tavern",
	"date-night-planner": "cozy",
	"how-well": "romance",
	"thirty-six": "romance",
	"love-language": "romance",
	"wyr-couples": "romance",
	"date-roulette": "wheel",
	"date-match": "romance",
	"memory-lane": "memories",
	"future-us": "future",
	"couple-trivia": "romance",
	"compliment-battle": "roses",
	"tod-couples": "velvet",
	"long-distance": "globe",
	checkin: "zen",
	"coop-escape": "mystery",
	"draw-together": "studio",
	"love-coupons": "romance",
	"spark-deck": "candle",
	"desire-match": "candle",
	"slow-burn": "candle",
	"dice-romance": "dice",
	"fantasy-builder": "velvet",
	"strip-trivia": "candle",
	"seven-nights": "roses",
	"sensual-tod": "velvet",
	"wheel-pleasure": "candle",
	"mood-setter": "music",
	"bluff-words": "quiz",
	"caption-this": "studio",
	punchline: "stage",
	"doodle-telephone": "studio",
	"secret-agent": "spy",
	werewolf: "night",
	"mafia-dinner": "mafia",
	imposter: "sneaky",
	"imposter-after-dark": "velvet",
	receipts: "party",
	"hot-seat-dark": "velvet",
	"dare-devil": "spice",
	undercover: "spy",
	"clue-grid": "spy",
	"forbidden-words": "stage",
	charades: "stage",
	"draw-it-out": "studio",
	"quick-draw": "studio",
	"hot-takes": "spice",
	spectrum: "future",
	"fact-or-fib": "quiz",
	"quiz-night": "quiz",
	"music-trivia": "music",
	"emoji-decode": "quiz",
	"auction-house": "auction",
	"debate-club": "stage",
	"last-one-standing": "lightning",
	"category-clash": "letters",
	"two-truths": "party",
	"wyr-party": "party",
	"survey-says": "survey",
	"picture-bingo": "bingo",
	"scavenger-hunt": "mystery",
	"story-chain": "cozy",
	"animal-sounds": "animals",
	"math-race": "math",
	"spelling-bee": "bees",
	geography: "globe",
	"memory-match": "cards",
	"tic-tac-toe": "xo",
	"four-in-a-row": "discs",
	checkers: "board",
	"dots-boxes": "xo",
	ocho: "cards",
	"dungeons-dragons-pg13": "dragon",
	"dungeons-dragons-after-dark": "velvet",
	ludo: "dice",
	"snakes-ladders": "snakes",
	chess: "board",
	"echo-pattern": "synth",
	"family-trivia": "quiz",
	"i-spy": "mystery",
	bedtime: "cozy",
	"chore-quest": "sparkle",
	"holiday-cards": "holiday",
	"life-quest": "dragon",
	"choose-path": "cosmos",
	"ai-dungeon": "dragon",
	"daily-word": "words",
	"escape-solo": "mystery",
	detective: "mystery",
	journal: "zen",
	survival: "island",
	"dream-builder": "dream",
	mindful: "zen",
	"travel-roulette": "globe",
	snake: "synth",
	"block-drop": "synth",
	"pong-party": "synth",
	asteroids: "space",
	"merge-mania": "synth",
	minesweeper: "synth",
	sudoku: "math",
	solitaire: "cards",
	"typing-racer": "code",
	"reaction-duel": "lightning",
	"get-to-know": "icebreak",
	"this-or-that": "icebreak",
	"human-bingo": "bingo",
	superlatives: "trophy",
	"deep-talk": "ocean",
	"position-roulette": "candle",
	"filthy-mouth": "velvet",
	"tease-deny": "candle",
	"power-play": "velvet",
	"kink-menu": "velvet",
	"never-filthy": "spice",
	"most-likely-filthy": "velvet",
	"wyr-filthy": "spice",
	"deck-builder": "cards",
	"quiz-builder": "quiz",
	"story-builder": "dream",
	"house-rules": "tools",
	"ai-generator": "code"
};
/** Fallbacks for games not listed (e.g. ones added later). */
var BY_ENGINE = {
	quiz: "quiz",
	deck: "party",
	cards: "cards",
	dice: "dice",
	draw: "studio",
	werewolf: "night",
	spy: "spy",
	describe: "stage",
	reaction: "lightning",
	chess: "board",
	checkers: "board"
};
var BY_CATEGORY = {
	party: "party",
	drinking: "tavern",
	couples: "romance",
	intimate: "candle",
	family: "family",
	adventure: "cosmos",
	arcade: "synth",
	social: "icebreak",
	creator: "tools"
};
/** Small per-game touches on top of a shared theme. */
var TWEAKS = {
	"position-roulette": { burst: [
		"🎰",
		"🔥",
		"💋"
	] },
	"filthy-mouth": {
		burst: [
			"👄",
			"💋",
			"🔥"
		],
		intro: "heartbeat"
	},
	"tease-deny": {
		burst: [
			"⏳",
			"🔥",
			"💦"
		],
		intro: "breathe"
	},
	"power-play": {
		colors: [
			"#be123c",
			"#1f2937",
			"#a855f7"
		],
		burst: [
			"⛓️",
			"🖤",
			"😈"
		],
		intro: "spotlight"
	},
	"kink-menu": {
		burst: [
			"🍽️",
			"😈",
			"🔥"
		],
		intro: "deal"
	},
	"never-filthy": { burst: [
		"💦",
		"🙊",
		"🔥"
	] },
	"most-likely-filthy": {
		burst: [
			"👀",
			"😏",
			"🔥"
		],
		intro: "spotlight"
	},
	"wyr-filthy": { burst: [
		"😏",
		"💋",
		"🔥"
	] },
	chess: { burst: [
		"♟️",
		"♛",
		"👑"
	] },
	checkers: {
		sim: {
			kind: "bubbles",
			colors: [
				"#dc2626",
				"#1c1917",
				"#f5f5f4"
			],
			size: 1.7,
			density: .45,
			fall: true
		},
		burst: [
			"⚫",
			"🔴",
			"👑"
		]
	},
	"dots-boxes": { sim: {
		kind: "glyphs",
		glyphs: [
			"▢",
			"•",
			"▣"
		],
		colors: ["#67e8f9", "#f9a8d4"],
		motion: "drift"
	} },
	ludo: {
		colors: [
			"#ef4444",
			"#22c55e",
			"#facc15"
		],
		burst: [
			"🎯",
			"🎲",
			"🏁"
		]
	},
	"bar-crawl": {
		burst: [
			"🗺️",
			"🍻",
			"🏁"
		],
		intro: "roll"
	},
	"dice-romance": {
		colors: [
			"#ec4899",
			"#f43f5e",
			"#fda4af"
		],
		burst: [
			"🎲",
			"💋",
			"💖"
		]
	},
	"power-hour": { intro: "glitch" },
	"royal-deck": { burst: [
		"👑",
		"🃏",
		"🍻"
	] },
	"emoji-decode": { sim: {
		kind: "glyphs",
		glyphs: [
			"🤔",
			"🎬",
			"🍿",
			"😂"
		],
		motion: "drift",
		density: .5
	} },
	"fact-or-fib": { burst: [
		"🧐",
		"✅",
		"❌"
	] },
	"bluff-words": { sim: {
		kind: "glyphs",
		glyphs: [
			"📖",
			"Aa",
			"?"
		],
		colors: ["#c4b5fd", "#fde68a"],
		motion: "drift",
		density: .6
	} },
	"two-truths": { burst: [
		"🤥",
		"😮",
		"🎉"
	] },
	receipts: {
		sim: {
			kind: "glyphs",
			glyphs: [
				"🧾",
				"👀",
				"😬"
			],
			motion: "fall",
			density: .5
		},
		burst: [
			"🧾",
			"👀",
			"😂"
		]
	},
	charades: { burst: [
		"🙆",
		"👏",
		"🎭"
	] },
	"forbidden-words": { burst: [
		"🚫",
		"🗣️",
		"⭐"
	] },
	"debate-club": { burst: [
		"🎙️",
		"👏",
		"🏆"
	] },
	punchline: { burst: [
		"🎤",
		"😂",
		"👏"
	] },
	"coop-escape": { burst: [
		"🗝️",
		"🚪",
		"✨"
	] },
	"escape-solo": { burst: [
		"🚪",
		"🗝️",
		"🎉"
	] },
	"scavenger-hunt": { burst: [
		"🔍",
		"🏅",
		"🎉"
	] },
	"i-spy": { burst: [
		"📷",
		"👀",
		"🎉"
	] },
	detective: { burst: [
		"🔎",
		"🕵️",
		"✅"
	] },
	asteroids: { burst: [
		"☄️",
		"🚀",
		"⭐"
	] },
	snake: { burst: [
		"🐍",
		"🍎",
		"⭐"
	] },
	"block-drop": { burst: [
		"🧱",
		"💥",
		"⭐"
	] },
	minesweeper: { burst: [
		"💣",
		"🚩",
		"⭐"
	] },
	"merge-mania": { burst: [
		"🔢",
		"✨",
		"💥"
	] },
	"pong-party": { burst: [
		"🏓",
		"💥",
		"⭐"
	] },
	"long-distance": {
		colors: [
			"#ec4899",
			"#38bdf8",
			"#f8fafc"
		],
		burst: [
			"🌍",
			"💌",
			"💞"
		]
	},
	"date-roulette": {
		colors: [
			"#ec4899",
			"#f59e0b",
			"#a78bfa"
		],
		burst: [
			"🎰",
			"💕",
			"🌙"
		]
	},
	"travel-roulette": { burst: [
		"✈️",
		"🧳",
		"🌴"
	] },
	"date-night-planner": { burst: [
		"🌙",
		"🍷",
		"💕"
	] },
	"story-chain": { burst: [
		"📜",
		"✒️",
		"✨"
	] },
	bedtime: { burst: [
		"🌙",
		"🧸",
		"⭐"
	] },
	"human-bingo": { burst: [
		"🙋",
		"🎉",
		"⭐"
	] },
	"picture-bingo": { burst: [
		"🎱",
		"🖼️",
		"🎉"
	] },
	"secret-agent": { burst: [
		"🕵️",
		"🗺️",
		"🔐"
	] },
	undercover: {
		sim: {
			kind: "matrix",
			colors: ["#a78bfa"]
		},
		colors: [
			"#a78bfa",
			"#22d3ee",
			"#f472b6"
		],
		burst: [
			"🎭",
			"🕵️",
			"✨"
		]
	},
	"clue-grid": {
		sim: {
			kind: "glyphs",
			glyphs: [
				"▣",
				"▢",
				"■"
			],
			colors: [
				"#ef4444",
				"#3b82f6",
				"#cbd5e1"
			],
			motion: "drift"
		},
		colors: [
			"#ef4444",
			"#3b82f6",
			"#e2e8f0"
		],
		burst: [
			"🟥",
			"🟦",
			"🏆"
		]
	},
	werewolf: { burst: [
		"🐺",
		"🌕",
		"🏡"
	] },
	imposter: { burst: [
		"🫣",
		"🔍",
		"🎉"
	] },
	paranoia: { burst: [
		"🤫",
		"👀",
		"😱"
	] },
	"thumb-master": { burst: [
		"👍",
		"⚡",
		"🍻"
	] },
	"reaction-duel": { burst: [
		"🤠",
		"💥",
		"🏆"
	] },
	"last-one-standing": { burst: [
		"⚡",
		"🏆",
		"💥"
	] },
	"typing-racer": { burst: [
		"⌨️",
		"🏁",
		"⚡"
	] },
	sudoku: { burst: [
		"9️⃣",
		"✅",
		"⭐"
	] },
	solitaire: { burst: [
		"🂡",
		"♥️",
		"♠️"
	] },
	"daily-word": { burst: [
		"🟩",
		"🟨",
		"🎉"
	] },
	survival: { burst: [
		"🏝️",
		"🔥",
		"🥥"
	] },
	"life-quest": { burst: [
		"🗡️",
		"🛡️",
		"✨"
	] },
	"ai-dungeon": { burst: [
		"🐉",
		"🎲",
		"✨"
	] },
	"choose-path": { burst: [
		"📚",
		"🧭",
		"✨"
	] },
	"family-trivia": {
		colors: [
			"#22c55e",
			"#facc15",
			"#38bdf8"
		],
		burst: [
			"👪",
			"🧠",
			"⭐"
		]
	},
	"couple-trivia": { burst: [
		"🎯",
		"💕",
		"🧠"
	] }
};
var merge = (a, b) => b ? {
	...a,
	...b,
	sim: {
		...b.sim ? {} : a.sim,
		...b.sim || {}
	}
} : a;
/** The theme for a catalog entry: { key, colors:[a,b,c], sim, burst:[emoji], intro }. */
function themeFor(game) {
	if (!game) return {
		key: "default",
		...P.party
	};
	const key = BY_GAME[game.id] || BY_ENGINE[game.engine] || BY_CATEGORY[game.category] || "party";
	return {
		key,
		...merge(P[key], TWEAKS[game.id])
	};
}
Object.keys(BY_GAME);
// src/lib/client/effects.svelte.js
var KEY = "gjl_fx";
var browser = typeof window !== "undefined";
function initial() {
	if (!browser) return true;
	try {
		const v = localStorage.getItem(KEY);
		if (v) return v !== "off";
	} catch {}
	return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}
var effects = { on: initial() };
function mark() {
	if (browser) document.documentElement.dataset.fx = effects.on ? "on" : "off";
}
mark();
// src/lib/components/fx/ThemeLayer.svelte
function ThemeLayer($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** game: catalog entry. tv: big-screen tuning. quiet: dimmer (while a solo game is being played). */
		let { game, tv = false, quiet = false } = $$props;
		const theme = derived(() => themeFor(game));
		$$renderer.push(`<div${attr_class("wash svelte-gdjfcd", void 0, { "on": effects.on })}${attr_style(`--a:${stringify(theme().colors[0])};--b:${stringify(theme().colors[1])};--c:${stringify(theme().colors[2])}`)} aria-hidden="true"></div> <canvas${attr_class("scene svelte-gdjfcd", void 0, {
			"quiet": quiet,
			"tv": tv,
			"show": false
		})} aria-hidden="true"></canvas>`);
	});
}
// src/lib/components/fx/GameIntro.svelte
function GameIntro($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { game, active = false, tv = false } = $$props;
		derived(() => themeFor(game));
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { ThemeLayer as n, effects as r, GameIntro as t };

//# sourceMappingURL=GameIntro.js.map