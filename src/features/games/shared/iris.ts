/**
 * The level transition from Two By Two (Vayikra Studios), for the app's own games: when a level is
 * chosen, the screen closes in on a shape and goes dark, then opens out on another shape onto the
 * level. Each game has its own shapes and sound:
 *
 * - David and Saul: out on David's lyre, in on the level's emblem (Saul's crown, Goliath's sword,
 *   the cave of Adullam, the shield of Keilah, the hills of Maon, a wild goat of En-gedi, Saul's
 *   water jug), with a lyre strum as it closes and a frame drum as it opens.
 * - After Its Kind: out on an open book, in on the family of the level's first group (a person, a
 *   city gate, a dove, a leaf, a jar or a lamp), with a whisper of cards and a two-note chime.
 *
 * A full-screen cover is masked with the shape cut out of it: growing the shape opens the iris,
 * shrinking it to nothing closes it. With reduced motion it simply goes to the level.
 */
import { navigate } from '../../../lib/router';
import { getSettings } from '../../../lib/settings';
import { getGameVolume } from '../../../lib/gameVolume';

const svg = (body: string) =>
  'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 160'><g fill='#000'>${body}</g></svg>`);

/** Silhouettes, centred in a 160 square. */
export const SHAPES = {
  lyre: svg(
    "<path d='M46 112h68v24a9 9 0 0 1-9 9H55a9 9 0 0 1-9-9z'/>" +
      "<path d='M54 114C40 90 30 60 44 30l11 4C45 60 52 88 64 112z'/><path d='M106 114c14-24 24-54 10-84l-11 4c10 26 3 54-9 78z'/>" +
      "<rect x='36' y='22' width='88' height='13' rx='6.5'/>" +
      "<rect x='68' y='35' width='3' height='78'/><rect x='78.5' y='35' width='3' height='78'/><rect x='89' y='35' width='3' height='78'/>",
  ),
  crown: svg(
    "<path d='M28 120 36 54l24 30 20-44 20 44 24-30 8 66z'/><rect x='26' y='116' width='108' height='20' rx='4'/>" +
      "<circle cx='36' cy='50' r='8'/><circle cx='80' cy='36' r='8'/><circle cx='124' cy='50' r='8'/>",
  ),
  sword: svg(
    "<path d='M71 108V30l9-20 9 20v78z'/><rect x='46' y='104' width='68' height='11' rx='5.5'/>" +
      "<rect x='74.5' y='114' width='11' height='26' rx='3'/><circle cx='80' cy='146' r='9'/>",
  ),
  cave: svg("<path fill-rule='evenodd' d='M6 140 50 58l18 18 28-44 58 108zM58 140v-20a22 22 0 0 1 44 0v20z'/>"),
  shield: svg("<path fill-rule='evenodd' d='M80 22a58 58 0 1 1 0 116 58 58 0 0 1 0-116zm0 13a45 45 0 1 0 0 90 45 45 0 0 0 0-90z'/><circle cx='80' cy='80' r='18'/>"),
  hills: svg("<path d='M2 138 42 70l18 22 32-54 26 40 14-16 26 76z'/>"),
  goat: svg(
    "<ellipse cx='76' cy='92' rx='40' ry='22'/><path d='M102 86l16-30 15-2 7 9-13 8-11 24z'/>" +
      "<path d='M121 57C113 30 92 20 76 28c17 1 29 10 36 31z'/><path d='M128 67l3 15-8-10z'/><path d='M38 88l-12-9 4 14z'/>" +
      "<rect x='46' y='102' width='8' height='36' rx='3'/><rect x='60' y='104' width='8' height='34' rx='3'/>" +
      "<rect x='92' y='102' width='8' height='36' rx='3'/><rect x='105' y='100' width='8' height='38' rx='3'/>",
  ),
  jug: svg(
    "<path d='M64 24h32v11c0 6-6 8-6 14 23 8 35 29 35 52 0 23-19 39-45 39s-45-16-45-39c0-23 12-44 35-52 0-6-6-8-6-14z'/>" +
      "<path fill-rule='evenodd' d='M110 58c24-5 33 32 9 43l-3-9c13-6 9-27-6-24z'/>",
  ),
  book: svg("<path d='M80 50C60 36 30 34 12 40v86c20-7 48-5 68 10 20-15 48-17 68-10V40c-18-6-48-4-68 10z'/>"),
  person: svg("<circle cx='80' cy='52' r='25'/><path d='M32 142c0-40 22-56 48-56s48 16 48 56z'/>"),
  gate: svg(
    "<path fill-rule='evenodd' d='M22 142V56h14V42h13v14h12V42h13v14h12V42h13v14h12V42h13v14h14v86zM64 142v-32a16 16 0 0 1 32 0v32z'/>",
  ),
  dove: svg(
    "<path d='M14 96c24 6 48 9 72 5 18-3 32-12 40-22 6-6 14-6 18-2l10 2-10 5c-6 14-24 30-50 34-22 4-44 0-60-8l-22 8 8-14z'/>" +
      "<path d='M60 98c-4-32 4-58 24-76 4 28 14 52 20 72z'/><path d='M78 98c8-28 28-48 56-58-10 22-20 44-32 60z'/>" +
      "<path d='M150 84c6 6 8 14 6 24l-3-1c2-8 0-15-5-21z'/><ellipse cx='158' cy='96' rx='3' ry='6'/><ellipse cx='150' cy='104' rx='3' ry='6' transform='rotate(40 150 104)'/>",
  ),
  leaf: svg("<path fill-rule='evenodd' d='M80 14c42 24 54 76 0 132-54-56-42-108 0-132zm-2 22v100h4V36z'/>"),
  lamp: svg(
    "<path d='M28 108c0-16 30-24 60-22 22 1 40 6 52 12l14-2c0 8-6 14-16 14-16 8-40 12-66 10-26-1-44-4-44-12z'/>" +
      "<path fill-rule='evenodd' d='M30 104c-18 0-20-22-4-24l2 8c-8 1-6 10 2 9z'/><path d='M148 94c-12-14-6-32 4-46 2 16 14 26 4 44z'/>",
  ),
  jar: svg("<path d='M60 22h40v12c-2 4-6 6-6 10 26 10 36 34 32 60-4 22-20 36-46 36s-42-14-46-36c-4-26 6-50 32-60 0-4-4-6-6-10z'/>"),
} as const;

export type IrisShape = keyof typeof SHAPES;

/** David and Saul: each level's emblem. */
export const DVS_LEVEL_SHAPE: Record<number, IrisShape> = { 1: 'crown', 2: 'sword', 3: 'cave', 4: 'shield', 5: 'hills', 6: 'goat', 7: 'jug' };
/** After Its Kind: each family of words. */
export const WM_GROUP_SHAPE: Record<string, IrisShape> = { people: 'person', places: 'gate', creatures: 'dove', plants: 'leaf', things: 'jar', ideas: 'lamp' };

// ─────────────────────────────── timing (from Two By Two, v1.39–v1.45), in 60ths of a second

const F = 1000 / 60;
type Seg = { from: 'full' | 'stall' | 'none'; to: 'full' | 'stall' | 'none'; frames: number; ease: (t: number) => number };
const RAMP = 5;

/** Steady speed, braking to a stop over the last few frames. */
function brakeInto(frames: number): (t: number) => number {
  const r = Math.min(1, RAMP / frames);
  const v = 1 / (1 - r / 2);
  return (t) => (t <= 1 - r ? v * t : 1 - (v * (1 - t) * (1 - t)) / (2 * r));
}
/** From a standstill up to steady speed. */
function launchFrom(frames: number): (t: number) => number {
  const b = brakeInto(frames);
  return (t) => 1 - b(1 - t);
}

const OUT_FRAMES = 94; // leaving a menu: slow (Two By Two's 23, stretched as for its start screen)
const BLACK_FRAMES = 15;
const IN_FRAMES = 90; // into a level: 1.5 s

function outSegs(total = OUT_FRAMES): Seg[] {
  const k = total / 23;
  const close = 14 * k, hold = 4 * k, shut = 5 * k;
  return [
    { from: 'full', to: 'stall', frames: close, ease: brakeInto(close) },
    { from: 'stall', to: 'stall', frames: hold, ease: (t) => t },
    { from: 'stall', to: 'none', frames: shut, ease: launchFrom(shut) },
  ];
}
function inSegs(total = IN_FRAMES): Seg[] {
  const k = total / 22;
  const grow = 8 * k, hold = 5 * k, open = 9 * k;
  return [
    { from: 'none', to: 'stall', frames: grow, ease: brakeInto(grow) },
    { from: 'stall', to: 'stall', frames: hold, ease: (t) => t },
    { from: 'stall', to: 'full', frames: open, ease: launchFrom(open) },
  ];
}

/** The shape's size while it pauses: clearly readable. */
const stallSize = () => Math.min(window.innerWidth, window.innerHeight) * 0.46;
/** Big enough that what is left of the cover has faded away as it opens out. */
const fullSize = () => Math.hypot(window.innerWidth, window.innerHeight) * 4;
const sizeOf = (at: Seg['from']) => (at === 'full' ? fullSize() : at === 'stall' ? stallSize() : 0);

let cover: HTMLDivElement | null = null;
let busy = false;

function getCover(color: string): HTMLDivElement {
  if (!cover) {
    cover = document.createElement('div');
    cover.setAttribute('aria-hidden', 'true');
    const s = cover.style as CSSStyleDeclaration & Record<string, string>;
    Object.assign(s, { position: 'fixed', inset: '0', zIndex: '9500', pointerEvents: 'all' });
    s.maskRepeat = s.webkitMaskRepeat = 'no-repeat, no-repeat';
    s.maskPosition = s.webkitMaskPosition = 'center, center';
    s.maskComposite = 'exclude';
    s.webkitMaskComposite = 'xor';
    document.body.append(cover);
  }
  cover.style.background = color;
  cover.style.opacity = '1';
  return cover;
}

function setHole(el: HTMLDivElement, url: string, size: number) {
  const s = el.style as CSSStyleDeclaration & Record<string, string>;
  const image = `url("${url}"), linear-gradient(#000, #000)`;
  const sizes = `${size}px ${size}px, 100% 100%`;
  s.maskImage = s.webkitMaskImage = image;
  s.maskSize = s.webkitMaskSize = sizes;
}

