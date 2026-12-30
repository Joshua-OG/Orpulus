// Quick Draw / Draw Together: one player draws a secret word live, everyone else races to guess.
import { DRAW_WORDS } from '../content/party.js';
import { assert, clampText, fuzzyMatch, zeroScores, nextTurn } from './_util.js';
import { setPhase, isCurrentTimeout, isPlayer } from './_phase.js';
import { cleanStroke, MAX_STROKES } from './_strokes.js';

const PICK_SECS = 15;
const REVEAL_SECS = 6;

const difficultyWords = {
	easy: 'kite|banana|sunflower|teapot|bicycle|snowman|ladder|volcano|sailboat|turtle|pencil|umbrella|pizza|cactus|guitar|crown|snail|rocket|suitcase|rainbow|butterfly|toothbrush|socks|drum'.split('|'),
	medium: 'flying a kite|roller coaster|ice skating|traffic jam|campfire|bowling alley|fishing trip|tree house|lighthouse|building a sandcastle|hot air balloon|playing leapfrog|pirate ship|dog walker|baking cookies|waterfall|changing a tire|pillow fight|train station|hanging laundry|ferris wheel|ski lift|bird feeder|movie theater'.split('|'),
	hard: 'a penguin on vacation|a dragon blowing bubbles|a moonlit picnic|an octopus juggling|a robot walking a dog|an underwater library|a ghost taking a selfie|a raccoon stealing pizza|a melting ice castle|a giraffe in an elevator|a castle on wheels|a squirrel conducting an orchestra|a detective chasing footprints|a flamingo riding a scooter|a bear delivering mail|a hammock on the moon|a snail winning a race|a cloud watering flowers|a cat teaching yoga|a pirate at the dentist|a whale blowing out candles|a wizard doing laundry|a snowman at the beach|a frog catching a train'.split('|')
};

function startTurn(state, ctx) {
	const pack = ctx.config.difficultyPacks
		? (difficultyWords[ctx.options.difficulty] || difficultyWords.easy)
		: (DRAW_WORDS[ctx.config.pack] || DRAW_WORDS.general);
	let available = pack.filter(word => !state.used.includes(word));
	if (!available.length) {
		state.used = [];
		available = pack;
	}
	state.choices = ctx.shuffle(available).slice(0, 3);
	if (state.choices.length < 3) {
		const extras = ctx.shuffle(pack.filter(word => !available.includes(word)));
		state.choices.push(...extras.slice(0, 3 - state.choices.length));
	}
	state.word = null;
	state.strokes = [];
	state.correct = [];
	state.guesses = [];
	setPhase(state, ctx, 'pick', PICK_SECS);
}
function beginDrawing(state, ctx, word) {
	state.word = word;
	state.used.push(word);
	state.startedAt = ctx.now();
	setPhase(state, ctx, 'draw', Number(ctx.options.timer) || 80);
}
function endTurn(state, ctx) {
	const drawer = state.order[state.turn];
	if (state.correct.length) state.scores[drawer] = (state.scores[drawer] || 0) + 50 + 25 * state.correct.length;
	state.lastWord = state.word;
	setPhase(state, ctx, 'reveal', REVEAL_SECS);
}
function next(state, ctx) {
	state.done++;
	if (state.done >= state.rounds * state.order.length) {
		state.phase = 'done';
		ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
		return;
	}
	state.turn = nextTurn(state.order, state.turn, ctx);
	startTurn(state, ctx);
}

export default {
	setup(ctx) {
		const state = { order: ctx.shuffle(ctx.players.map((p) => p.id)), turn: 0, done: 0, rounds: Number(ctx.options.rounds) || 2, used: [], scores: zeroScores(ctx.players), strokes: [] };
		startTurn(state, ctx);
		return state;
	},
	join(state, p) {
		state.order.push(p.id);
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		const drawer = state.order[state.turn];
		if (isCurrentTimeout(state, a)) {
			if (state.phase === 'pick') beginDrawing(state, ctx, state.choices[0]);
			else if (state.phase === 'draw') endTurn(state, ctx);
			else if (state.phase === 'reveal') next(state, ctx);
			return;
		}
		switch (a.type) {
			case 'timeout':
				return;
			case 'pick':
				assert(state.phase === 'pick' && a.playerId === drawer, 'Not your pick');
				assert(state.choices.includes(a.word), 'Pick one of the words');
				beginDrawing(state, ctx, a.word);
				break;
			case 'stroke':
				assert(state.phase === 'draw' && a.playerId === drawer, 'Only the artist draws');
				assert(state.strokes.length < MAX_STROKES, 'Canvas is full — clear it');
				state.strokes.push(cleanStroke(a.stroke));
				break;
			case 'undo':
				assert(a.playerId === drawer, 'Only the artist');
				state.strokes.pop();
				break;
			case 'clear':
				assert(a.playerId === drawer, 'Only the artist');
				state.strokes = [];
				break;
			case 'guess': {
				assert(state.phase === 'draw', 'Not guessing now');
				assert(a.playerId !== drawer, "You're drawing!");
				assert(isPlayer(ctx, a.playerId), 'Spectators cannot guess');
				assert(!state.correct.includes(a.playerId), 'You already got it!');
				const text = clampText(a.text, 40);
				assert(text, 'Type a guess');
				if (fuzzyMatch(text, state.word)) {
					const frac = Math.max(0, 1 - (ctx.now() - state.startedAt) / (state.secs * 1000));
					const pts = 100 + Math.round(200 * frac) + (state.correct.length === 0 ? 50 : 0);
					state.scores[a.playerId] = (state.scores[a.playerId] || 0) + pts;
					state.correct.push(a.playerId);
					state.guesses.unshift({ by: a.playerId, ok: true });
					if (ctx.players.filter((p) => p.id !== drawer).every((p) => state.correct.includes(p.id))) endTurn(state, ctx);
				} else {
					const close = fuzzyMatch(text.slice(0, -1), state.word) || (text.length > 3 && state.word.toLowerCase().includes(text.toLowerCase()));
					state.guesses.unshift({ by: a.playerId, text, close });
				}
				state.guesses = state.guesses.slice(0, 20);
				break;
			}
			case 'skip':
				assert(a.playerId === ctx.hostId || a.playerId === drawer, 'Host or artist only');
				if (state.phase === 'pick') beginDrawing(state, ctx, state.choices[0]);
				else if (state.phase === 'draw') endTurn(state, ctx);
				else next(state, ctx);
				break;
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				state.phase = 'done';
				ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		const drawer = state.order[state.turn];
		const knows = me === drawer || state.correct.includes(me) || state.phase === 'reveal';
		return {
			phase: state.phase,
			drawer,
			deadline: state.deadline,
			secs: state.secs,
			choices: me === drawer && state.phase === 'pick' ? state.choices : null,
			word: knows ? state.word ?? state.lastWord : null,
			hint: state.word ? state.word.replace(/[^\s]/g, '_') : null,
			strokes: state.strokes,
			correct: state.correct,
			guesses: state.guesses,
			turnNo: state.done + 1,
			totalTurns: state.rounds * state.order.length,
			scores: state.scores
		};
	}
};
