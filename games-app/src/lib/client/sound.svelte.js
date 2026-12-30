// Sound effects and "your turn" nudges. Sounds are synthesized with Web Audio (no files to load).
//
// Who plays what:
//  - The TV is the room's speaker: game start, turn changes, last-seconds ticks and the win fanfare.
//  - Phones stay quiet except for things meant for that person: "your turn" (chime + buzz, and a 🔔
//    in the tab title while the phone is in a pocket) and the fanfare when they win.
// Everyone can switch sound off (saved per device).
import { onMount } from 'svelte';
import { room } from './room.svelte.js';
import { turnOf, doneOf } from './turn.js';

const browser = typeof window !== 'undefined';
const KEY = 'gjl_sound';

export const soundOn = () => {
	if (!browser) return false;
	try {
		return localStorage.getItem(KEY) !== 'off';
	} catch {
		return true;
	}
};
export function setSound(on) {
	try {
		localStorage.setItem(KEY, on ? 'on' : 'off');
	} catch {}
	if (on) unlock();
}

let ctx = null;
let role = 'phone';
function audio() {
	if (!browser) return null;
	const AC = window.AudioContext || window.webkitAudioContext;
	if (!AC) return null;
	if (!ctx) {
		try {
			ctx = new AC();
		} catch {
			return null;
		}
	}
	return ctx;
}
/** Browsers only allow sound after a tap or key press: resume the audio on the first one. */
function unlock() {
	const a = audio();
	if (a?.state === 'suspended') a.resume().catch(() => {});
}
if (browser) {
	for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlock, { capture: true, passive: true });
}

/** One soft note. */
function tone(a, { f, t = 0, d = 0.18, type = 'sine', vol = 0.18, slide = 0 }) {
	const at = a.currentTime + t;
	const o = a.createOscillator();
	const g = a.createGain();
	o.type = type;
	o.frequency.setValueAtTime(f, at);
	if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, at + d);
	g.gain.setValueAtTime(0.0001, at);
	g.gain.exponentialRampToValueAtTime(vol, at + 0.015);
	g.gain.exponentialRampToValueAtTime(0.0001, at + d);
	o.connect(g).connect(a.destination);
	o.start(at);
	o.stop(at + d + 0.05);
}

const SOUNDS = {
	// Rising arpeggio: a game begins.
	start: (a) => [523, 659, 784, 1047].forEach((f, i) => tone(a, { f, t: i * 0.09, d: 0.22, type: 'triangle' })),
	// Gentle two-note blip: the turn moved on (TV).
	turn: (a) => [660, 880].forEach((f, i) => tone(a, { f, t: i * 0.08, d: 0.16, vol: 0.12 })),
	// Bright chime: it's YOUR turn (phone).
	your: (a) => [784, 1175, 1568].forEach((f, i) => tone(a, { f, t: i * 0.07, d: 0.3, type: 'triangle', vol: 0.16 })),
	// Clock tick for the last seconds.
	tick: (a) => tone(a, { f: 1400, d: 0.05, type: 'square', vol: 0.05 }),
	// Time's up.
	buzz: (a) => tone(a, { f: 220, d: 0.45, type: 'sawtooth', vol: 0.09, slide: 0.7 }),
	// Someone joined the lobby.
	join: (a) => tone(a, { f: 988, d: 0.14, vol: 0.1, slide: 1.25 }),
	// Fanfare.
	win: (a) => {
		[523, 659, 784].forEach((f, i) => tone(a, { f, t: i * 0.12, d: 0.2, type: 'triangle' }));
		[1047, 1319, 1568].forEach((f) => tone(a, { f, t: 0.4, d: 0.9, type: 'triangle', vol: 0.12 }));
	}
};
const PHONE_SOUNDS = new Set(['your']);

/**
 * Play a sound. On phones only "your" plays, unless `phone: true` (e.g. the win fanfare for the winner).
 */
export function sfx(name, { phone = false } = {}) {
	if (!soundOn() || !SOUNDS[name]) return;
	if (role !== 'tv' && !phone && !PHONE_SOUNDS.has(name)) return;
	const a = audio();
	if (!a || a.state !== 'running') return;
	try {
		SOUNDS[name](a);
	} catch {}
}

/**
 * Watch the room and make the right noises. Call once from the room page (phone) or the TV.
 * Also flags the tab title and buzzes when it's this player's turn.
 */
export function useRoomSounds({ tv = false } = {}) {
	if (!browser) return;
	let last = { status: null, players: 0, turn: null, phaseKey: null, nudged: null, results: false };
	let tickTimer = 0;
	let lastTick = -1;

	const BELL = '🔔 Your turn · ';
	const setTitle = (alert) => {
		const base = document.title.startsWith(BELL) ? document.title.slice(BELL.length) : document.title;
		const next = alert ? BELL + base : base;
		if (document.title !== next) document.title = next;
	};
	const onVisible = () => {
		if (!document.hidden) setTitle(false);
	};

	onMount(() => {
		role = tv ? 'tv' : 'phone';
		document.addEventListener('visibilitychange', onVisible);
		// Last-seconds ticks on the TV, from the game's shared deadline.
		if (tv) {
			tickTimer = setInterval(() => {
				const dl = room.data?.status === 'playing' ? room.view?.deadline : 0;
				if (!dl) return (lastTick = -1);
				const left = Math.ceil((dl - room.serverNow()) / 1000);
				if (left === lastTick) return;
				lastTick = left;
				if (left >= 1 && left <= 5) sfx('tick');
				else if (left === 0) sfx('buzz');
			}, 200);
		}
		return () => {
			document.removeEventListener('visibilitychange', onVisible);
			clearInterval(tickTimer);
			setTitle(false);
			role = 'phone';
		};
	});

	$effect(() => {
		const d = room.data;
		if (!d) return;
		const v = d.view;
		const active = d.players.filter((p) => !p.spectator);
		const me = room.watching ? null : d.me;
		const turn = d.status === 'playing' && !d.results ? turnOf(v, d.players) : null;

		// Lobby: someone new arrived (TV only).
		if (d.status === 'lobby' && last.status === 'lobby' && active.length > last.players) sfx('join');
		// A game started.
		if (d.status === 'playing' && !d.results && last.status !== 'playing') sfx('start');
		// The turn moved on.
		if (turn && turn !== last.turn) {
			if (tv) sfx('turn');
			else if (room.seats.includes(turn)) yourTurn();
		}
		// Everyone else has answered/voted and the game is waiting on this player: nudge once per phase.
		if (!tv && me && d.status === 'playing' && !d.results && v && !turn) {
			const done = doneOf(v);
			const phaseKey = `${v.phase ?? ''}:${v.round ?? ''}:${v.deadline ?? ''}`;
			const others = active.filter((p) => !room.seats.includes(p.id));
			if (done.size && !done.has(me) && others.length && others.every((p) => done.has(p.id)) && last.nudged !== phaseKey) {
				last.nudged = phaseKey;
				yourTurn();
			}
		}
		if (!turn || !room.seats.includes(turn)) {
			if (!document.hidden) setTitle(false);
		}
		last = { ...last, status: d.results ? 'results' : d.status, players: active.length, turn };
	});

	function yourTurn() {
		sfx('your');
		if (navigator.vibrate) {
			try {
				navigator.vibrate([60, 60, 120]);
			} catch {}
		}
		if (document.hidden) setTitle(true);
	}
}
