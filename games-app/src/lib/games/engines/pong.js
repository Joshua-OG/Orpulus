// Pong Party: 1-4 players, server-simulated at ~30 fps. Empty sides are played by bots.
import { assert } from './_util.js';

const TICK = 33;
const SIDES = ['bottom', 'top', 'left', 'right'];
const PADDLE = 0.22; // paddle length as fraction of side
const SPEED0 = 0.55; // units per second (field is 1x1)

function serve(state, ctx) {
	const ang = (ctx.rand() * 0.6 + 0.2) * Math.PI;
	const dirSign = ctx.rand() < 0.5 ? 1 : -1;
	state.ball = { x: 0.5, y: 0.5, vx: Math.cos(ang) * SPEED0 * (ctx.rand() < 0.5 ? 1 : -1), vy: Math.sin(ang) * SPEED0 * dirSign };
	state.serveAt = ctx.now() + 1200;
}

export default {
	setup(ctx) {
		const n = ctx.players.length;
		const used = n >= 3 ? 4 : 2;
		const ids = ctx.shuffle(ctx.players.map((p) => p.id));
		const lives = Number(ctx.options.lives) || 5;
		const paddles = SIDES.slice(0, used).map((side, i) => ({ side, id: ids[i] ?? `bot:${['Bolt', 'Pixel', 'Glitch'][i % 3]}`, pos: 0.5, target: 0.5, lives, alive: true }));
		const state = { paddles, ball: null, serveAt: 0, over: false, winner: null, last: ctx.now(), hits: 0, rally: 0, bestRally: 0, tickN: 0 };
		serve(state, ctx);
		ctx.schedule(TICK, { type: 'tick', n: 0 });
		return state;
	},
	action(state, a, ctx) {
		switch (a.type) {
			case 'tick': {
				if (state.over || a.n !== state.tickN) return;
				state.tickN++;
				step(state, ctx);
				if (!state.over) ctx.schedule(TICK, { type: 'tick', n: state.tickN });
				break;
			}
			case 'paddle': {
				const p = state.paddles.find((x) => x.id === a.playerId);
				assert(p, 'You are not playing');
				p.target = Math.max(PADDLE / 2, Math.min(1 - PADDLE / 2, Number(a.pos) || 0.5));
				return;
			}
			case 'end':
				assert(a.playerId === ctx.hostId, 'Host only');
				finish(state, ctx);
				break;
			default:
				throw new Error('Unknown action');
		}
	},
	view(state, me) {
		return {
			paddles: state.paddles.map((p) => ({ side: p.side, id: p.id, pos: Math.round(p.pos * 1000) / 1000, lives: p.lives, alive: p.alive })),
			ball: state.ball && state.now >= state.serveAt ? { x: Math.round(state.ball.x * 1000) / 1000, y: Math.round(state.ball.y * 1000) / 1000 } : state.ball ? { x: 0.5, y: 0.5, waiting: true } : null,
			mySide: state.paddles.find((p) => p.id === me)?.side ?? null,
			over: state.over,
			winner: state.winner,
			rally: state.rally,
			bestRally: state.bestRally,
			paddleLen: PADDLE
		};
	}
};

function finish(state, ctx) {
	state.over = true;
	const alive = state.paddles.filter((p) => p.alive);
	state.winner = alive.length === 1 ? alive[0].id : null;
	ctx.finish(ctx.players.map((pl) => {
		const p = state.paddles.find((x) => x.id === pl.id);
		return { playerId: pl.id, score: p ? p.lives * 10 + (p.alive ? 100 : 0) : 0 };
	}));
}

function step(state, ctx) {
	const now = ctx.now();
	const dt = Math.min(0.08, (now - state.last) / 1000);
	state.last = now;
	state.now = now;
	const b = state.ball;
	// Move paddles toward targets (bots track the ball)
	for (const p of state.paddles) {
		if (!p.alive) continue;
		if (p.id.startsWith('bot')) {
			const along = p.side === 'bottom' || p.side === 'top' ? b.x : b.y;
			p.target = along + Math.sin(now / 900 + p.side.length) * 0.06;
		}
		const max = 1.25 * dt;
		p.pos += Math.max(-max, Math.min(max, p.target - p.pos));
		p.pos = Math.max(PADDLE / 2, Math.min(1 - PADDLE / 2, p.pos));
	}
	if (now < state.serveAt) return;
	b.x += b.vx * dt;
	b.y += b.vy * dt;
	const sideOf = (s) => state.paddles.find((p) => p.side === s);
	const bounce = (side, along) => {
		const p = sideOf(side);
		if (!p || !p.alive) return 'wall';
		if (Math.abs(along - p.pos) <= PADDLE / 2 + 0.02) {
			state.rally++;
			state.bestRally = Math.max(state.bestRally, state.rally);
			return { off: (along - p.pos) / (PADDLE / 2) };
		}
		return p;
	};
	const hit = (side, along, axis) => {
		const r = bounce(side, along);
		const speedUp = 1.04;
		if (r === 'wall') {
			if (axis === 'y') b.vy = -b.vy;
			else b.vx = -b.vx;
		} else if (r.off !== undefined) {
			const speed = Math.min(1.6, Math.hypot(b.vx, b.vy) * speedUp);
			const angle = r.off * 1.0; // up to ~57°
			if (side === 'bottom') [b.vx, b.vy] = [Math.sin(angle) * speed, -Math.cos(angle) * speed];
			if (side === 'top') [b.vx, b.vy] = [Math.sin(angle) * speed, Math.cos(angle) * speed];
			if (side === 'left') [b.vx, b.vy] = [Math.cos(angle) * speed, Math.sin(angle) * speed];
			if (side === 'right') [b.vx, b.vy] = [-Math.cos(angle) * speed, Math.sin(angle) * speed];
		} else {
			// missed: lose a life
			r.lives--;
			state.rally = 0;
			if (r.lives <= 0) r.alive = false;
			const alive = state.paddles.filter((p) => p.alive);
			const humansAlive = alive.filter((p) => !p.id.startsWith('bot'));
			if (alive.length <= 1 || !humansAlive.length) return finish(state, ctx);
			serve(state, ctx);
			return true;
		}
	};
	if (b.y >= 1) {
		b.y = 1;
		if (hit('bottom', b.x, 'y') === true) return;
	} else if (b.y <= 0) {
		b.y = 0;
		if (hit('top', b.x, 'y') === true) return;
	}
	if (state.over) return;
	if (b.x <= 0) {
		b.x = 0;
		hit('left', b.y, 'x');
	} else if (b.x >= 1) {
		b.x = 1;
		hit('right', b.y, 'x');
	}
}