function animate(el: HTMLDivElement, url: string, from: number, to: number, ms: number, ease: (t: number) => number, fade = false): Promise<void> {
  return new Promise((resolve) => {
    const start = performance.now();
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / ms);
      setHole(el, url, from + (to - from) * ease(t));
      // Opening out: the rest of the cover fades as the shape outgrows the screen.
      if (fade) el.style.opacity = String(1 - Math.max(0, (t - 0.35) / 0.65));
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    step();
  });
}

async function run(el: HTMLDivElement, shape: IrisShape, segs: Seg[]) {
  const url = SHAPES[shape];
  for (const [i, s] of segs.entries()) await animate(el, url, sizeOf(s.from), sizeOf(s.to), s.frames * F, s.ease, s.to === 'full' && i === segs.length - 1);
}

export const irisBusy = () => busy;

export interface IrisOptions {
  /** The cover's colour (the game's dark). */
  color: string;
  /** Whose sounds, and whose volume. */
  sound: 'lyre' | 'cards';
  game: string;
}

/**
 * Close on `out`, go to `to` while the screen is covered, then open on `into`. Does nothing while
 * one is already playing.
 */
export async function irisGo(to: string, out: IrisShape, into: IrisShape, o: IrisOptions): Promise<void> {
  if (busy) return;
  if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    navigate(to);
    return;
  }
  busy = true;
  const el = getCover(o.color);
  el.hidden = false;
  try {
    playSound(o, 'close');
    await run(el, out, outSegs());
    navigate(to);
    await new Promise((r) => setTimeout(r, BLACK_FRAMES * F));
    playSound(o, 'open');
    await run(el, into, inSegs());
  } finally {
    el.hidden = true;
    el.style.opacity = '1';
    busy = false;
  }
}

