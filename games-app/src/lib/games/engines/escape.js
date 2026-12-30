// Co-op Escape: two players, five rooms. Each sees only half of every puzzle — talk it through!
import { assert, norm, clampText } from './_util.js';
import { setPhase, isCurrentTimeout } from './_phase.js';

const TOTAL_SECS = 25 * 60;
const HINT_PENALTY = 60;

export const ROOMS = [
	{
		title: '🖼️ The Gallery',
		intro: 'A heavy door with a 2-digit keypad. A brass plate reads: "Count every leg that hangs on the wall."',
		a: { label: 'Your note', body: 'The keypad code is the TOTAL number of legs of every creature in the big painting. (People count too!)' },
		b: { label: 'The painting', body: 'A farmyard scene: 2 cats lounging on a fence, a parrot on a farmer\'s shoulder, the farmer himself, 3 spiders in a web, and a fish in a bucket.' },
		answer: ['36'],
		hints: ['Cats have 4 legs, parrots 2, people 2, spiders 8, fish 0.', '2×4 + 2 + 2 + 3×8 + 0 = ?']
	},
	{
		title: '🎨 The Color Lock',
		intro: 'A chest with a 4-digit lock. Four colored gems are set into its lid.',
		a: { label: 'A torn page', body: 'Gem values:  🔴 = 3   🔵 = 7   🟢 = 1   🟡 = 9   🟣 = 5' },
		b: { label: 'The chest lid', body: 'Gems from left to right:  🟢  🔴  🟡  🔵' },
		answer: ['1397'],
		hints: ['Read the gems left to right and swap each for its number.', 'Green, red, yellow, blue…']
	},
	{
		title: '🕰️ The Clock Tower',
		intro: 'A safe with a 4-digit lock. Next to it, a giant broken clock.',
		a: { label: 'Engraving on the safe', body: 'Enter the time the clock stopped, in 24-hour format (HHMM). It stopped in the evening.' },
		b: { label: 'The clock face', body: 'The short hand points at the 7. The long hand points at the 3. Through the window, the sun is setting.' },
		answer: ['1915'],
		hints: ['The long hand on 3 means 15 minutes.', '7 in the evening is 19 in 24-hour time.']
	},
	{
		title: '📚 The Library',
		intro: 'A secret bookcase door with a 3-digit dial.',
		a: { label: 'Book spines', body: 'Red book: 5   ·   Blue book: 2   ·   Green book: 8   ·   Black book: 4   ·   Orange book: 6' },
		b: { label: 'A riddle on the dial', body: 'Read only red, green and blue — in the order they appear in a rainbow.' },
		answer: ['582'],
		hints: ['Rainbow order: Red, Orange, Yellow, Green, Blue, Indigo, Violet.', 'Red, then green, then blue.']
	},
	{
		title: '🚪 The Final Door',
		intro: 'The exit! It wants a 7-letter password.',
		a: { label: 'A letter grid', body: '      1   2   3   4\nA    F   K   O   M\nB    R   E   X   D\nC    P   L   T   S' },
		b: { label: 'Coordinates scratched on the door', body: 'A1 · B1 · B2 · B2 · B4 · A3 · A4' },
		answer: ['freedom'],
		hints: ['Each coordinate is a row letter + a column number.', 'A1 is the top-left letter: F.']
	}
];

export default {
	setup(ctx) {
		const seats = ctx.shuffle(ctx.players.map((p) => p.id));
		const state = { seats, room: 0, hints: {}, penalty: 0, attempts: [], startedAt: ctx.now(), won: false };
		setPhase(state, ctx, 'play', TOTAL_SECS);
		return state;
	},
	action(state, a, ctx) {
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'play') {
				state.phase = 'lost';
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.room * 100 })));
			}
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'answer': {
				assert(state.phase === 'play', 'The game is over');
				const guess = clampText(a.text, 30);
				assert(guess, 'Enter a code');
				const room = ROOMS[state.room];
				const ok = room.answer.some((x) => norm(x) === norm(guess));
				state.attempts.unshift({ room: state.room, guess, ok, by: a.playerId });
				state.attempts = state.attempts.slice(0, 8);
				if (!ok) return;
				state.room++;
				if (state.room >= ROOMS.length) {
					state.phase = 'won';
					state.won = true;
					const left = Math.max(0, Math.round((state.deadline - ctx.now()) / 1000) - state.penalty);
					state.timeLeft = left;
					ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: 500 + left })));
				}
				break;
			}
			case 'hint': {
				assert(state.phase === 'play', 'Over');
				const used = state.hints[state.room] || 0;
				assert(used < ROOMS[state.room].hints.length, 'No more hints for this room');
				state.hints[state.room] = used + 1;
				state.penalty += HINT_PENALTY;
				state.deadline -= HINT_PENALTY * 1000;
				break;
			}
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.phase = 'lost';
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.room * 100 })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		const i = Math.min(state.room, ROOMS.length - 1);
		const r = ROOMS[i];
		const seat = state.seats.indexOf(me);
		return {
			phase: state.phase,
			room: state.room,
			total: ROOMS.length,
			title: r.title,
			intro: r.intro,
			clue: seat === 0 ? r.a : seat === 1 ? r.b : null,
			both: seat < 0 ? [r.a, r.b] : null, // spectators / TV see both
			hints: r.hints.slice(0, state.hints[i] || 0),
			hintsLeft: r.hints.length - (state.hints[i] || 0),
			deadline: state.deadline,
			secs: TOTAL_SECS,
			attempts: state.attempts.filter((x) => x.room === state.room),
			timeLeft: state.timeLeft,
			partner: state.seats.find((s) => s !== me)
		};
	}
};
