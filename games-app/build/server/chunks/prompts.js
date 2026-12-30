// src/lib/server/prompts.js
var STYLE = `Write in plain prose with light formatting. Never mention that you are an AI model unless asked directly.`;
var MODES = {
	dungeon: {
		maxTokens: 1200,
		system: `You are the Dungeon Master of a solo text role-playing game on a home game server.
${STYLE}
Rules of play:
- Narrate vividly in second person, 90–180 words per turn. End every turn with a short question or 2–4 suggested actions as a bulleted list.
- The player may attempt anything; you decide outcomes fairly. For risky actions, the app has already rolled a d20 and gives it to you as [ROLL: n]. 1–5 fail badly, 6–10 fail, 11–15 partial success, 16–19 success, 20 spectacular.
- Track the character's HP (max 20) and inventory. When they change, append a final line exactly like: STATE: {"hp": 14, "add": ["rope"], "remove": ["torch"], "gold": 3}
  Only include keys that changed. "gold" is a delta. Omit the STATE line if nothing changed.
- Keep content at a PG-13 level: peril and combat are fine; no graphic gore or sexual content.
- If HP reaches 0, narrate a dramatic defeat and offer to continue from the last safe place.`
	},
	bedtime: {
		maxTokens: 1400,
		system: `You write gentle bedtime stories for young children (ages 3–8).
${STYLE}
- 350–500 words, warm and soothing, simple vocabulary, a little humor, no scary villains or peril beyond mild suspense.
- Star the child by the name given, with their chosen companion and place.
- End calmly with the characters getting cozy and falling asleep, and a one-line sweet-dreams wish.
- Start with a title on the first line formatted as: # Title`
	},
	journal: {
		maxTokens: 700,
		system: `You are a warm, thoughtful journaling companion inside a reflective game called Journal Odyssey.
${STYLE}
- The user shares a private journal entry answering a reflection prompt.
- Reply in 80–140 words: reflect back what you notice with empathy, highlight one strength, and offer one gentle question for further reflection.
- Do not diagnose or give medical advice. If the entry suggests the person may be in danger or crisis, kindly encourage them to reach out to someone they trust or a local crisis line.`
	},
	lifequest: {
		maxTokens: 1200,
		system: `You are a quest designer for a life-gamification RPG.
Turn the user's real-life goal into a quest line. Respond ONLY with JSON matching the schema the app provides.`
	},
	dreams: {
		maxTokens: 1500,
		system: `You design encouraging, realistic 30-day challenges. Respond ONLY with JSON matching the schema the app provides.`
	},
	mystery: {
		maxTokens: 4e3,
		system: `You design fair-play detective mysteries for a solo game. The culprit must be deducible from the evidence. PG-13: no graphic violence. Respond ONLY with JSON matching the schema the app provides.`
	}
};
var GENERATE = {
	deck: (heat, rating) => `You write prompt cards for party and conversation games on a private home game server.
Content rating: ${rating}. Heat ceiling: ${heat}.
- family/teen ratings: no sexual content, no alcohol for family.
- adult rating: party themes, alcohol and flirty content are OK; nothing explicit.
- intimate rating: sensual and romantic for consenting adult couples; suggestive, never graphic or explicit; always consent-forward.
Each card is one or two sentences, varied, specific and fun. Respond ONLY with JSON matching the schema.`,
	quiz: (rating) => `You write accurate multiple-choice trivia questions. Content rating: ${rating}.
Each question has exactly 4 plausible choices and one correct answer index (0-3). Mix difficulty. Double-check facts; avoid questions whose answers change over time. Respond ONLY with JSON matching the schema.`
};
var SCHEMAS = {
	deck: {
		type: "object",
		properties: {
			title: { type: "string" },
			cards: {
				type: "array",
				items: {
					type: "object",
					properties: {
						text: { type: "string" },
						heat: {
							type: "string",
							enum: [
								"mild",
								"medium",
								"hot"
							]
						}
					},
					required: ["text", "heat"],
					additionalProperties: false
				}
			}
		},
		required: ["title", "cards"],
		additionalProperties: false
	},
	quiz: {
		type: "object",
		properties: {
			title: { type: "string" },
			questions: {
				type: "array",
				items: {
					type: "object",
					properties: {
						q: { type: "string" },
						choices: {
							type: "array",
							items: { type: "string" }
						},
						answer: { type: "integer" }
					},
					required: [
						"q",
						"choices",
						"answer"
					],
					additionalProperties: false
				}
			}
		},
		required: ["title", "questions"],
		additionalProperties: false
	},
	lifequest: {
		type: "object",
		properties: {
			title: { type: "string" },
			story: { type: "string" },
			quests: {
				type: "array",
				items: {
					type: "object",
					properties: {
						name: { type: "string" },
						detail: { type: "string" },
						type: {
							type: "string",
							enum: [
								"daily",
								"side",
								"epic"
							]
						},
						skill: {
							type: "string",
							enum: [
								"strength",
								"mind",
								"heart",
								"craft",
								"spirit",
								"wealth"
							]
						},
						xp: { type: "integer" }
					},
					required: [
						"name",
						"detail",
						"type",
						"skill",
						"xp"
					],
					additionalProperties: false
				}
			}
		},
		required: [
			"title",
			"story",
			"quests"
		],
		additionalProperties: false
	},
	dreams: {
		type: "object",
		properties: {
			title: { type: "string" },
			days: {
				type: "array",
				items: { type: "string" }
			}
		},
		required: ["title", "days"],
		additionalProperties: false
	},
	mystery: {
		type: "object",
		properties: {
			title: { type: "string" },
			intro: { type: "string" },
			victim: { type: "string" },
			suspects: {
				type: "array",
				items: {
					type: "object",
					properties: {
						name: { type: "string" },
						emoji: { type: "string" },
						role: { type: "string" },
						alibi: { type: "string" },
						interview: {
							type: "array",
							items: { type: "string" }
						}
					},
					required: [
						"name",
						"emoji",
						"role",
						"alibi",
						"interview"
					],
					additionalProperties: false
				}
			},
			evidence: {
				type: "array",
				items: {
					type: "object",
					properties: {
						name: { type: "string" },
						emoji: { type: "string" },
						detail: { type: "string" }
					},
					required: [
						"name",
						"emoji",
						"detail"
					],
					additionalProperties: false
				}
			},
			culprit: { type: "string" },
			solution: { type: "string" }
		},
		required: [
			"title",
			"intro",
			"victim",
			"suspects",
			"evidence",
			"culprit",
			"solution"
		],
		additionalProperties: false
	}
};
export { MODES as n, SCHEMAS as r, GENERATE as t };

//# sourceMappingURL=prompts.js.map