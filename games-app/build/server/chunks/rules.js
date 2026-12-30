// src/lib/games/content/rules.js
var ROYAL_RULES = {
	A: {
		title: "Waterfall",
		rule: "Everyone drinks, starting with you. Nobody can stop until the person before them stops."
	},
	2: {
		title: "You",
		rule: "Pick someone to take a sip."
	},
	3: {
		title: "Me",
		rule: "You take a sip."
	},
	4: {
		title: "Floor",
		rule: "Everyone touches the floor — last one drinks."
	},
	5: {
		title: "Guys",
		rule: "All guys drink."
	},
	6: {
		title: "Chicks",
		rule: "All girls drink."
	},
	7: {
		title: "Heaven",
		rule: "Point to the sky — last one drinks."
	},
	8: {
		title: "Mate",
		rule: "Pick a mate. Whenever you drink, they drink (until the next 8)."
	},
	9: {
		title: "Rhyme",
		rule: "Say a word; go around rhyming. First to fail drinks."
	},
	10: {
		title: "Categories",
		rule: "Pick a category; go around naming things. First to fail drinks."
	},
	J: {
		title: "Make a Rule",
		rule: "Create a rule everyone must follow. It stays on screen. Break it, drink."
	},
	Q: {
		title: "Questions",
		rule: "Ask someone a question. They must answer with a question to someone else. First to fail drinks."
	},
	K: {
		title: "Royal Cup",
		rule: "Pour some of your drink into the Royal Cup. Whoever draws the 4th King drinks it (or does the big forfeit)!"
	}
};
var DICE_SETS = {
	destiny: {
		name: "Dice of Destiny",
		rules: {
			"snake-eyes": {
				title: "🐍 Snake eyes (1+1)",
				rule: "Everyone else drinks twice. You are the Snake: whoever looks you in the eye drinks until your next turn."
			},
			doubles: {
				title: "🎯 Doubles",
				rule: "Hand out sips equal to the number on one die."
			},
			"seven": {
				title: "7️⃣ Total of 7",
				rule: "Social! Everyone drinks."
			},
			"eleven": {
				title: "🎆 Total of 11",
				rule: "Make a rule for the rest of the game."
			},
			"boxcars": {
				title: "🚚 Boxcars (6+6)",
				rule: "Waterfall! Everyone drinks until you stop."
			},
			"has-one": {
				title: "1️⃣ Rolled a 1",
				rule: "Take a sip."
			},
			"has-three": {
				title: "3️⃣ Rolled a 3",
				rule: "The player on your left drinks."
			},
			"has-five": {
				title: "5️⃣ Rolled a 5",
				rule: "The player on your right drinks."
			},
			"low": {
				title: "⬇️ Total under 6",
				rule: "Truth: answer any question from the group or drink."
			},
			"high": {
				title: "⬆️ Total over 9",
				rule: "Choose someone to do a dare."
			},
			"other": {
				title: "🍀 Nothing special",
				rule: "Lucky! Pass the dice."
			}
		}
	},
	romance: {
		name: "Dice of Romance",
		actions: {
			mild: [
				"Kiss",
				"Caress",
				"Hug",
				"Whisper to",
				"Massage",
				"Hold hands"
			],
			medium: [
				"Kiss",
				"Nibble",
				"Massage",
				"Lick",
				"Caress",
				"Blow on"
			],
			hot: [
				"Kiss",
				"Lick",
				"Nibble",
				"Massage",
				"Tease",
				"Your choice on"
			],
			xxx: [
				"Suck",
				"Lick slowly",
				"Use a toy on",
				"Grind against",
				"Spank",
				"Edge with your mouth on"
			]
		},
		places: {
			mild: [
				"Cheek",
				"Hand",
				"Forehead",
				"Shoulder",
				"Neck",
				"Your choice"
			],
			medium: [
				"Neck",
				"Ear",
				"Lips",
				"Back",
				"Shoulder",
				"Your choice"
			],
			hot: [
				"Neck",
				"Chest",
				"Inner thigh",
				"Lower back",
				"Ear",
				"Partner's choice"
			],
			xxx: [
				"Nipples",
				"Ass",
				"Between the legs",
				"Inner thighs",
				"Wherever makes them beg",
				"Partner's choice"
			]
		},
		times: [
			15,
			20,
			30,
			45,
			60,
			90
		]
	}
};
export { ROYAL_RULES as n, DICE_SETS as t };

//# sourceMappingURL=rules.js.map