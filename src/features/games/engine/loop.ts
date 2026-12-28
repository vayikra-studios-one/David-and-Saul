/**
 * Fixed-timestep game loop.
 * Simulation runs at a steady 120 Hz regardless of display rate; rendering
 * happens once per animation frame. Pauses automatically when the tab hides.
 */
export class GameLoop {
  private raf = 0;
  private last = 0;
  private acc = 0;
  private running = false;
  readonly step = 1 / 120;

  constructor(
    private update: (dt: number) => void,
    private render: (now: number) => void,
  ) {}

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.acc = 0;
    document.addEventListener('visibilitychange', this.onVisibility);
    this.raf = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  private onVisibility = () => {
    // Drop the time spent hidden so the sim doesn't jump ahead.
    this.last = performance.now();
    this.acc = 0;
  };

  private frame = (now: number) => {
    if (!this.running) return;
    const elapsed = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.acc += elapsed;
    while (this.acc >= this.step) {
      this.update(this.step);
      this.acc -= this.step;
    }
    this.render(now);
    this.raf = requestAnimationFrame(this.frame);
  };
}

/** Small deterministic RNG (mulberry32) so levels lay out the same every time. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
