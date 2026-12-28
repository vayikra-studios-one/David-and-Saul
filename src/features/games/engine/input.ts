/**
 * Runner controls, mobile first.
 *
 * Touch: tap the right side to jump, press and hold the left side to duck.
 * Keyboard: Space / ↑ / W to jump, ↓ / S to duck (hold).
 * Answer keys (1–4, A–D) are handled by the question overlay, not here.
 */
export interface RunnerInput {
  /** True for one read after a jump press. */
  consumeJump(): boolean;
  duckHeld(): boolean;
  /** Set when the player has used any control (to fade hints). */
  touched: boolean;
  dispose(): void;
}

export function attachRunnerInput(surface: HTMLElement, opts: { duckZone?: number } = {}): RunnerInput {
  const duckZone = opts.duckZone ?? 0.4;
  let jumpQueued = false;
  let keyDuck = false;
  const duckPointers = new Set<number>();

  const api: RunnerInput = {
    touched: false,
    consumeJump() {
      const j = jumpQueued;
      jumpQueued = false;
      return j;
    },
    duckHeld: () => keyDuck || duckPointers.size > 0,
    dispose() {
      surface.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };

  const onDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    e.preventDefault();
    api.touched = true;
    const rect = surface.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / rect.width;
    if (fx < duckZone) duckPointers.add(e.pointerId);
    else jumpQueued = true;
  };
  const onUp = (e: PointerEvent) => {
    duckPointers.delete(e.pointerId);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      jumpQueued = true;
      api.touched = true;
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      keyDuck = true;
      api.touched = true;
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keyDuck = false;
  };

  surface.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  return api;
}
