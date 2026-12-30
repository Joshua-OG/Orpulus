// Remove a seat while keeping the current player, or hand off in play order.
export function removeSeat(state, id, direction = 1) {
  const index = state.order.indexOf(id);
  if (index < 0) return;
  const current = state.order[state.turn];
  state.order.splice(index, 1);
  if (current !== id) state.turn = state.order.indexOf(current);
  else if (state.order.length) {
    const next = direction > 0 ? index : index - 1;
    state.turn = (next + state.order.length) % state.order.length;
  } else state.turn = 0;
}