// ─────────────────────────────── sounds (made here, so nothing to download)

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    void ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

/** A plucked string: a few harmonics that fade, brighter at first. */
function pluck(c: AudioContext, out: AudioNode, freq: number, at: number, level: number, len = 1.6) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(freq * 6, at);
  lp.frequency.exponentialRampToValueAtTime(freq * 1.5, at + len * 0.6);
  g.connect(lp).connect(out);
  [1, 2, 3, 4].forEach((h, i) => {
    const o = c.createOscillator();
    o.type = i === 0 ? 'triangle' : 'sine';
    o.frequency.value = freq * h * (1 + i * 0.0015);
    const hg = c.createGain();
    hg.gain.value = [1, 0.45, 0.22, 0.12][i];
    o.connect(hg).connect(g);
    o.start(at);
    o.stop(at + len + 0.05);
  });
}

/** A soft burst of noise through a moving filter: a drum's skin, or cards sliding. */
function noise(c: AudioContext, out: AudioNode, at: number, len: number, level: number, f0: number, f1: number, q = 0.8) {
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = q;
  bp.frequency.setValueAtTime(f0, at);
  bp.frequency.exponentialRampToValueAtTime(f1, at + len);
  const g = c.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + len * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  src.connect(bp).connect(g).connect(out);
  src.start(at);
}

