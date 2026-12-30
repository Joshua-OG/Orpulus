// Quiz engine: trivia packs, saved custom quizzes, math + spelling generators.
// Speed scoring (up to 1000/question) + streak bonus. Optional drink / forfeit modes.
import { TRIVIA, SPELLING } from '../content/trivia.js';
import { assert, clampText, zeroScores, freshPick } from './_util.js';

const REVEAL_SECS = 7;
const STRIP_FORFEITS = ['Remove one item of clothing', 'Give a 30-second massage instead', 'Let your partner pick: a kiss or an item of clothing', 'Do a slow, teasing spin instead', 'Whisper something you love about them instead'];

function shuffleChoices(q, ctx) {
	const order = ctx.shuffle(q.choices.map((_, i) => i));
	return { ...q, choices: order.map((i) => q.choices[i]), answer: order.indexOf(q.answer) };
}

function mathQuestion(ctx, diff) {
	const r = (a, b) => a + ctx.randInt(b - a + 1);
	let text, ans;
	const ops = diff === 'easy' ? ['+', '-'] : diff === 'medium' ? ['+', '-', '×'] : ['×', '÷', '+', '-', 'mix'];
	const op = ctx.pick(ops);
	if (op === '+') {
		const m = diff === 'easy' ? 10 : diff === 'medium' ? 60 : 500;
		const a = r(1, m), b = r(1, m);
		text = `${a} + ${b}`; ans = a + b;
	} else if (op === '-') {
		const m = diff === 'easy' ? 10 : diff === 'medium' ? 60 : 500;
		const a = r(1, m), b = r(0, a);
		text = `${a} − ${b}`; ans = a - b;
	} else if (op === '×') {
		const m = diff === 'medium' ? 10 : 15;
		const a = r(2, m), b = r(2, m);
		text = `${a} × ${b}`; ans = a * b;
	} else if (op === '÷') {
		const b = r(2, 12), ansv = r(2, 12);
		text = `${b * ansv} ÷ ${b}`; ans = ansv;
	} else {
		const a = r(2, 9), b = r(2, 9), c = r(1, 20);
		text = `${a} × ${b} + ${c}`; ans = a * b + c;
	}
	const set = new Set([ans]);
	let guard = 0;
	while (set.size < 4 && guard++ < 50) {
		const d = ans + (ctx.randInt(2) ? 1 : -1) * r(1, Math.max(3, Math.round(Math.abs(ans) * 0.2)));
		if (d >= 0) set.add(d);
	}
	const choices = ctx.shuffle([...set]).map(String);
	return { q: `${text} = ?`, choices, answer: choices.indexOf(String(ans)), category: 'math', big: true };
}

function spellingQuestion(ctx, diff, used) {
	const list = SPELLING[diff] || SPELLING.medium;
	const pool = list.filter((w) => !used.has(w));
	// Prefer words this group hasn't been asked lately.
	const item = (pool.length ? freshPick(ctx, 'spelling', pool, 1) : [ctx.pick(list)])[0];
	used.add(item);
	const [word, sentence] = item.split('|');
	const re = new RegExp(word, 'i');
	return { type: 'type', q: 'Spell the word you hear', say: `${word}. ${sentence} ${word}.`, hint: sentence.replace(re, '_'.repeat(word.length)), text: word, category: 'spelling', letters: word.length };
}

function buildQuestions(ctx) {
	const cfg = ctx.config;
	const o = ctx.options;
	const n = Number(o.rounds) || 10;
	if (cfg.generator === 'math') return Array.from({ length: n }, () => mathQuestion(ctx, o.difficulty || 'medium'));
	if (cfg.generator === 'spelling') {
		const used = new Set();
		return Array.from({ length: n }, () => spellingQuestion(ctx, o.difficulty || 'medium', used));
	}
	let pool = [];
	if (o.customQuiz) {
		const c = ctx.custom(o.customQuiz);
		if (c?.data?.questions?.length) {
			// Custom quizzes keep their order and length (capped by rounds only if longer)
			return c.data.questions.slice(0, Math.max(n, c.data.questions.length)).map((q) => shuffleChoices(q, ctx));
		}
	}
	const packs = o.category && o.category !== 'all' ? [o.category] : cfg.packs || ['general'];
	for (const p of packs) pool.push(...(TRIVIA[p] || []).map((q) => ({ ...q, category: p })));
	if (!pool.length) pool = TRIVIA.general.map((q) => ({ ...q, category: 'general' }));
	return freshPick(ctx, 'trivia', pool, n).map((q) => shuffleChoices(q, ctx));
}

function openQuestion(state, ctx) {
	state.phase = 'question';
	state.answers = {};
	const secs = Number(ctx.options.timer) || 20;
	state.startedAt = ctx.now();
	state.deadline = ctx.now() + secs * 1000;
	state.secs = secs;
	ctx.schedule(secs * 1000 + 150, { type: 'timeout', i: state.i });
}

