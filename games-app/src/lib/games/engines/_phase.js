// Phase timer helper: start a phase with an optional deadline; stale timeouts are ignored.
export function setPhase(state, ctx, phase, secs = 0) {
	state.phase = phase;
	state.phaseN = (state.phaseN || 0) + 1;
	state.deadline = secs ? ctx.now() + secs * 1000 : 0;
	state.secs = secs;
	if (secs) ctx.schedule(secs * 1000 + 150, { type: 'timeout', n: state.phaseN });
}
/** True if this action is a timeout for the current phase. */
export const isCurrentTimeout = (state, a) => a.type === 'timeout' && a.playerId === 'system' && a.n === state.phaseN;
export const everyone = (ctx, map, exclude = []) => ctx.players.filter((p) => !exclude.includes(p.id)).every((p) => map[p.id] !== undefined);
export const isPlayer = (ctx, id) => ctx.players.some((p) => p.id === id);