/** A low frame-drum stroke. */
function drum(c: AudioContext, out: AudioNode, at: number, level: number) {
  const o = c.createOscillator();
  o.frequency.setValueAtTime(110, at);
  o.frequency.exponentialRampToValueAtTime(52, at + 0.35);
  const g = c.createGain();
  g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.7);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + 0.75);
  noise(c, out, at, 0.12, level * 0.35, 900, 300, 1.2);
}

/** A small bell. */
function bell(c: AudioContext, out: AudioNode, freq: number, at: number, level: number) {
  [1, 2.76, 5.4].forEach((h, i) => {
    const o = c.createOscillator();
    o.frequency.value = freq * h;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level * [1, 0.3, 0.12][i], at + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, at + [1.8, 0.9, 0.5][i]);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + 2);
  });
}

function playSound(o: IrisOptions, when: 'close' | 'open') {
  if (!getSettings().sound) return;
  const vol = getGameVolume(o.game).music;
  if (vol <= 0) return;
  const c = audio();
  if (!c) return;
  const out = c.createGain();
  out.gain.value = 0.32 * vol;
  out.connect(c.destination);
  const t = c.currentTime + 0.02;
  if (o.sound === 'lyre') {
    // D dorian on the lyre: a slow strum down as it closes; a drum and a strum up as it opens.
    const notes = [587.3, 523.3, 440, 392, 349.2, 293.7];
    if (when === 'close') notes.forEach((f, i) => pluck(c, out, f, t + i * 0.11, 0.22, 1.8));
    else {
      drum(c, out, t, 0.7);
      [293.7, 349.2, 440, 587.3].forEach((f, i) => pluck(c, out, f, t + 0.18 + i * 0.07, 0.2, 2));
    }
  } else if (when === 'close') {
    noise(c, out, t, 0.55, 0.5, 2500, 700, 0.7); // cards sliding together
    noise(c, out, t + 0.22, 0.4, 0.35, 3200, 900, 0.7);
  } else {
    bell(c, out, 784, t, 0.28); // G
    bell(c, out, 1174.7, t + 0.16, 0.22); // D
  }
  window.setTimeout(() => out.disconnect(), 4000);
}