function reveal(state, ctx) {
	if (state.phase !== 'question') return;
	state.phase = 'reveal';
	const q = state.questions[state.i];
	const cfg = ctx.config;
	const outcomes = {};
	// Catch-up multiplier for whoever is in last place (drunk trivia "easing")
	const minScore = Math.min(...ctx.players.map((p) => state.scores[p.id] ?? 0));
	for (const p of ctx.players) {
		const a = state.answers[p.id];
		const correct = !!a?.correct;
		let pts = 0;
		if (correct) {
			const frac = Math.max(0, 1 - (a.at - state.startedAt) / (state.secs * 1000));
			pts = 500 + Math.round(500 * frac);
			state.streaks[p.id] = (state.streaks[p.id] || 0) + 1;
			if (state.streaks[p.id] > 1) pts += Math.min(500, (state.streaks[p.id] - 1) * 100);
			if (cfg.easing && ctx.players.length > 2 && (state.scores[p.id] ?? 0) === minScore) pts = Math.round(pts * 1.5);
		} else {
			state.streaks[p.id] = 0;
			if (cfg.drink) state.sips[p.id] = (state.sips[p.id] || 0) + 1;
			if (cfg.forfeit) state.forfeits[p.id] = { text: ctx.pick(STRIP_FORFEITS), n: (state.forfeits[p.id]?.n || 0) + 1 };
		}
		state.scores[p.id] = (state.scores[p.id] || 0) + pts;
		outcomes[p.id] = { correct, pts, answered: !!a, choice: a?.choice, text: a?.text, streak: state.streaks[p.id] || 0, forfeit: !correct && cfg.forfeit ? state.forfeits[p.id].text : null };
	}
	state.outcomes = outcomes;
	state.revealUntil = ctx.now() + REVEAL_SECS * 1000;
	ctx.schedule(REVEAL_SECS * 1000, { type: 'auto', i: state.i });
}

function next(state, ctx) {
	if (state.phase !== 'reveal') return;
	state.i++;
	if (state.i >= state.questions.length) {
		state.phase = 'done';
		ctx.finish(ctx.players.map((p) => ({ playerId: p.id, score: state.scores[p.id] || 0 })));
		return;
	}
	openQuestion(state, ctx);
}

export default {
	setup(ctx) {
		const state = {
			questions: buildQuestions(ctx),
			i: 0,
			phase: 'question',
			answers: {},
			outcomes: null,
			scores: zeroScores(ctx.players),
			streaks: {},
			sips: {},
			forfeits: {},
			deadline: 0
		};
		openQuestion(state, ctx);
		return state;
	},
	join(state, p) {
		state.scores[p.id] = 0;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case 'answer': {
				assert(state.phase === 'question', 'Too late!');
				assert(!state.answers[a.playerId], 'Already answered');
				assert(ctx.players.some((p) => p.id === a.playerId), 'Spectators cannot answer');
				const q = state.questions[state.i];
				if (q.type === 'type') {
					const text = clampText(a.text, 60);
					assert(text, 'Type an answer');
					state.answers[a.playerId] = { text, at: ctx.now(), correct: text.trim().toLowerCase() === q.text.toLowerCase() };
				} else {
					const choice = Number(a.choice);
					assert(choice >= 0 && choice < q.choices.length, 'Pick an answer');
					state.answers[a.playerId] = { choice, at: ctx.now(), correct: choice === q.answer };
				}
				if (ctx.players.every((p) => state.answers[p.id])) reveal(state, ctx);
				break;
			}
			case 'timeout':
				if (a.i === state.i) reveal(state, ctx);
				break;
			case 'auto':
				if (a.i === state.i) next(state, ctx);
				break;
			case 'reveal':
				assert(a.playerId === ctx.hostId, 'Host only');
				reveal(state, ctx);
				break;
			case 'next':
				assert(a.playerId === ctx.hostId, 'Host only');
				next(state, ctx);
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
	view(state, me, ctx) {
		const q = state.questions[Math.min(state.i, state.questions.length - 1)];
		const showAnswer = state.phase !== 'question';
		const fuzzy = q.type === 'type' && showAnswer ? q.text : undefined;
		return {
			phase: state.phase,
			index: state.i,
			total: state.questions.length,
			question: {
				q: q.q,
				type: q.type || 'choice',
				choices: q.choices,
				category: q.category,
				say: q.say,
				hint: q.hint,
				letters: q.letters,
				big: q.big,
				answer: showAnswer ? q.answer : undefined,
				text: fuzzy
			},
			deadline: state.phase === 'question' ? state.deadline : state.revealUntil,
			secs: state.phase === 'question' ? state.secs : REVEAL_SECS,
			answered: Object.keys(state.answers),
			myAnswer: me ? state.answers[me] ?? null : null,
			outcomes: showAnswer ? state.outcomes : null,
			scores: state.scores,
			streaks: state.streaks,
			sips: ctx.config.drink ? state.sips : null,
			forfeits: ctx.config.forfeit ? state.forfeits : null,
			kids: !!ctx.config.kids,
			speak: !!ctx.config.speak,
			drink: !!ctx.config.drink,
			forfeitMode: ctx.config.forfeit || null
		};
	}
};


