/**
 * Cutscenes: frame descriptions and the painter that draws them.
 *
 * A cutscene is a pure timeline (see level2.ts): given a time, it returns a
 * SceneFrame saying what is on screen — the backdrop, props and actors, with
 * the camera, letterbox and fade. This file draws such a frame with the same
 * renderer, figures and world units as gameplay, so a scene can hand over to
 * play (or take over from it) without a visible cut.
 */
import { drawJug, drawSpear, type FigureSpec } from './characters';
import type { Waystone } from './chase';
import { DAVID_SCREEN, mixSky, THEMES, type Renderer, type Theme, type View } from './render';
import { crowdPerson, drawMarket, fire, hash, ibex, mix, type PalaceStyle } from './backdrop';

export type Backdrop =
  /** Saul's hall at the feast of the new moon: stone, torchlight. */
  | { kind: 'feast' }
  /** Open country under a sky whose time of day runs 0 (midnight) → 0.25 dawn → 0.5 noon → 0.75 dusk → 1 midnight. */
  /** A time of day (see skyTheme); `land` gives the ground, hills and towns of a theme under it. */
  | { kind: 'sky'; phase: number; land?: string; road?: Road }
  /** A gameplay landscape theme; `town` fills the background with houses and people. */
  /** `sky`: the time of day over the theme's land (a theme name, or a phase for `skyTheme`). */
  | { kind: 'theme'; theme: string; town?: boolean; road?: Road; sky?: string | number }
  /** Inside the sanctuary at Nob: linen curtains, lampstand. */
  | { kind: 'temple' }
  /** Inside the cave of Adullam: rough limestone, lamplight. */
  | { kind: 'cave' }
  /** The forest of Hereth: tall trunks, a dark canopy, shafts of light. */
  | { kind: 'forest' }
  /** Solid black (between scenes). */
  | { kind: 'black' };

export type Prop =
  | { type: 'torch'; x: number; h: number }
  | { type: 'table'; x: number; w: number; front?: boolean }
  | { type: 'emptySeat'; x: number; glow: number }
  | { type: 'stone'; x: number; front?: boolean }
  | { type: 'arrow'; x: number; h: number; rot: number; fire?: boolean }
  | { type: 'javelin'; x: number; h: number; stuck: boolean; rot?: number }
  | { type: 'drops'; x: number; h: number; t: number; color: string; tear?: boolean; front?: boolean }
  | { type: 'sanctuary'; x: number }
  | { type: 'showbread'; x: number; loaves: number }
  | { type: 'lampstand'; x: number }
  | { type: 'incense'; x: number }
  | { type: 'ephod'; x: number; sword: boolean }
  | { type: 'window'; x: number; h: number; face: number }
  | { type: 'tree'; x: number }
  | { type: 'cityWall'; x0: number; x1: number }
  | { type: 'gate'; x: number; marks: number }
  | { type: 'palace'; x: number; w: number; style: PalaceStyle }
  | { type: 'throne'; x: number }
  | { type: 'hanging'; x0: number; x1: number }
  /** High windows in the sanctuary; Doeg's head may show in them (clipped to the openings). */
  | { type: 'windows'; xs: number[]; doeg?: { x: number; alpha: number; label: number } }
  | { type: 'market'; x0: number; x1: number }
  | { type: 'crowd'; people: { x: number; i: number; moving?: boolean; dir?: number; arm?: number }[] }
  /** Where something strikes: a flash, a ring and flying grit (`size` 1 = a head striking a gate). */
  | { type: 'impact'; x: number; h: number; t: number; size?: number }
  /** A raised platform of dressed stone, for someone to speak from (Samuel at Gibeah). */
  | { type: 'stage'; x: number; w: number; h: number }
  | { type: 'altar'; x: number }
  /** A limestone cliff with a cave mouth (Adullam). */
  | { type: 'cliff'; x0: number; x1: number; /** A cave mouth in it, if any. */ mouth?: number }
  /** Shallow water over the ford, drawn in front of the waders. */
  | { type: 'water'; x0: number; x1: number; level: number; front: true; /** How deep it reaches below the ground line (default 6). */ bed?: number; /** A bank it laps against: its edge follows the slope down instead of standing straight. */ bank?: { edge: number; toe: number; depth: number } }
  /**
   * A river bank: level ground to `edge`, sloping down to the bed `depth` below at `toe`, and the
   * water's bed on to `far` (either side: `toe` beyond `edge` slopes down to the right).
   */
  | { type: 'bank'; edge: number; toe: number; depth: number; far: number }
  /** An oil lamp on a ledge, and its light. */
  | { type: 'lamp'; x: number; h: number }
  /** A donkey without a rider. */
  | { type: 'donkey'; x: number; facing?: 1 | -1; phase?: number; moving?: boolean }
  /** A camp fire, and its light on the faces round it. */
  | { type: 'campfire'; x: number }
  /** A shaft of light from above (the Lord's answer). */
  | { type: 'beam'; x: number; amount: number }
  /** A town gate in a wall, its doors closing (0 open → 1 shut). */
  | { type: 'citygate'; x: number; shut: number; front?: boolean }
  /** A goat-hair tent; Saul's is larger, striped and flagged. */
  | { type: 'tent'; x: number; w?: number; royal?: boolean }
  /** A soldier's kit on the ground by him: helmet, shield, bow, quiver, armour (by seed). */
  | { type: 'gear'; x: number; seed: number }
  /** Wild goats (ibex) standing and grazing, on the ground or along the top of a cliff. */
  | { type: 'goats'; xs: number[]; cliff?: { x0: number; x1: number } }
  /** Fireflies drifting and blinking over a stretch of ground. */
  | { type: 'fireflies'; x0: number; x1: number; seed: number }
  /** Spears stood together in a cone, their heads up, a shield or two leaning at the foot. */
  | { type: 'spearStack'; x: number }
  /** A row of round shields leaning against a rock or a log. */
  | { type: 'shields'; x: number; n: number }
  /** A bedroll and a cloak laid out on the ground. */
  | { type: 'bedroll'; x: number }
  /** A clay pot on three stones over the embers. */
  | { type: 'pot'; x: number }
  /** A spear planted upright by a sleeping soldier. */
  | { type: 'standingSpear'; x: number }
  /** Saul's own spear, stuck in the ground by his head (26:7): longer, bronze-headed, with a red tassel. */
  | { type: 'royalSpear'; x: number; lean?: number }
  /** Campfires far off across the hill, small glows in the dark. */
  | { type: 'farFires'; x0: number; x1: number; seed: number }
  /** The jug of water by Saul's head (1 Samuel 26:11). */
  | { type: 'jug'; x: number }
  /** A low stone sheepfold by the road (1 Samuel 24:3). */
  | { type: 'fold'; x: number }
  /** A sling stone in flight (the prologue: David and Goliath). */
  | { type: 'pebble'; x: number; h: number }
  /** A waystone by the road, as in play (the prologue's demonstration). */
  | { type: 'waystone'; x: number; state: 'waiting' | 'active' | 'right' | 'wrong'; index: number }
  /** The cave mouth seen from inside: daylight in an arch. */
  | { type: 'opening'; x: number }
  /** Saul's robe laid on the ground as he crouches; `cut` once its corner is gone. */
  | { type: 'robe'; x: number; cut: boolean; show: boolean };

export interface SceneActor {
  x: number;
  h?: number;
  spec: FigureSpec;
  /** A name tag above the head, as Samuel has in level 1. */
  label?: string;
  /** Riding a donkey (level 3: David's parents). */
  mount?: 'donkey';
}

export interface SceneFrame {
  camX: number;
  backdrop: Backdrop;
  /** Props drawn behind the actors, then any marked `front` (a boulder hiding David) in front. */
  props: Prop[];
  actors: SceneActor[];
  letterbox: number;
  /** Black over everything, 0–1. */
  fade: number;
  /** A warm or cold tint over the scene (e.g. dread in the sanctuary), 0–1. */
  tint?: { color: string; amount: number };
  /** Large centred words ("Meanwhile", "The next morning"). */
  title?: string;
  /** A note under the title, smaller. */
  note?: string;
  /** Camera zoom: below 1 shows more of the world (a wide establishing shot). */
  zoom?: number;
  /** A question card shown as a demonstration (the prologue): which question, the answer picked, how far it has come in (0–1), and the clock (0–1). */
  demo?: { id: string; picked: number | null; show: number; time: number };
  /** The frame this one is dissolving from, and how far the dissolve has gone (0–1). */
  cross?: { frame: SceneFrame; mix: number };
}

/** Things a cutscene can do at a moment in its timeline. */
/** The two buttons of a choice in a scene: the first strikes, the second spares. */
export interface Choice {
  ref: string;
  text: string;
  strike: string;
  spare: string;
}

export interface CueApi {
  /** Speak a voice line and caption it. */
  say(key: string, interrupt?: boolean): void;
  /** A sound; `giftBread` and `giftSword` also show what David has been given. */
  sfx(name: 'windup' | 'throw' | 'spearMiss' | 'thud' | 'soldiers' | 'chime' | 'giftBread' | 'giftSword' | 'bowstring' | 'arrival' | 'fall' | 'unsheathe' | 'spy' | 'arrows'): void;
  shake(px: number): void;
  /** Ask a question inside the scene (the ephod, the cave); the scene waits for the answer. */
  ask(done: (correct: boolean) => void, kind?: 'ephod' | 'cave' | 'camp'): void;
  /** A choice the player makes inside the scene (level 6: strike Saul, or cut his robe); the scene waits. */
  decide(done: (strike: boolean) => void, choice?: Choice): void;
  /** A gift in a scene (level 5: Jonathan's courage; level 6: mercy). One life more. */
  grant(gift: 'courage' | 'mercy' | 'water'): void;
}

export interface Cutscene {
  id: string;
  duration: number;
  frame(t: number, view: View): SceneFrame;
  /** `keep`: still runs if the scene is skipped past it (a gift that changes play). */
  cues: { at: number; run: (api: CueApi) => void; ask?: boolean; keep?: boolean }[];
  /** Voice lines to fetch ahead. */
  lines: string[];
  /** The scene ends on black: play fades in from it. */
  endsDark?: boolean;
  /**
   * The scene ends on the chase's own road, David running at the chase's pace to `-LEAD_X` with
   * the chase's sky, land and framing: play takes over from it with nothing to hide.
   */
  runsIn?: boolean;
}

/** How far back from the start of the road a chase picks David up from the scene before it. */
export const LEAD_X = 280;
/** A chase road's towns (from its `Segment`), so a scene on that road shows the same houses. */
export interface Road {
  townEnd: number;
  secondTown: [number, number];
}

// ─────────────────────────────────────────────── sky


// Sky colours through the day: [time, top, horizon]
const SKY: [number, string, string][] = [
  [0.0, '#05070b', '#131b26'],
  [0.2, '#0b1019', '#2a2230'],
  [0.27, '#16202e', '#8a5a42'],
  [0.35, '#1f3044', '#5f6f7e'],
  [0.5, '#24394e', '#62788a'],
  [0.65, '#1f3044', '#6c6a72'],
  [0.73, '#1b1826', '#8e5238'],
  [0.8, '#0b1019', '#2a2230'],
  [1.0, '#05070b', '#131b26'],
];

/** A landscape theme for any time of day, with the sun or moon in place. */
export function skyTheme(phase: number): Theme {
  const p = ((phase % 1) + 1) % 1;
  let i = 0;
  while (i < SKY.length - 2 && SKY[i + 1][0] <= p) i++;
  const [t0, top0, hor0] = SKY[i];
  const [t1, top1, hor1] = SKY[i + 1];
  const k = (p - t0) / (t1 - t0);
  const base = THEMES['gibeah-night'];
  const day = Math.max(0, Math.sin((p - 0.25) * Math.PI * 2)); // 0 at dawn/dusk, 1 at noon
  const up = p > 0.22 && p < 0.78;
  // The sun rises in the east (left of the scene) and sets in the west.
  const u = (p - 0.22) / 0.56;
  return {
    ...base,
    skyTop: mix(top0, top1, k),
    skyHorizon: mix(hor0, hor1, k),
    farHill: mix('#0c1219', '#26303a', day),
    midHill: mix('#0f161d', '#1e262e', day),
    stars: up ? Math.max(0, 1 - day * 4) * 0.3 : 1,
    day: up ? Math.min(1, day * 1.4) : 0,
    moon: !up,
    sun: up
      ? { x: 0.1 + u * 0.8, y: 0.95 - Math.sin(u * Math.PI) * 0.75, r: 13, color: mix('#f3a070', '#f6e2b8', day), glow: `rgba(240, 180, 120, ${0.25 + 0.15 * (1 - day)})` }
      : undefined,
  };
}

const FEAST: Theme = {
  ...THEMES['gibeah-night'],
  ground: '#17120f',
  groundEdge: 'rgba(240, 180, 110, 0.3)',
  strata: ['#130f0c', '#110d0b', '#0f0c0a', '#0d0a09'],
};
const FOREST: Theme = {
  ...THEMES['gibeah-night'],
  ground: '#141a12',
  groundEdge: 'rgba(200, 230, 170, 0.22)',
  strata: ['#11160f', '#0f130d', '#0d100b', '#0b0e09'],
};
const CAVE: Theme = {
  ...THEMES['gibeah-night'],
  ground: '#1a1511',
  groundEdge: 'rgba(255, 190, 120, 0.25)',
  strata: ['#161210', '#13100e', '#110e0c', '#0e0c0a'],
};
const TEMPLE: Theme = {
  ...THEMES['gibeah-night'],
  ground: '#15130f',
  groundEdge: 'rgba(236, 220, 170, 0.28)',
  strata: ['#12100d', '#100e0c', '#0e0c0a', '#0c0a09'],
};

// ─────────────────────────────────────────────── painter

export function drawScene(r: Renderer, f: SceneFrame, time: number, dt: number) {
  if (f.cross && f.cross.mix < 1) {
    // A dissolve: the old frame here, the new one drawn aside and laid over it.
    paint(r, f.cross.frame, time, dt);
    const twin = r.twin();
    paint(twin, f, time, dt);
    const { ctx } = r;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const u = f.cross.mix;
    ctx.globalAlpha = u * u * (3 - 2 * u);
    ctx.drawImage(twin.element, 0, 0);
    ctx.restore();
    return;
  }
  paint(r, f, time, dt);
}

function paint(r: Renderer, f: SceneFrame, time: number, dt: number) {
  const view0 = r.view;
  if (f.zoom && f.zoom !== 1) r.view = { ...view0, k: view0.k * f.zoom, span: view0.span / f.zoom };
  const { ctx, view } = r;
  const saved = { theme: r.theme, townEnd: r.townEnd, second: r.secondTown };
  r.setCamera(f.camX);
  r.begin();
  const bd = f.backdrop;
  if (bd.kind === 'black') {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, view.w, view.h);
  } else if (bd.kind === 'feast' || bd.kind === 'temple' || bd.kind === 'cave' || bd.kind === 'forest') {
    r.theme = bd.kind === 'feast' ? FEAST : bd.kind === 'cave' ? CAVE : bd.kind === 'forest' ? FOREST : TEMPLE;
    if (bd.kind === 'cave') caveInterior(r, time);
    else if (bd.kind === 'forest') forest(r, time);
    else interior(r, bd.kind, time);
    r.drawGround();
  } else {
    const skyRef = (k: string | number) => (typeof k === 'number' ? skyTheme(k) : THEMES[k]);
    r.theme =
      bd.kind === 'sky'
        ? bd.land && THEMES[bd.land]
          ? mixSky(THEMES[bd.land], skyTheme(bd.phase), 1)
          : skyTheme(bd.phase)
        : bd.sky !== undefined && skyRef(bd.sky)
          ? mixSky(THEMES[bd.theme] ?? THEMES['gibeah-night'], skyRef(bd.sky)!, 1)
          : (THEMES[bd.theme] ?? THEMES['gibeah-night']);
    // Open country unless the scene is in a town.
    const town = bd.kind === 'theme' && bd.town;
    const road = 'road' in bd ? bd.road : undefined;
    r.townEnd = road ? road.townEnd : town ? 1e9 : -1e9;
    r.secondTown = road ? road.secondTown : [0, 0];
    r.drawBackground(time);
    r.drawGround();
  }

  for (const p of f.props) if (!('front' in p && p.front)) drawProp(r, p, time);
  for (const a of f.actors) {
    if (a.mount === 'donkey') r.drawRider(a.x, a.spec.kind, a.spec.phase ?? 0, a.spec.pose !== 'stand', a.spec.facing ?? 1, a.spec.alpha ?? 1, a.h ?? 0);
    else r.figure(a.x, a.h ?? 0, a.spec);
  }
  for (const a of f.actors) if (a.label) label(r, a.x, (a.h ?? 0) + 64, a.label);
  for (const p of f.props) if ('front' in p && p.front) drawProp(r, p, time);
  r.drawParticles(dt);
  if (bd.kind !== 'black') {
    if (bd.kind !== 'feast' && bd.kind !== 'temple' && bd.kind !== 'cave') r.drawForeground();
    if (bd.kind === 'forest') forestFront(r, time);
    r.vignette();
  }
  if (f.tint && f.tint.amount > 0) r.wash(f.tint.color, f.tint.amount);
  r.letterbox(f.letterbox);
  r.wash('#000', f.fade);
  r.theme = saved.theme;
  r.townEnd = saved.townEnd;
  r.secondTown = saved.second;
  r.view = view0;
}

/** A name tag with a short leader line, in the style of Samuel's in level 1. */
function label(r: Renderer, x: number, h: number, text: string) {
  const { ctx, view } = r;
  const sx = r.sx(x);
  const ly = r.sy(h);
  ctx.save();
  ctx.font = `500 ${Math.max(10, 5.2 * view.k)}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(246, 236, 210, 0.92)';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 6;
  ctx.fillText(text.toUpperCase().split('').join(' '), sx, ly);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(246, 236, 210, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, ly + 4 * view.k);
  ctx.lineTo(sx, r.sy(h - 10));
  ctx.stroke();
  ctx.restore();
}

/** The forest of Hereth: layers of trunks going back into the dark, the canopy closing overhead, light slanting through. */
function forest(r: Renderer, time: number) {
  const { ctx, view } = r;
  const { w, groundY, k, camX } = view;
  const g = ctx.createLinearGradient(0, 0, 0, groundY);
  g.addColorStop(0, '#0a120c');
  g.addColorStop(1, '#1c2a1a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, groundY + 1);
  const layers = [
    { par: 0.3, color: '#16241a', gap: 26, wmin: 3, wmax: 6 },
    { par: 0.55, color: '#101a12', gap: 34, wmin: 5, wmax: 9 },
    { par: 0.8, color: '#0b120c', gap: 46, wmin: 8, wmax: 13 },
  ];
  layers.forEach((L, li) => {
    const lx0 = camX * L.par;
    const first = Math.floor(lx0 / L.gap) - 1;
    for (let i = first; i < first + w / k / L.gap + 3; i++) {
      const x = (i * L.gap + hash(i + li * 50) * L.gap * 0.6 - lx0) * k;
      const tw = (L.wmin + hash(i + li * 50 + 1) * (L.wmax - L.wmin)) * k;
      ctx.fillStyle = L.color;
      ctx.fillRect(x - tw / 2, 0, tw, groundY);
      // branches
      ctx.strokeStyle = L.color;
      ctx.lineWidth = tw * 0.3;
      ctx.beginPath();
      ctx.moveTo(x, groundY - (60 + hash(i + 3) * 30) * k);
      ctx.lineTo(x + (hash(i + 4) - 0.5) * 50 * k, groundY - (90 + hash(i + 5) * 30) * k);
      ctx.stroke();
    }
  });
  // Canopy
  ctx.fillStyle = '#060c07';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let x = 0; x <= w + 10; x += 10) {
    const wx = camX * 0.9 + x / k;
    ctx.lineTo(x, groundY - (118 + Math.sin(wx * 0.06) * 8 + Math.sin(wx * 0.17) * 5) * k);
  }
  ctx.lineTo(w, 0);
  ctx.closePath();
  ctx.fill();
  // Shafts of light
  for (let i = 0; i < 5; i++) {
    const sx = (((hash(i + 700) * w * 1.5 - camX * k * 0.4) % (w * 1.5)) + w * 1.5) % (w * 1.5) - w * 0.25;
    const a = 0.05 + 0.03 * Math.sin(time * 0.6 + i);
    const beam = ctx.createLinearGradient(sx, 0, sx + 60 * k, groundY);
    beam.addColorStop(0, `rgba(230, 240, 200, ${a * 2})`);
    beam.addColorStop(1, 'rgba(230, 240, 200, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(sx, groundY - 118 * k);
    ctx.lineTo(sx + 14 * k, groundY - 118 * k);
    ctx.lineTo(sx + 70 * k, groundY);
    ctx.lineTo(sx + 40 * k, groundY);
    ctx.closePath();
    ctx.fill();
  }
}

/** Ferns and a near trunk in front, darker, for depth. */
function forestFront(r: Renderer, time: number) {
  const { ctx, view } = r;
  const { w, groundY, k, camX } = view;
  const par = 1.4;
  const gap = 140;
  const lx0 = camX * par;
  const first = Math.floor(lx0 / gap) - 1;
  ctx.fillStyle = '#030604';
  for (let i = first; i < first + w / k / gap + 3; i++) {
    const x = (i * gap + hash(i + 900) * 60 - lx0) * k;
    for (let f = 0; f < 5; f++) {
      const a = -1.2 + f * 0.6 + Math.sin(time + i + f) * 0.05;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 10 * k, groundY + 8 * k + Math.sin(a) * 10 * k, 12 * k, 2.6 * k, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Inside the cave: a rough rock wall, hanging rock above, warm lamplight pooling. */
function caveInterior(r: Renderer, time: number) {
  const { ctx, view } = r;
  const { w, groundY, k, camX } = view;
  const g = ctx.createLinearGradient(0, 0, 0, groundY);
  g.addColorStop(0, '#07060500');
  g.addColorStop(0, '#060504');
  g.addColorStop(1, '#221a13');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, groundY + 1);
  // Rock strata and cracks in the wall
  ctx.strokeStyle = 'rgba(255, 210, 160, 0.05)';
  ctx.lineWidth = Math.max(1, 0.8 * k);
  for (let i = 0; i < 9; i++) {
    const y = groundY - (14 + i * 13) * k;
    ctx.beginPath();
    for (let x = 0; x <= w + 12; x += 12) {
      const wx = camX + x / k;
      const yy = y + Math.sin(wx * 0.03 + i * 1.7) * 3 * k + Math.sin(wx * 0.011 + i) * 5 * k;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Hanging rock along the top, like a roof
  ctx.fillStyle = '#040303';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let x = 0; x <= w + 8; x += 8) {
    const wx = camX + x / k;
    const d = 18 + Math.abs(Math.sin(wx * 0.05)) * 14 + (Math.sin(wx * 0.17) > 0.85 ? 16 : 0);
    ctx.lineTo(x, groundY - (130 - d) * k);
  }
  ctx.lineTo(w, 0);
  ctx.closePath();
  ctx.fill();
  const pool = ctx.createLinearGradient(0, groundY - 50 * k, 0, groundY);
  pool.addColorStop(0, 'rgba(0,0,0,0)');
  pool.addColorStop(1, 'rgba(255, 170, 90, 0.07)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, groundY - 50 * k, w, 50 * k);
  void time;
}

/** A room: back wall across the whole sky area. */
function interior(r: Renderer, kind: 'feast' | 'temple', time: number) {
  const { ctx, view } = r;
  const { w, groundY, k, camX } = view;
  const g = ctx.createLinearGradient(0, 0, 0, groundY);
  if (kind === 'feast') {
    g.addColorStop(0, '#0c0907');
    g.addColorStop(1, '#1d1611');
  } else {
    g.addColorStop(0, '#0a0b10');
    g.addColorStop(1, '#17151b');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, groundY + 1);
  if (kind === 'feast') {
    // The king's hall: gilded pillars with purple hangings between them,
    // bronze lamps on chains, a woven frieze.
    const bay = 46;
    const first = Math.floor(camX / bay) - 1;
    for (let i = first; i < first + w / k / bay + 3; i++) {
      const bx = i * bay;
      const X = (bx - camX) * k;
      // hanging: deep purple, in folds, gathered at the top in a swag
      const hx0 = X + 6 * k;
      const hw = (bay - 12) * k;
      const folds = 6;
      for (let f = 0; f < folds; f++) {
        ctx.fillStyle = f % 2 ? '#3d1d4a' : '#4d2760';
        ctx.fillRect(hx0 + (hw / folds) * f, groundY - 92 * k, hw / folds + 0.5, 92 * k);
      }
      ctx.fillStyle = '#6a3780';
      ctx.beginPath();
      ctx.moveTo(hx0, groundY - 92 * k);
      ctx.quadraticCurveTo(hx0 + hw / 2, groundY - 76 * k, hx0 + hw, groundY - 92 * k);
      ctx.lineTo(hx0 + hw, groundY - 96 * k);
      ctx.lineTo(hx0, groundY - 96 * k);
      ctx.fill();
      ctx.fillStyle = 'rgba(222, 186, 110, 0.75)';
      ctx.fillRect(hx0, groundY - 96 * k, hw, Math.max(1, 0.8 * k));
      // gold fringe along the swag
      for (let q = 0; q <= 10; q++) {
        const u = q / 10;
        const fy = groundY - (92 - 16 * 4 * u * (1 - u)) * k;
        ctx.fillRect(hx0 + hw * u, fy, Math.max(1, 0.5 * k), 2 * k);
      }
      // pillar
      ctx.fillStyle = '#231b15';
      ctx.fillRect(X - 3 * k, groundY - 104 * k, 6 * k, 104 * k);
      ctx.fillStyle = 'rgba(222, 186, 110, 0.55)';
      ctx.fillRect(X - 4.5 * k, groundY - 104 * k, 9 * k, 2 * k);
      ctx.fillRect(X - 4.5 * k, groundY - 3 * k, 9 * k, 2 * k);
      ctx.fillRect(X - 3 * k, groundY - 104 * k, Math.max(1, 0.6 * k), 104 * k);
      // a bronze lamp on a chain, swaying a little
      const lx = X + (bay / 2) * k + Math.sin(time * 0.9 + i) * 1.5 * k;
      ctx.strokeStyle = 'rgba(160, 120, 70, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X + (bay / 2) * k, 0);
      ctx.lineTo(lx, groundY - 70 * k);
      ctx.stroke();
      ctx.fillStyle = '#6a4a26';
      ctx.beginPath();
      ctx.ellipse(lx, groundY - 69 * k, 4 * k, 1.6 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      fire(r, lx, groundY - 70 * k, 1.6 * k, time, i);
    }
    // Woven frieze above
    ctx.fillStyle = '#1b130e';
    ctx.fillRect(0, groundY - 118 * k, w, 14 * k);
    ctx.fillStyle = 'rgba(222, 186, 110, 0.35)';
    for (let x = -((camX * k) % (10 * k)); x < w; x += 10 * k) {
      ctx.beginPath();
      ctx.moveTo(x, groundY - 106 * k);
      ctx.lineTo(x + 5 * k, groundY - 114 * k);
      ctx.lineTo(x + 10 * k, groundY - 106 * k);
      ctx.stroke();
    }
  } else {
    // The holy place: boards overlaid with gold (Exodus 26:29), a band of
    // embroidered curtain above with cherubim in blue, purple and scarlet
    // (26:1), and at the back the veil before the Most Holy (26:31).
    const board = 12 * k;
    const sheen = (time * 18) % (w + 200);
    for (let i = 0, x = -((camX * k) % board) - board; x < w; x += board, i++) {
      const g = ctx.createLinearGradient(x, 0, x + board, 0);
      g.addColorStop(0, '#4a3410');
      g.addColorStop(0.45, '#9a7228');
      g.addColorStop(0.55, '#b8903a');
      g.addColorStop(1, '#3a2a0c');
      ctx.fillStyle = g;
      ctx.fillRect(x, groundY - 104 * k, board - 1, 104 * k);
    }
    // A slow gleam passing along the gold
    const gl = ctx.createLinearGradient(sheen - 100, 0, sheen, 0);
    gl.addColorStop(0, 'rgba(255, 240, 190, 0)');
    gl.addColorStop(0.5, 'rgba(255, 240, 190, 0.16)');
    gl.addColorStop(1, 'rgba(255, 240, 190, 0)');
    ctx.fillStyle = gl;
    ctx.fillRect(sheen - 100, groundY - 104 * k, 100, 104 * k);
    // Embroidered band above: blue, purple, scarlet, with golden cherubim
    const bandTop = groundY - 136 * k;
    const bandH = 32 * k;
    const stripe = bandH / 3;
    ['#1f2f6a', '#4a2460', '#6a1a22'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, bandTop + i * stripe, w, stripe + 1);
    });
    ctx.strokeStyle = 'rgba(236, 200, 110, 0.7)';
    ctx.lineWidth = Math.max(1, 0.8 * k);
    const motif = 30 * k;
    for (let x = -((camX * k) % motif) - motif; x < w + motif; x += motif) {
      cherub(ctx, x + motif / 2, bandTop + bandH / 2, 5.5 * k);
    }
    ctx.fillStyle = 'rgba(236, 200, 110, 0.85)';
    ctx.fillRect(0, bandTop + bandH, w, Math.max(1.5, 1.4 * k));
    ctx.fillRect(0, bandTop - 2 * k, w, Math.max(1.5, 1.4 * k));
    // Above the band, the dark of the roof coverings
    ctx.fillStyle = '#07060a';
    ctx.fillRect(0, 0, w, bandTop - 2 * k);
    // The veil at the back (world x 118–176), glowing faintly at its edges
    const vx0 = (118 - camX) * k;
    const vx1 = (176 - camX) * k;
    if (vx1 > 0 && vx0 < w) {
      const halo = ctx.createRadialGradient((vx0 + vx1) / 2, groundY - 50 * k, 10 * k, (vx0 + vx1) / 2, groundY - 50 * k, 90 * k);
      halo.addColorStop(0, 'rgba(255, 236, 190, 0.18)');
      halo.addColorStop(1, 'rgba(255, 236, 190, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(vx0 - 60 * k, groundY - 150 * k, vx1 - vx0 + 120 * k, 150 * k);
      const folds = 8;
      for (let f = 0; f < folds; f++) {
        const fx = vx0 + ((vx1 - vx0) / folds) * f;
        ctx.fillStyle = ['#23347a', '#55286e', '#7a1e28'][f % 3];
        ctx.fillRect(fx, groundY - 132 * k, (vx1 - vx0) / folds + 0.5, 132 * k);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(fx + ((vx1 - vx0) / folds) * 0.7, groundY - 132 * k, ((vx1 - vx0) / folds) * 0.3, 132 * k);
      }
      ctx.strokeStyle = 'rgba(240, 210, 130, 0.85)';
      ctx.lineWidth = Math.max(1, 0.9 * k);
      cherub(ctx, (vx0 + vx1) / 2, groundY - 86 * k, 12 * k);
      cherub(ctx, (vx0 + vx1) / 2, groundY - 46 * k, 12 * k);
      ctx.strokeRect(vx0, groundY - 132 * k, vx1 - vx0, 132 * k);
      // Gold hooks along the top (Exodus 26:32)
      ctx.fillStyle = 'rgba(240, 210, 130, 0.9)';
      for (let x = vx0; x <= vx1; x += 6 * k) ctx.fillRect(x - 0.8 * k, groundY - 135 * k, 1.6 * k, 3 * k);
    }
  }
  // Warm light pooling on the floor line
  const pool = ctx.createLinearGradient(0, groundY - 40 * k, 0, groundY);
  pool.addColorStop(0, 'rgba(0,0,0,0)');
  pool.addColorStop(1, kind === 'feast' ? 'rgba(240, 160, 90, 0.06)' : 'rgba(255, 220, 140, 0.12)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, groundY - 40 * k, w, 40 * k);
  void time;
}

/** A cherub as embroidered: two wings raised over a small figure (outline only). */
function cherub(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.2);
  ctx.quadraticCurveTo(x - s * 0.9, y - s * 0.4, x - s * 1.4, y - s * 0.9);
  ctx.quadraticCurveTo(x - s * 1.0, y + s * 0.1, x - s * 0.3, y + s * 0.5);
  ctx.moveTo(x, y + s * 0.2);
  ctx.quadraticCurveTo(x + s * 0.9, y - s * 0.4, x + s * 1.4, y - s * 0.9);
  ctx.quadraticCurveTo(x + s * 1.0, y + s * 0.1, x + s * 0.3, y + s * 0.5);
  ctx.moveTo(x + s * 0.18, y - s * 0.05);
  ctx.arc(x, y - s * 0.05, s * 0.18, 0, Math.PI * 2);
  ctx.moveTo(x, y + s * 0.15);
  ctx.lineTo(x, y + s * 0.9);
  ctx.stroke();
}

function glow(r: Renderer, x: number, y: number, radius: number, color: string) {
  const { ctx } = r;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function flame(r: Renderer, x: number, y: number, size: number, time: number, seed: number) {
  const { ctx } = r;
  const f = 0.85 + 0.15 * Math.sin(time * 11 + seed) + 0.08 * Math.sin(time * 23 + seed * 2);
  glow(r, x, y, size * 9 * f, `rgba(255, 170, 80, ${0.22 * f})`);
  ctx.fillStyle = `rgba(255, 196, 110, ${0.9 * f})`;
  ctx.beginPath();
  ctx.ellipse(x, y - size * 0.6 * f, size * 0.55, size * 1.2 * f, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
  ctx.beginPath();
  ctx.ellipse(x, y - size * 0.3, size * 0.25, size * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A cliff's height along it (u from 0 to 1): ledges and a crest, sloping smoothly down to the ground at both ends. */
export function cliffHeight(u: number) {
  const c = Math.max(0, Math.min(1, u));
  const base = 80 + Math.sin(c * 7 + 1) * 10 + Math.sin(c * 17) * 5 - Math.pow(Math.abs(c - 0.5) * 2, 3) * 40;
  const ease = (v: number) => {
    const x = Math.max(0, Math.min(1, v));
    return x * x * (3 - 2 * x);
  };
  return base * ease(c / 0.16) * ease((1 - c) / 0.16);
}

function drawProp(r: Renderer, p: Prop, time: number) {
  const { ctx, view } = r;
  const k = view.k;
  const X = (x: number) => r.sx(x);
  const Y = (h: number) => r.sy(h);
  ctx.save();
  switch (p.type) {
    case 'tent': {
      // A pitched tent of dark goat hair (Saul's: larger, banded, with a pennant)
      const w = (p.w ?? (p.royal ? 74 : 48)) * k;
      const hgt = (p.royal ? 46 : 30) * k;
      const tx = X(p.x);
      const ty = Y(0);
      const cloth = p.royal ? '#4a2a32' : mix('#2a2420', r.theme.skyHorizon, 0.08);
      ctx.fillStyle = cloth;
      ctx.beginPath();
      ctx.moveTo(tx - w / 2, ty);
      ctx.lineTo(tx - w * 0.38, ty - hgt * 0.72);
      ctx.lineTo(tx, ty - hgt);
      ctx.lineTo(tx + w * 0.38, ty - hgt * 0.72);
      ctx.lineTo(tx + w / 2, ty);
      ctx.closePath();
      ctx.fill();
      // Door flap, lit a little from within
      ctx.fillStyle = p.royal ? 'rgba(255, 170, 110, 0.28)' : 'rgba(255, 170, 110, 0.12)';
      ctx.beginPath();
      ctx.moveTo(tx - w * 0.1, ty);
      ctx.lineTo(tx, ty - hgt * 0.62);
      ctx.lineTo(tx + w * 0.1, ty);
      ctx.closePath();
      ctx.fill();
      // Guy ropes
      ctx.strokeStyle = 'rgba(200, 180, 150, 0.25)';
      ctx.lineWidth = Math.max(0.6, 0.5 * k);
      ctx.beginPath();
      ctx.moveTo(tx - w * 0.38, ty - hgt * 0.72);
      ctx.lineTo(tx - w * 0.68, ty);
      ctx.moveTo(tx + w * 0.38, ty - hgt * 0.72);
      ctx.lineTo(tx + w * 0.68, ty);
      ctx.stroke();
      if (p.royal) {
        ctx.strokeStyle = 'rgba(226, 115, 79, 0.75)';
        ctx.lineWidth = Math.max(1, 1.4 * k);
        for (const f of [0.3, 0.55]) {
          ctx.beginPath();
          ctx.moveTo(tx - w * 0.5 * (1 - f) - w * 0.02, ty - hgt * f * 0.95);
          ctx.lineTo(tx + w * 0.5 * (1 - f) + w * 0.02, ty - hgt * f * 0.95);
          ctx.stroke();
        }
        ctx.strokeStyle = '#2a1a10';
        ctx.lineWidth = Math.max(1, 1 * k);
        ctx.beginPath();
        ctx.moveTo(tx, ty - hgt);
        ctx.lineTo(tx, ty - hgt - 16 * k);
        ctx.stroke();
        ctx.fillStyle = '#e2734f';
        ctx.beginPath();
        ctx.moveTo(tx, ty - hgt - 16 * k);
        ctx.lineTo(tx + 12 * k, ty - hgt - 12 * k + Math.sin(time * 3) * 1.2 * k);
        ctx.lineTo(tx, ty - hgt - 8 * k);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'gear': {
      // A soldier's kit lying on the ground
      const gx = X(p.x);
      const gy = Y(0);
      const metal = 'rgba(150, 160, 170, 0.75)';
      const leather = '#3a2a1e';
      const kind = p.seed % 5;
      ctx.lineWidth = Math.max(1, 0.8 * k);
      if (kind === 0) {
        // Bronze helmet with a crest
        ctx.fillStyle = metal;
        ctx.beginPath();
        ctx.arc(gx, gy - 1 * k, 4.2 * k, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(gx - 5 * k, gy - 1.4 * k, 10 * k, 1.4 * k);
      } else if (kind === 1) {
        // Round shield, leaning
        ctx.fillStyle = leather;
        ctx.beginPath();
        ctx.ellipse(gx, gy - 5 * k, 3 * k, 6 * k, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = metal;
        ctx.beginPath();
        ctx.arc(gx + 0.5 * k, gy - 5 * k, 1.3 * k, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 2) {
        // Unstrung bow and a quiver of arrows
        ctx.strokeStyle = '#5a4430';
        ctx.beginPath();
        ctx.moveTo(gx - 9 * k, gy - 0.6 * k);
        ctx.quadraticCurveTo(gx, gy - 4 * k, gx + 9 * k, gy - 0.6 * k);
        ctx.stroke();
        ctx.fillStyle = leather;
        ctx.save();
        ctx.translate(gx + 12 * k, gy - 1 * k);
        ctx.rotate(-1.2);
        ctx.fillRect(0, -1.6 * k, 10 * k, 3.2 * k);
        ctx.strokeStyle = 'rgba(220, 200, 160, 0.7)';
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(10 * k, (i - 1) * k);
          ctx.lineTo(14 * k, (i - 1) * 1.4 * k);
          ctx.stroke();
        }
        ctx.restore();
      } else if (kind === 3) {
        // Scale armour laid flat
        ctx.fillStyle = metal;
        ctx.fillRect(gx - 6 * k, gy - 2.6 * k, 12 * k, 2.6 * k);
        ctx.strokeStyle = 'rgba(40, 40, 50, 0.6)';
        for (let i = -5; i <= 5; i += 2.5) {
          ctx.beginPath();
          ctx.moveTo(gx + i * k, gy - 2.6 * k);
          ctx.lineTo(gx + i * k, gy);
          ctx.stroke();
        }
      } else {
        // A water skin and a sword in its sheath
        ctx.fillStyle = '#4a3424';
        ctx.beginPath();
        ctx.ellipse(gx, gy - 2.2 * k, 4 * k, 2.4 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = metal;
        ctx.beginPath();
        ctx.moveTo(gx + 6 * k, gy - 0.6 * k);
        ctx.lineTo(gx + 18 * k, gy - 1.6 * k);
        ctx.stroke();
      }
      break;
    }
    case 'goats': {
      for (const [i, gx] of p.xs.entries()) {
        const h = p.cliff ? cliffHeight((gx - p.cliff.x0) / (p.cliff.x1 - p.cliff.x0)) : 0;
        ibex(ctx, X(gx), Y(h), k * 1.4, time + i * 1.7, i % 2 ? -1 : 1);
      }
      break;
    }
    case 'fireflies': {
      for (let i = 0; i < 18; i++) {
        const u = (i * 0.618 + p.seed * 0.13) % 1;
        const fx = p.x0 + (p.x1 - p.x0) * u + Math.sin(time * (0.4 + (i % 5) * 0.11) + i * 2.1) * 14;
        const fh = 10 + ((i * 29 + p.seed) % 40) + Math.sin(time * (0.6 + (i % 3) * 0.2) + i) * 6;
        const blink = Math.max(0, Math.sin(time * (1.3 + (i % 4) * 0.37) + i * 1.7));
        if (blink < 0.05) continue;
        glow(r, X(fx), Y(fh), 6 * k, `rgba(210, 255, 140, ${0.45 * blink})`);
        ctx.fillStyle = `rgba(236, 255, 180, ${0.95 * blink})`;
        ctx.beginPath();
        ctx.arc(X(fx), Y(fh), Math.max(0.8, 0.9 * k), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'spearStack': {
      const sx = X(p.x);
      const sy = Y(0);
      for (const lean of [-0.2, -0.07, 0.07, 0.2]) {
        ctx.save();
        ctx.translate(sx - lean * 34 * k, sy);
        ctx.rotate(lean);
        ctx.save();
        ctx.translate(0, -46 * k);
        ctx.rotate(-Math.PI / 2);
        drawSpear(ctx, 47, k, 0);
        ctx.restore();
        ctx.restore();
      }
      // Lashed where they cross
      ctx.strokeStyle = '#5a4430';
      ctx.lineWidth = Math.max(1, 1.2 * k);
      ctx.beginPath();
      ctx.moveTo(sx - 3 * k, sy - 36 * k);
      ctx.lineTo(sx + 3 * k, sy - 38 * k);
      ctx.stroke();
      break;
    }
    case 'shields': {
      // A log, and round leather shields with bronze bosses leaning on it
      const sy = Y(0);
      ctx.fillStyle = '#2e2218';
      ctx.fillRect(X(p.x - 6), sy - 5 * k, (p.n * 13 + 12) * k, 5 * k);
      for (let i = 0; i < p.n; i++) {
        const cx = X(p.x + i * 13);
        ctx.fillStyle = i % 2 ? '#5a3a24' : '#4a3020';
        ctx.beginPath();
        ctx.ellipse(cx, sy - 7 * k, 5.4 * k, 7 * k, -0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(200, 160, 90, 0.7)';
        ctx.lineWidth = Math.max(0.8, 0.8 * k);
        ctx.stroke();
        ctx.fillStyle = 'rgba(214, 170, 96, 0.9)';
        ctx.beginPath();
        ctx.arc(cx, sy - 7 * k, 1.6 * k, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'bedroll': {
      const bx = X(p.x);
      const by = Y(0);
      ctx.fillStyle = '#4a3a30';
      ctx.beginPath();
      ctx.ellipse(bx, by - 1.6 * k, 12 * k, 2.2 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6a4a3a';
      ctx.beginPath();
      ctx.ellipse(bx - 10 * k, by - 2.6 * k, 3 * k, 2.6 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 190, 140, 0.4)';
      ctx.lineWidth = Math.max(0.6, 0.5 * k);
      ctx.beginPath();
      ctx.moveTo(bx - 4 * k, by - 3.6 * k);
      ctx.lineTo(bx - 4 * k, by);
      ctx.moveTo(bx + 4 * k, by - 3.6 * k);
      ctx.lineTo(bx + 4 * k, by);
      ctx.stroke();
      break;
    }
    case 'pot': {
      const px = X(p.x);
      const py = Y(0);
      ctx.fillStyle = '#3a3430';
      for (const dx of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.ellipse(px + dx * k, py - 1.4 * k, 2.2 * k, 1.6 * k, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7a4a30';
      ctx.beginPath();
      ctx.ellipse(px, py - 7 * k, 6 * k, 4.6 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(px - 3.4 * k, py - 12.4 * k, 6.8 * k, 2.4 * k);
      // Steam
      for (let i = 0; i < 3; i++) {
        const q = (time * 0.4 + i / 3) % 1;
        ctx.strokeStyle = `rgba(230, 230, 230, ${0.25 * (1 - q)})`;
        ctx.lineWidth = Math.max(1, 1.2 * k);
        ctx.beginPath();
        ctx.moveTo(px + Math.sin(q * 6 + i) * 2 * k, py - (13 + q * 18) * k);
        ctx.lineTo(px + Math.sin(q * 6 + i + 1) * 2 * k, py - (16 + q * 18) * k);
        ctx.stroke();
      }
      glow(r, px, py - 2 * k, 14 * k, 'rgba(255, 120, 60, 0.35)');
      break;
    }
    case 'standingSpear': {
      // A soldier's spear stuck upright in the ground: the same shape as Saul's, a little shorter
      const sx = X(p.x);
      const sy = Y(0);
      ctx.save();
      ctx.translate(sx + 2 * k, sy - 46 * k);
      ctx.rotate(-Math.PI / 2 + 0.05);
      drawSpear(ctx, 47, k, Math.sin(time * 2 + p.x) * 0.5);
      ctx.restore();
      break;
    }
    case 'royalSpear': {
      // Saul's spear (26:7): taller, a broad bronze head and a red tassel, stuck in the ground
      const sx = X(p.x);
      const sy = Y(0);
      const lean = p.lean ?? -0.06;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(lean);
      ctx.save();
      ctx.translate(0, -66 * k);
      ctx.rotate(-Math.PI / 2);
      drawSpear(ctx, 68, k, Math.sin(time * 2) * 0.6);
      ctx.restore();
      glow(r, 0, -60 * k, 10 * k, 'rgba(238, 136, 98, 0.35)');
      ctx.restore();
      break;
    }
    case 'farFires': {
      // Campfires dotted over the far slopes
      for (let i = 0; i < 14; i++) {
        const fx = p.x0 + ((p.x1 - p.x0) * ((i * 0.618 + p.seed * 0.17) % 1));
        const fh = 8 + ((i * 37 + p.seed) % 9) * 4;
        const flick = 0.75 + 0.25 * Math.sin(time * (5 + (i % 3)) + i);
        glow(r, X(fx), Y(fh), (5 + (i % 3) * 2) * k, `rgba(255, 150, 70, ${0.35 * flick})`);
        ctx.fillStyle = `rgba(255, 200, 120, ${0.8 * flick})`;
        ctx.fillRect(X(fx) - 0.8 * k, Y(fh) - 0.8 * k, 1.6 * k, 1.6 * k);
      }
      break;
    }
    case 'jug': {
      // The jug of water by Saul's head (26:11)
      drawJug(ctx, X(p.x), Y(0), k * 1.15);
      break;
    }
    case 'fold': {
      // A ring of piled fieldstones, waist-high, with a gap for a gate.
      ctx.fillStyle = mix('#5a4c3c', r.theme.skyHorizon, 0.12);
      for (let i = 0; i < 26; i++) {
        if (i > 10 && i < 14) continue;
        const sx = p.x - 60 + i * 4.8;
        const hh = 9 + Math.sin(i * 2.3) * 2.5;
        ctx.beginPath();
        ctx.ellipse(X(sx), Y(hh * 0.5), 3.4 * k, hh * 0.55 * k, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'opening': {
      // Daylight through the mouth of the cave, spilling in along the floor.
      const ox = X(p.x);
      glow(r, ox, Y(30), 120 * k, 'rgba(255, 236, 196, 0.16)');
      ctx.fillStyle = 'rgba(250, 236, 206, 0.85)';
      ctx.beginPath();
      ctx.moveTo(ox - 26 * k, Y(0));
      ctx.quadraticCurveTo(ox - 30 * k, Y(62), ox, Y(72));
      ctx.quadraticCurveTo(ox + 30 * k, Y(62), ox + 26 * k, Y(0));
      ctx.closePath();
      ctx.fill();
      const floor = ctx.createLinearGradient(ox, 0, ox - 220 * k, 0);
      floor.addColorStop(0, 'rgba(255, 230, 190, 0.22)');
      floor.addColorStop(1, 'rgba(255, 230, 190, 0)');
      ctx.fillStyle = floor;
      ctx.fillRect(ox - 220 * k, Y(4), 220 * k, 6 * k);
      break;
    }
    case 'robe': {
      if (!p.show) break;
      // The hem of Saul's robe spread on the floor behind him; a notch where the corner was cut.
      const rx = X(p.x);
      ctx.fillStyle = 'rgba(150, 70, 56, 0.9)';
      ctx.beginPath();
      ctx.moveTo(rx - 16 * k, Y(1));
      ctx.lineTo(rx + 6 * k, Y(1));
      ctx.lineTo(rx + 2 * k, Y(9));
      ctx.lineTo(rx - 10 * k, Y(10));
      if (p.cut) {
        ctx.lineTo(rx - 12 * k, Y(5));
        ctx.lineTo(rx - 16 * k, Y(5));
      } else ctx.lineTo(rx - 20 * k, Y(4));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(238, 136, 98, 0.6)';
      ctx.lineWidth = Math.max(1, 0.7 * k);
      ctx.stroke();
      break;
    }
    case 'torch': {
      ctx.strokeStyle = '#2a2018';
      ctx.lineWidth = Math.max(1.5, 1.6 * k);
      ctx.beginPath();
      ctx.moveTo(X(p.x), Y(p.h - 10));
      ctx.lineTo(X(p.x), Y(p.h));
      ctx.stroke();
      flame(r, X(p.x), Y(p.h + 1), 2.6 * k, time, p.x);
      break;
    }
    case 'table': {
      // A low table spread with bread and cups
      ctx.fillStyle = '#231a14';
      ctx.fillRect(X(p.x), Y(9), p.w * k, 2.2 * k);
      ctx.fillRect(X(p.x + 3), Y(9), 2 * k, 9 * k);
      ctx.fillRect(X(p.x + p.w - 5), Y(9), 2 * k, 9 * k);
      ctx.fillStyle = 'rgba(240, 180, 110, 0.35)';
      ctx.fillRect(X(p.x), Y(9), p.w * k, Math.max(1, 0.6 * k));
      for (let i = 8; i < p.w - 6; i += 14) {
        ctx.fillStyle = 'rgba(214, 180, 120, 0.7)';
        ctx.beginPath();
        ctx.ellipse(X(p.x + i), Y(11), 3 * k, 1.5 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(200, 150, 90, 0.6)';
        ctx.fillRect(X(p.x + i + 5), Y(14), 1.6 * k, 3 * k);
      }
      break;
    }
    case 'emptySeat': {
      // David's place, empty (1 Samuel 20:25)
      ctx.strokeStyle = `rgba(165, 222, 238, ${0.35 + 0.4 * p.glow})`;
      ctx.lineWidth = Math.max(1, 0.8 * k);
      ctx.setLineDash([2 * k, 2 * k]);
      ctx.beginPath();
      ctx.ellipse(X(p.x), Y(2), 8 * k, 2.4 * k, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (p.glow > 0) glow(r, X(p.x), Y(4), 20 * k, `rgba(165, 222, 238, ${0.12 * p.glow})`);
      break;
    }
    case 'stone': {
      // The stone Ezel (1 Samuel 20:19)
      const cx = X(p.x);
      const cy = Y(0);
      ctx.fillStyle = '#12161a';
      ctx.beginPath();
      // Set into the ground (it runs below the ground line), so no feet show beneath it
      // A great stone, big enough to hide a crouching man whole
      ctx.moveTo(cx - 38 * k, cy + 4 * k);
      ctx.lineTo(cx - 37 * k, cy - 2 * k);
      ctx.quadraticCurveTo(cx - 40 * k, cy - 30 * k, cx - 13 * k, cy - 43 * k);
      ctx.quadraticCurveTo(cx + 10 * k, cy - 51 * k, cx + 30 * k, cy - 30 * k);
      ctx.quadraticCurveTo(cx + 41 * k, cy - 11 * k, cx + 38 * k, cy - 2 * k);
      ctx.lineTo(cx + 39 * k, cy + 4 * k);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(200, 210, 214, 0.28)';
      ctx.lineWidth = Math.max(1, 0.8 * k);
      ctx.stroke();
      break;
    }
    case 'arrow': {
      // David's arrows burn (r.drawArrow); Jonathan's signal arrows (level 2) are plain
      if (p.fire) {
        ctx.restore();
        r.drawArrow(p.x, p.h, p.rot, true, time);
        return;
      }
      ctx.translate(X(p.x), Y(p.h));
      ctx.rotate(p.rot);
      ctx.strokeStyle = 'rgba(230, 210, 170, 0.95)';
      ctx.lineWidth = Math.max(1, 0.8 * k);
      ctx.beginPath();
      ctx.moveTo(-12 * k, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = 'rgba(236, 204, 128, 1)';
      ctx.beginPath();
      ctx.moveTo(2.5 * k, 0);
      ctx.lineTo(-0.5 * k, -1.3 * k);
      ctx.lineTo(-0.5 * k, 1.3 * k);
      ctx.fill();
      break;
    }
    case 'javelin':
      ctx.restore();
      r.drawJavelin(p.x, p.h, p.stuck, p.rot !== undefined ? { rot: p.rot } : undefined);
      return;
    case 'drops': {
      // Tears or spittle: small drops falling from a face
      ctx.fillStyle = p.color;
      if (p.tear) {
        // Tears: small drops, rounded below and pointed above, falling slowly and fading
        for (let i = 0; i < 2; i++) {
          const q = (p.t * 0.38 + i / 2) % 1;
          const dx = X(p.x + i * 0.9);
          const dy = Y(p.h - q * 9);
          const r0 = Math.max(0.7, 0.55 * k);
          ctx.globalAlpha = Math.min(1, (1 - q) * 1.4) * (q < 0.08 ? q / 0.08 : 1);
          ctx.beginPath();
          ctx.moveTo(dx, dy - r0 * 2.6);
          ctx.quadraticCurveTo(dx + r0 * 1.05, dy - r0 * 0.6, dx + r0, dy);
          ctx.arc(dx, dy, r0, 0, Math.PI);
          ctx.quadraticCurveTo(dx - r0 * 1.05, dy - r0 * 0.6, dx, dy - r0 * 2.6);
          ctx.fill();
        }
        break;
      }
      for (let i = 0; i < 3; i++) {
        const q = (p.t * 0.9 + i / 3) % 1;
        ctx.globalAlpha = 1 - q;
        ctx.beginPath();
        ctx.arc(X(p.x + i * 0.8), Y(p.h - q * 14), Math.max(0.8, 0.9 * k), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'sanctuary': {
      // The house of God at Nob, seen from outside: raised on a stepped stone platform, three
      // tiers rising one behind another, each with a gold cornice; pillars along the lowest,
      // high windows in the second, and the linen of blue, purple and scarlet on the highest.
      // The door is at the left end, hung with a curtain of the same colours; lamps glow through.
      const x0 = X(p.x);
      const W = 210;
      const day = r.theme.day ?? 0;
      const stone = mix('#1d1f23', r.theme.skyHorizon, day * 0.22);
      const stoneLit = mix('#2a2a2c', r.theme.skyHorizon, 0.12 + day * 0.25);
      const goldBand = (gx: number, gy: number, gw: number, gh: number) => {
        const g = ctx.createLinearGradient(0, gy, 0, gy + gh);
        g.addColorStop(0, '#f6dc8e');
        g.addColorStop(1, '#8a6014');
        ctx.fillStyle = g;
        ctx.fillRect(gx, gy, gw, gh);
      };
      const courses = (cx: number, cw: number, h0: number, h1: number) => {
        ctx.strokeStyle = 'rgba(240, 214, 160, 0.08)';
        ctx.lineWidth = 1;
        for (let h = h0 + 8; h < h1; h += 8) {
          ctx.beginPath();
          ctx.moveTo(cx, Y(h));
          ctx.lineTo(cx + cw, Y(h));
          ctx.stroke();
        }
      };
      glow(r, x0 + (W / 2) * k, Y(70), 150 * k, 'rgba(255, 220, 140, 0.13)');
      // Tier 3, the highest and narrowest: the holy place, its roof hung with the coloured linen
      const t3x = x0 + 78 * k;
      const t3w = 96 * k;
      ctx.fillStyle = stone;
      ctx.fillRect(t3x, Y(104), t3w, Y(0) - Y(104));
      courses(t3x, t3w, 76, 104);
      ['#23347a', '#55286e', '#7a1e28', '#e8e2d2'].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(t3x + (6 + i * 22) * k, Y(100), 18 * k, 10 * k);
      });
      goldBand(t3x - 3 * k, Y(108), t3w + 6 * k, 4 * k);
      // Horns at the corners of the top cornice
      ctx.fillStyle = '#e8c56c';
      for (const cx of [t3x - 3 * k, t3x + t3w + 1 * k]) {
        ctx.beginPath();
        ctx.moveTo(cx, Y(108));
        ctx.lineTo(cx + 2 * k, Y(108));
        ctx.lineTo(cx + 1 * k, Y(113));
        ctx.closePath();
        ctx.fill();
      }
      // Tier 2: set back from the front, with the high windows
      const t2x = x0 + 44 * k;
      const t2w = 160 * k;
      ctx.fillStyle = stoneLit;
      ctx.fillRect(t2x, Y(80), t2w, Y(0) - Y(80));
      courses(t2x, t2w, 52, 80);
      for (const wx of [70, 98, 126, 154, 182]) {
        const wxx = x0 + (wx - 6) * k;
        ctx.fillStyle = 'rgba(255, 200, 130, 0.38)';
        ctx.beginPath();
        ctx.moveTo(wxx, Y(58));
        ctx.lineTo(wxx, Y(68));
        ctx.arc(wxx + 6 * k, Y(68), 6 * k, Math.PI, 0);
        ctx.lineTo(wxx + 12 * k, Y(58));
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(240, 214, 160, 0.35)';
        ctx.stroke();
      }
      goldBand(t2x - 3 * k, Y(84), t2w + 6 * k, 4 * k);
      // Tier 1: the long front house, its door at the left end
      ctx.fillStyle = stone;
      ctx.fillRect(x0, Y(54), W * k, Y(0) - Y(54));
      courses(x0, W * k, 6, 54);
      goldBand(x0 - 4 * k, Y(59), (W + 8) * k, 5 * k);
      ctx.fillStyle = 'rgba(255, 236, 180, 0.35)';
      ctx.fillRect(x0 - 4 * k, Y(59), (W + 8) * k, Math.max(1, 0.8 * k));
      // Pillars with capitals along the front
      for (let px = 48; px <= W - 8; px += 24) {
        const pxx = x0 + px * k;
        const g = ctx.createLinearGradient(pxx, 0, pxx + 5 * k, 0);
        g.addColorStop(0, '#b48a34');
        g.addColorStop(0.5, '#f0d488');
        g.addColorStop(1, '#7a5512');
        ctx.fillStyle = g;
        ctx.fillRect(pxx, Y(51), 4 * k, Y(4) - Y(51));
        ctx.fillRect(pxx - 1.5 * k, Y(54), 7 * k, 3 * k);
      }
      // The stepped platform it stands on
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = mix('#2c2a28', r.theme.skyHorizon, 0.1 + day * 0.2 + i * 0.04);
        const ext = (3 - i) * 5 * k;
        ctx.fillRect(x0 - ext - 6 * k, Y(4 - i * 1.4), W * k + ext * 2 + 12 * k, Y(0) - Y(4 - i * 1.4) + 1);
        ctx.fillStyle = 'rgba(240, 214, 160, 0.16)';
        ctx.fillRect(x0 - ext - 6 * k, Y(4 - i * 1.4), W * k + ext * 2 + 12 * k, Math.max(1, 0.6 * k));
      }
      // The door at the left end
      const dx = x0 + 10 * k;
      ctx.fillStyle = '#0a0a0c';
      ctx.fillRect(dx, Y(40), 24 * k, 36 * k);
      glow(r, dx + 12 * k, Y(20), 34 * k, 'rgba(240, 200, 130, 0.18)');
      const sway = Math.sin(time * 1.3) * 1.2 * k;
      const stripes = ['rgba(60, 80, 150, 0.8)', 'rgba(110, 60, 130, 0.85)', 'rgba(150, 50, 50, 0.8)'];
      stripes.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(dx + i * 3 * k, Y(40));
        ctx.lineTo(dx + (i + 1) * 3 * k, Y(40));
        ctx.lineTo(dx + (i + 1) * 3 * k + sway, Y(4));
        ctx.lineTo(dx + i * 3 * k + sway, Y(4));
        ctx.fill();
      });
      ctx.strokeStyle = 'rgba(214, 180, 90, 0.7)';
      ctx.lineWidth = Math.max(1, 1.2 * k);
      ctx.strokeRect(dx, Y(40), 24 * k, 36 * k);
      // A lintel over the door
      goldBand(dx - 3 * k, Y(43), 30 * k, 3 * k);
      break;
    }
    case 'showbread': {
      // The table overlaid with gold, with its crown (Exodus 25:23–24), and
      // twelve loaves in two rows (Leviticus 24:5–6)
      const x0 = X(p.x);
      const g = ctx.createLinearGradient(0, Y(16), 0, Y(0));
      g.addColorStop(0, '#f3d68a');
      g.addColorStop(0.3, '#c9a24a');
      g.addColorStop(1, '#6a4a14');
      ctx.fillStyle = g;
      ctx.fillRect(x0 - 16 * k, Y(15), 32 * k, 3 * k);
      ctx.fillRect(x0 - 14 * k, Y(15), 2.2 * k, 15 * k);
      ctx.fillRect(x0 + 11.8 * k, Y(15), 2.2 * k, 15 * k);
      ctx.fillRect(x0 - 14 * k, Y(6), 28 * k, 1.4 * k);
      // the crown molding
      ctx.fillStyle = '#f3d68a';
      for (let i = -15; i <= 15; i += 3) ctx.fillRect(x0 + i * k, Y(17), 1.2 * k, 2 * k);
      glow(r, x0, Y(14), 34 * k, 'rgba(255, 220, 140, 0.16)');
      const per = Math.ceil(p.loaves / 2);
      for (let st = 0; st < 2; st++) {
        for (let i = 0; i < per && st * per + i < p.loaves; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(214, 170, 110, 0.95)' : 'rgba(236, 200, 140, 0.95)';
          ctx.beginPath();
          ctx.ellipse(x0 + (st ? 6.5 : -6.5) * k, Y(18.6 + i * 1.9), 4.6 * k, 1.2 * k, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'lampstand': {
      // The golden lampstand: shaft, six branches, almond cups, seven lamps (Exodus 25:31–37)
      const x0 = X(p.x);
      glow(r, x0, Y(40), 80 * k, 'rgba(255, 200, 110, 0.22)');
      const gold = ctx.createLinearGradient(x0 - 22 * k, 0, x0 + 22 * k, 0);
      gold.addColorStop(0, '#8a6014');
      gold.addColorStop(0.5, '#f6dc8e');
      gold.addColorStop(1, '#8a6014');
      ctx.strokeStyle = gold;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.5, 2 * k);
      ctx.beginPath();
      ctx.moveTo(x0, Y(2));
      ctx.lineTo(x0, Y(42));
      for (const d of [7, 14, 21]) {
        ctx.moveTo(x0 - d * k, Y(42));
        ctx.quadraticCurveTo(x0 - d * k, Y(24 - d * 0.25), x0, Y(20));
        ctx.moveTo(x0 + d * k, Y(42));
        ctx.quadraticCurveTo(x0 + d * k, Y(24 - d * 0.25), x0, Y(20));
      }
      ctx.stroke();
      // base and almond knobs
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.moveTo(x0 - 9 * k, Y(0));
      ctx.lineTo(x0 + 9 * k, Y(0));
      ctx.lineTo(x0 + 3 * k, Y(5));
      ctx.lineTo(x0 - 3 * k, Y(5));
      ctx.fill();
      for (const hh of [12, 26, 34]) {
        ctx.beginPath();
        ctx.ellipse(x0, Y(hh), 1.8 * k, 1.2 * k, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const d of [-21, -14, -7, 0, 7, 14, 21]) {
        ctx.beginPath();
        ctx.ellipse(x0 + d * k, Y(43), 2 * k, 1 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        flame(r, x0 + d * k, Y(44.5), 1.6 * k, time, d);
      }
      break;
    }
    case 'incense': {
      // The golden altar of incense before the veil, smoke rising (Exodus 30:1–7)
      const x0 = X(p.x);
      const g = ctx.createLinearGradient(x0 - 6 * k, 0, x0 + 6 * k, 0);
      g.addColorStop(0, '#7a5414');
      g.addColorStop(0.5, '#f0cf7a');
      g.addColorStop(1, '#7a5414');
      ctx.fillStyle = g;
      ctx.fillRect(x0 - 6 * k, Y(20), 12 * k, 20 * k);
      for (const hx of [-6, 4.4]) ctx.fillRect(x0 + hx * k, Y(23), 1.6 * k, 3 * k);
      ctx.fillStyle = '#f3d68a';
      ctx.fillRect(x0 - 7 * k, Y(20), 14 * k, 1.4 * k);
      for (let i = 0; i < 8; i++) {
        const q = (time * 0.2 + i / 8) % 1;
        ctx.globalAlpha = (1 - q) * 0.4;
        ctx.fillStyle = '#efe8dc';
        ctx.beginPath();
        ctx.arc(x0 + Math.sin(q * 6 + time + i) * 4 * k, Y(22 + q * 70), (1.2 + q * 6) * k, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      glow(r, x0, Y(22), 26 * k, 'rgba(255, 200, 120, 0.2)');
      break;
    }
    case 'ephod': {
      // The ephod hangs on the wall; behind it, Goliath's sword wrapped in a cloth (1 Samuel 21:9)
      const x0 = X(p.x);
      if (p.sword) {
        ctx.save();
        ctx.translate(x0 + 7 * k, Y(34));
        ctx.rotate(0.35);
        ctx.fillStyle = 'rgba(200, 194, 180, 0.75)';
        ctx.fillRect(-1.8 * k, -16 * k, 3.6 * k, 30 * k);
        ctx.restore();
      }
      ctx.fillStyle = '#2a2a5a';
      ctx.beginPath();
      ctx.moveTo(x0 - 8 * k, Y(46));
      ctx.lineTo(x0 + 8 * k, Y(46));
      ctx.lineTo(x0 + 10 * k, Y(22));
      ctx.lineTo(x0 - 10 * k, Y(22));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(214, 180, 90, 0.8)';
      ctx.lineWidth = Math.max(1, 0.8 * k);
      ctx.stroke();
      // Twelve stones in four rows, set in gold (Exodus 28:17–21); onyx on the shoulders
      const stones = ['#c23a3a', '#e0c040', '#3aa06a', '#2f7fd0', '#6a3ab0', '#e0e0e8', '#d07a2a', '#40b0b0', '#8a3a70', '#3a60c0', '#a0d040', '#e080a0'];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        ctx.fillStyle = stones[i * 3 + j];
        ctx.fillRect(x0 + (-4.2 + j * 3) * k, Y(42 - i * 3), 2.2 * k, 2.2 * k);
      }
      ctx.fillStyle = '#1a2a2a';
      ctx.strokeStyle = 'rgba(240, 210, 130, 0.9)';
      for (const sx of [-7, 7]) {
        ctx.beginPath();
        ctx.arc(x0 + sx * k, Y(47), 1.8 * k, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'window': {
      // A small high window; Doeg's face in it, watching (1 Samuel 21:7)
      const x0 = X(p.x);
      const y0 = Y(p.h);
      ctx.fillStyle = '#1c2432';
      ctx.fillRect(x0 - 9 * k, y0 - 11 * k, 18 * k, 13 * k);
      ctx.strokeStyle = 'rgba(236, 220, 170, 0.25)';
      ctx.lineWidth = Math.max(1, 0.8 * k);
      ctx.strokeRect(x0 - 9 * k, y0 - 11 * k, 18 * k, 13 * k);
      if (p.face > 0) {
        ctx.globalAlpha = p.face;
        ctx.fillStyle = '#07090c';
        ctx.beginPath();
        ctx.arc(x0, y0 - 3 * k, 4.4 * k, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x0 - 6 * k, y0 + 0.5 * k, 12 * k, 2 * k);
        ctx.strokeStyle = 'rgba(196, 128, 176, 0.9)';
        ctx.lineWidth = Math.max(1, 0.9 * k);
        ctx.beginPath();
        ctx.arc(x0, y0 - 3 * k, 4.6 * k, Math.PI * 0.9, Math.PI * 2.1);
        ctx.stroke();
        // Eyes catching the lamplight
        ctx.fillStyle = 'rgba(255, 220, 180, 0.9)';
        ctx.fillRect(x0 + 0.5 * k, y0 - 3.5 * k, 1 * k, 0.8 * k);
        ctx.fillRect(x0 + 2.4 * k, y0 - 3.5 * k, 1 * k, 0.8 * k);
      }
      break;
    }
    case 'palace':
      ctx.restore();
      r.drawPalace(p.x, p.w, p.style, time);
      return;
    case 'throne': {
      // Saul's throne by the wall (1 Samuel 20:25): all of gold, high-backed with a rounded crest
      // set with stones, carved lions on the arms, a purple cushion and a golden footstool; a
      // soft gleam about it.
      const x0 = X(p.x);
      glow(r, x0 - 4 * k, Y(30), 46 * k, 'rgba(255, 210, 120, 0.16)');
      const gold = ctx.createLinearGradient(x0 - 14 * k, 0, x0 + 10 * k, 0);
      gold.addColorStop(0, '#8a6220');
      gold.addColorStop(0.35, '#f2cf72');
      gold.addColorStop(0.6, '#c99a3c');
      gold.addColorStop(1, '#7a5418');
      // The back, rounded at the top
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.moveTo(x0 - 13 * k, Y(9));
      ctx.lineTo(x0 - 13 * k, Y(44));
      ctx.quadraticCurveTo(x0 - 13 * k, Y(54), x0 - 7.5 * k, Y(54));
      ctx.quadraticCurveTo(x0 - 3 * k, Y(54), x0 - 3 * k, Y(44));
      ctx.lineTo(x0 - 3 * k, Y(9));
      ctx.closePath();
      ctx.fill();
      // An inset panel and stones along the crest
      ctx.strokeStyle = 'rgba(90, 60, 16, 0.7)';
      ctx.lineWidth = Math.max(0.7, 0.6 * k);
      ctx.strokeRect(x0 - 11 * k, Y(42), 6 * k, 30 * k);
      for (const [dx, h, c] of [[-10.6, 47, '#c0392b'], [-8, 50.5, '#2e7d9a'], [-5.4, 47, '#c0392b']] as const) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x0 + dx * k, Y(h), 1.1 * k, 0, Math.PI * 2);
        ctx.fill();
      }
      // The seat, the legs and the arm with its lion
      ctx.fillStyle = gold;
      ctx.fillRect(x0 - 13 * k, Y(11), 22 * k, 3.4 * k);
      ctx.fillRect(x0 - 12 * k, Y(8), 2.6 * k, 8 * k);
      ctx.fillRect(x0 + 5.6 * k, Y(8), 2.6 * k, 8 * k);
      ctx.fillRect(x0 + 6 * k, Y(19), 2.4 * k, 8 * k);
      ctx.beginPath();
      ctx.ellipse(x0 + 8.4 * k, Y(20.5), 2.6 * k, 2.2 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(90, 60, 16, 0.85)';
      ctx.beginPath();
      ctx.arc(x0 + 9.4 * k, Y(21), 0.6 * k, 0, Math.PI * 2);
      ctx.fill();
      // The cushion
      ctx.fillStyle = '#5a2a6e';
      ctx.beginPath();
      ctx.ellipse(x0 - 2 * k, Y(12.4), 10 * k, 2.2 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      // A highlight down the back, and the footstool
      ctx.fillStyle = 'rgba(255, 244, 200, 0.55)';
      ctx.fillRect(x0 - 9.6 * k, Y(52), Math.max(1, 0.8 * k), 40 * k);
      ctx.fillStyle = gold;
      ctx.fillRect(x0 + 9 * k, Y(3.4), 9 * k, 3.4 * k);
      break;
    }
    case 'hanging': {
      // A purple canopy over the king's end of the hall
      ctx.fillStyle = '#5a2a6e';
      ctx.beginPath();
      ctx.moveTo(X(p.x0), Y(84));
      ctx.lineTo(X(p.x1), Y(84));
      ctx.lineTo(X(p.x1), Y(74));
      ctx.quadraticCurveTo(X((p.x0 + p.x1) / 2), Y(62), X(p.x0), Y(74));
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(222, 186, 110, 0.8)';
      ctx.fillRect(X(p.x0), Y(84), (p.x1 - p.x0) * k, Math.max(1, 0.9 * k));
      break;
    }
    case 'windows': {
      // High windows in the sanctuary wall, morning light through them. Doeg's
      // head shows only where it is inside an opening: peeking round a frame,
      // then passing behind the others as he slips away (21:7).
      const WW = 22;
      const WH = 22;
      const WB = 80;
      for (const wx of p.xs) {
        ctx.fillStyle = '#c9b48a';
        ctx.globalAlpha = 0.28;
        ctx.fillRect(X(wx - WW / 2), Y(WB + WH), WW * k, WH * k);
        ctx.globalAlpha = 1;
        // shafts of light falling from each
        const g = ctx.createLinearGradient(0, Y(WB), 0, Y(0));
        g.addColorStop(0, 'rgba(236, 214, 160, 0.10)');
        g.addColorStop(1, 'rgba(236, 214, 160, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(X(wx - WW / 2), Y(WB));
        ctx.lineTo(X(wx + WW / 2), Y(WB));
        ctx.lineTo(X(wx + WW / 2 + 26), Y(0));
        ctx.lineTo(X(wx - WW / 2 + 26), Y(0));
        ctx.fill();
        ctx.strokeStyle = 'rgba(236, 220, 170, 0.4)';
        ctx.lineWidth = Math.max(1, 1.2 * k);
        ctx.strokeRect(X(wx - WW / 2), Y(WB + WH), WW * k, WH * k);
        // mullion
        ctx.beginPath();
        ctx.moveTo(X(wx), Y(WB + WH));
        ctx.lineTo(X(wx), Y(WB));
        ctx.stroke();
      }
      if (p.doeg && p.doeg.alpha > 0) {
        // Make him plain to see: the window he is in lights up behind him, and a slow pulse of
        // his colour glows round it
        const pulse = 0.5 + 0.5 * Math.sin(time * 4);
        const hx0 = X(p.doeg.x);
        const hy0 = Y(WB + 12);
        ctx.save();
        ctx.globalAlpha = p.doeg.alpha;
        glow(r, hx0, hy0, (26 + pulse * 6) * k, `rgba(214, 120, 190, ${0.32 + 0.22 * pulse})`);
        for (const wx of p.xs) {
          if (Math.abs(wx - p.doeg.x) > WW) continue;
          ctx.fillStyle = 'rgba(255, 236, 196, 0.75)';
          ctx.fillRect(X(wx - WW / 2) + 1, Y(WB + WH) + 1, WW * k - 2, WH * k - 2);
        }
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        for (const wx of p.xs) ctx.rect(X(wx - WW / 2) + 1, Y(WB + WH) + 1, WW * k - 2, WH * k - 2);
        ctx.clip();
        ctx.globalAlpha = p.doeg.alpha;
        const hx = X(p.doeg.x);
        const hy = Y(WB + 12);
        ctx.fillStyle = '#07090c';
        ctx.beginPath();
        ctx.arc(hx, hy, 6.5 * k, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(hx - 9 * k, hy + 5 * k, 18 * k, 20 * k);
        // hood
        ctx.beginPath();
        ctx.moveTo(hx - 8 * k, hy + 1 * k);
        ctx.quadraticCurveTo(hx - 1 * k, hy - 11 * k, hx + 7 * k, hy - 2 * k);
        ctx.lineTo(hx + 8 * k, hy + 12 * k);
        ctx.lineTo(hx - 9 * k, hy + 12 * k);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 140, 206, 1)';
        ctx.lineWidth = Math.max(1.4, 1.8 * k);
        ctx.shadowColor = 'rgba(226, 140, 206, 0.9)';
        ctx.shadowBlur = 8 * k;
        ctx.beginPath();
        ctx.arc(hx, hy, 6.9 * k, Math.PI * 0.85, Math.PI * 2.15);
        ctx.stroke();
        // eyes, watching, catching the light
        ctx.fillStyle = 'rgba(255, 236, 200, 1)';
        ctx.shadowColor = 'rgba(255, 220, 160, 1)';
        ctx.shadowBlur = 6 * k;
        ctx.fillRect(hx - 4 * k, hy - 1.2 * k, 2 * k, 1.3 * k);
        ctx.fillRect(hx - 0.6 * k, hy - 1.2 * k, 2 * k, 1.3 * k);
        ctx.shadowBlur = 0;
        ctx.restore();
        if (p.doeg.label > 0) {
          ctx.globalAlpha = p.doeg.label;
          label(r, p.doeg.x, WB + WH + 14, 'Doeg');
        }
      }
      break;
    }
    case 'market':
      ctx.restore();
      drawMarket(r, p.x0, p.x1, time);
      return;
    case 'crowd':
      ctx.restore();
      for (const c of p.people) crowdPerson(r, c.x, time, c.i, { moving: c.moving, dir: c.dir, arm: c.arm, scale: 0.78 });
      return;
    case 'impact': {
      // A flash at the point of the blow, a ring going out from it, and grit flying
      const z = p.size ?? 1;
      const q = Math.min(1, p.t / 0.6);
      const cx = X(p.x);
      const cy = Y(p.h);
      if (q < 0.35) {
        const f = 1 - q / 0.35;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 12 * z * k);
        g.addColorStop(0, `rgba(255, 246, 220, ${0.9 * f})`);
        g.addColorStop(1, 'rgba(255, 220, 160, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 12 * z * k, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = (1 - q) * 0.8;
      ctx.strokeStyle = 'rgba(255, 236, 200, 0.9)';
      ctx.lineWidth = Math.max(1, 0.8 * k);
      ctx.beginPath();
      ctx.arc(cx, cy, (2 + q * 13) * z * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1 - q;
      ctx.fillStyle = 'rgba(236, 226, 200, 0.95)';
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + hash(i) * 0.6;
        const d = (5 + hash(i + 7) * 8) * q * z;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d * k, cy - Math.sin(a) * d * k + q * q * 6 * k, (1.1 - q * 0.6) * k * Math.min(1.5, z), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'stage': {
      // Dressed stone blocks with a lit top edge, and two steps up at the side
      const x0 = X(p.x - p.w / 2);
      const x1 = X(p.x + p.w / 2);
      const top = Y(p.h);
      const base = Y(0);
      ctx.fillStyle = '#2a2621';
      ctx.fillRect(x0, top, x1 - x0, base - top);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = Math.max(1, 0.4 * k);
      for (let row = 1; row < 3; row++) {
        const y = top + ((base - top) * row) / 3;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
        for (let c = 0; c < 6; c++) {
          const x = x0 + ((x1 - x0) * (c + (row % 2) * 0.5)) / 6;
          ctx.beginPath();
          ctx.moveTo(x, y - (base - top) / 3);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(236, 214, 170, 0.5)';
      ctx.fillRect(x0, top, x1 - x0, Math.max(1, 0.8 * k));
      ctx.fillStyle = '#24211d';
      const st = (p.h / 3) * k;
      ctx.fillRect(x1, base - st, 6 * k, st);
      ctx.fillRect(x1, base - st * 2, 3 * k, st);
      break;
    }
    case 'altar': {
      // The altar of incense outside the sanctuary, a thread of smoke rising
      const x0 = X(p.x);
      ctx.fillStyle = '#2a2622';
      ctx.fillRect(x0 - 5 * k, Y(12), 10 * k, 12 * k);
      ctx.fillStyle = 'rgba(214, 180, 90, 0.7)';
      ctx.fillRect(x0 - 6 * k, Y(12), 12 * k, Math.max(1, 0.8 * k));
      for (let i = 0; i < 6; i++) {
        const q = (time * 0.22 + i / 6) % 1;
        ctx.globalAlpha = (1 - q) * 0.35;
        ctx.fillStyle = '#e8e2d6';
        ctx.beginPath();
        ctx.arc(x0 + Math.sin(q * 5 + time) * 3 * k + q * 6 * k, Y(13 + q * 40), (1 + q * 4) * k, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'cliff': {
      // Pale limestone cliff with ledges, and the dark mouth of the cave
      const day = r.theme.day ?? 0;
      const rock = mix('#6e6254', r.theme.skyHorizon, 0.15 + day * 0.1);
      const x0 = X(p.x0);
      const x1 = X(p.x1);
      ctx.fillStyle = rock;
      ctx.beginPath();
      ctx.moveTo(x0, Y(0));
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        const wx = p.x0 + (p.x1 - p.x0) * u;
        const hgt = cliffHeight(u);
        ctx.lineTo(X(wx), Y(hgt));
      }
      ctx.lineTo(x1, Y(0));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 230, 200, 0.12)';
      ctx.lineWidth = Math.max(1, 0.8 * k);
      for (const hh of [22, 41, 60]) {
        ctx.beginPath();
        ctx.moveTo(x0 + 10 * k, Y(hh + Math.sin(hh) * 3));
        ctx.lineTo(x1 - 10 * k, Y(hh - Math.cos(hh) * 3));
        ctx.stroke();
      }
      // The cave mouth (a bare rock has none)
      if (p.mouth === undefined) break;
      const mx = X(p.mouth);
      ctx.fillStyle = '#050403';
      ctx.beginPath();
      ctx.moveTo(mx - 16 * k, Y(0));
      ctx.quadraticCurveTo(mx - 19 * k, Y(38), mx, Y(46));
      ctx.quadraticCurveTo(mx + 19 * k, Y(38), mx + 16 * k, Y(0));
      ctx.closePath();
      ctx.fill();
      glow(r, mx, Y(12), 30 * k, `rgba(255, 170, 90, ${0.1 + (1 - day) * 0.12})`);
      break;
    }
    case 'water': {
      // Shallow, sunlit water over the ford; ripples move with the waders
      const x0 = X(p.x0);
      const x1 = X(p.x1);
      const top = Y(p.level);
      const bottom = Y(p.bed ?? -6);
      const g = ctx.createLinearGradient(0, top, 0, bottom);
      g.addColorStop(0, 'rgba(70, 150, 160, 0.78)');
      g.addColorStop(1, 'rgba(20, 60, 70, 0.92)');
      ctx.fillStyle = g;
      if (p.bank) {
        // Its edge lies along the bank: from where the slope meets the surface, down the slope to the bed
        const b = p.bank;
        const hAt = (u: number) => -b.depth * u * u * (3 - 2 * u);
        let u0 = 0;
        while (u0 < 1 && hAt(u0) > p.level) u0 += 0.01;
        const steps = 14;
        const open = b.toe > b.edge ? x1 : x0;
        ctx.beginPath();
        ctx.moveTo(X(b.edge + (b.toe - b.edge) * u0), top);
        ctx.lineTo(open, top);
        ctx.lineTo(open, bottom);
        ctx.lineTo(X(b.toe), bottom);
        for (let i = steps; i >= 0; i--) {
          const u = u0 + ((1 - u0) * i) / steps;
          ctx.lineTo(X(b.edge + (b.toe - b.edge) * u), Y(hAt(u)));
        }
        ctx.closePath();
        ctx.fill();
      } else ctx.fillRect(x0, top, x1 - x0, bottom - top);
      ctx.strokeStyle = 'rgba(255, 240, 210, 0.55)';
      ctx.lineWidth = Math.max(1, 0.8 * k);
      ctx.beginPath();
      for (let x = x0; x <= x1; x += 6) {
        const y = top + Math.sin(x * 0.05 + time * 2.4) * 0.8 * k;
        if (x === x0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 245, 220, 0.4)';
      for (let i = 0; i < 18; i++) {
        const gx = x0 + ((hash(i + 40) * (x1 - x0) + time * 14 * k) % Math.max(1, x1 - x0));
        ctx.fillRect(gx, top + (2 + hash(i + 41) * 6) * k, (2 + hash(i) * 5) * k, Math.max(1, 0.4 * k));
      }
      break;
    }
    case 'bank': {
      // The cut of the bank: the ground falls away down a slope to the river bed; behind the
      // waders it is dark water and wet earth, and the slope's lip catches the light.
      const dir = p.toe > p.edge ? 1 : -1;
      const steps = 12;
      // Wet earth of the bank face (the water, drawn in front, covers its lower part)
      ctx.fillStyle = mix(r.theme.ground, '#3a2a1a', 0.45);
      ctx.beginPath();
      ctx.moveTo(X(p.edge), Y(0));
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        const x = p.edge + (p.toe - p.edge) * u;
        ctx.lineTo(X(x), Y(-p.depth * u * u * (3 - 2 * u)));
      }
      ctx.lineTo(X(p.toe), Y(0) - 1);
      ctx.closePath();
      ctx.fill();
      // The slope face
      ctx.strokeStyle = r.theme.groundEdge;
      ctx.lineWidth = Math.max(1, 1.1 * k);
      ctx.beginPath();
      ctx.moveTo(X(p.edge - dir * 30), Y(0));
      ctx.lineTo(X(p.edge), Y(0));
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        ctx.lineTo(X(p.edge + (p.toe - p.edge) * u), Y(-p.depth * u * u * (3 - 2 * u)));
      }
      ctx.stroke();
      // Reeds at the water's edge
      ctx.strokeStyle = 'rgba(150, 170, 110, 0.6)';
      for (let i = 0; i < 7; i++) {
        const rx = X(p.edge + dir * (2 + i * 3));
        const ry = Y(-p.depth * 0.25 * (i / 7));
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + (i % 2 ? 1 : -1) * k, ry - (5 + (i % 3) * 2) * k);
        ctx.stroke();
      }
      break;
    }
    case 'lamp': {
      const x0 = X(p.x);
      const y0 = Y(p.h);
      ctx.fillStyle = '#5a3e22';
      ctx.beginPath();
      ctx.ellipse(x0, y0, 3.4 * k, 1.4 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      fire(r, x0 + 2 * k, y0 - 0.6 * k, 1.5 * k, time, p.x);
      glow(r, x0, y0, 70 * k, 'rgba(255, 170, 90, 0.12)');
      break;
    }
    case 'donkey':
      ctx.restore();
      r.drawDonkey(p.x, p.phase ?? 0, !!p.moving, p.facing ?? 1);
      return;
    case 'campfire': {
      const x0 = X(p.x);
      const y0 = Y(0);
      glow(r, x0, y0 - 10 * k, 110 * k, 'rgba(255, 150, 70, 0.22)');
      ctx.strokeStyle = '#2a1a10';
      ctx.lineWidth = Math.max(1.5, 2 * k);
      ctx.beginPath();
      ctx.moveTo(x0 - 8 * k, y0);
      ctx.lineTo(x0 + 6 * k, y0 - 4 * k);
      ctx.moveTo(x0 + 8 * k, y0);
      ctx.lineTo(x0 - 6 * k, y0 - 4 * k);
      ctx.stroke();
      fire(r, x0 - 2 * k, y0 - 3 * k, 3.4 * k, time, 1);
      fire(r, x0 + 3 * k, y0 - 2 * k, 2.6 * k, time, 2);
      for (let i = 0; i < 5; i++) {
        const q = (time * 0.6 + i / 5) % 1;
        ctx.fillStyle = `rgba(255, 200, 120, ${1 - q})`;
        ctx.fillRect(x0 + Math.sin(q * 9 + i) * 6 * k, y0 - (6 + q * 50) * k, 1.2 * k, 1.2 * k);
      }
      break;
    }
    case 'pebble': {
      ctx.fillStyle = '#d9d2c4';
      ctx.shadowColor = 'rgba(255, 240, 210, 0.8)';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(X(p.x), Y(p.h), Math.max(1.5, 1.6 * k), 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'waystone':
      ctx.restore();
      r.drawWaystone({ index: p.index, x: p.x, state: p.state } as unknown as Waystone, time);
      return;
    case 'beam': {
      if (p.amount <= 0) break;
      const x0 = X(p.x);
      const g = ctx.createLinearGradient(0, 0, 0, Y(0));
      g.addColorStop(0, `rgba(255, 244, 210, ${0.5 * p.amount})`);
      g.addColorStop(1, `rgba(255, 244, 210, ${0.08 * p.amount})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0 - 10 * k, 0);
      ctx.lineTo(x0 + 10 * k, 0);
      ctx.lineTo(x0 + 26 * k, Y(0));
      ctx.lineTo(x0 - 26 * k, Y(0));
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'citygate': {
      // Towers either side of a gateway; two doors swing shut (Keilah had "gates and bars", 23:7)
      const x0 = X(p.x);
      const day = r.theme.day ?? 0;
      const stone = mix('#3a3228', r.theme.skyHorizon, 0.1 + day * 0.15);
      ctx.fillStyle = stone;
      ctx.fillRect(x0 - 70 * k, Y(56), 50 * k, 56 * k);
      ctx.fillRect(x0 + 20 * k, Y(56), 50 * k, 56 * k);
      ctx.fillRect(x0 - 70 * k, Y(68), 20 * k, 12 * k);
      ctx.fillRect(x0 + 50 * k, Y(68), 20 * k, 12 * k);
      ctx.fillRect(x0 - 20 * k, Y(62), 40 * k, 14 * k);
      for (let bx = -70; bx < 70; bx += 7) ctx.fillRect(X(p.x + bx), Y(71), 3.5 * k, 3 * k);
      ctx.fillStyle = 'rgba(255, 230, 190, 0.18)';
      ctx.fillRect(x0 - 70 * k, Y(56), 140 * k, Math.max(1, 0.8 * k));
      // the opening, with daylight beyond
      ctx.fillStyle = 'rgba(255, 230, 180, 0.22)';
      ctx.fillRect(x0 - 20 * k, Y(48), 40 * k, 48 * k);
      // the doors
      const dw = 20 * p.shut;
      ctx.fillStyle = '#3a2616';
      ctx.fillRect(x0 - 20 * k, Y(48), dw * k, 48 * k);
      ctx.fillRect(x0 + (20 - dw) * k, Y(48), dw * k, 48 * k);
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x0 - 20 * k, Y(i * 12));
        ctx.lineTo(x0 - (20 - dw) * k, Y(i * 12));
        ctx.moveTo(x0 + (20 - dw) * k, Y(i * 12));
        ctx.lineTo(x0 + 20 * k, Y(i * 12));
        ctx.stroke();
      }
      if (p.shut >= 0.99) {
        // the bar across
        ctx.fillStyle = '#6a4a2a';
        ctx.fillRect(x0 - 22 * k, Y(26), 44 * k, 2.4 * k);
      }
      break;
    }
    case 'tree': {
      // A tamarisk: Saul sat under it at Gibeah, spear in hand (1 Samuel 22:6)
      const x0 = X(p.x);
      ctx.fillStyle = '#0c1014';
      ctx.fillRect(x0 - 2.4 * k, Y(40), 4.8 * k, 40 * k);
      for (const [dx, dy, rx, ry] of [
        [0, 52, 26, 12],
        [-18, 44, 16, 9],
        [18, 45, 17, 9],
        [-6, 60, 16, 8],
        [10, 58, 15, 8],
      ]) {
        ctx.beginPath();
        ctx.ellipse(x0 + dx * k, Y(dy), rx * k, ry * k, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(165, 222, 238, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x0, Y(52), 26 * k, 12 * k, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      break;
    }
    case 'cityWall': {
      // The wall of Gath: dressed courses and battlements
      const x0 = X(p.x0);
      const x1 = X(p.x1);
      const top = Y(52);
      ctx.fillStyle = '#1b1719';
      ctx.fillRect(x0, top, x1 - x0, Y(0) - top);
      ctx.strokeStyle = 'rgba(240, 190, 140, 0.08)';
      ctx.lineWidth = 1;
      for (let h = 10; h < 52; h += 10) {
        ctx.beginPath();
        ctx.moveTo(x0, Y(h));
        ctx.lineTo(x1, Y(h));
        ctx.stroke();
      }
      ctx.fillStyle = '#1b1719';
      for (let x = x0; x < x1; x += 10 * k) ctx.fillRect(x, top - 5 * k, 5 * k, 5 * k);
      ctx.fillStyle = 'rgba(240, 180, 120, 0.3)';
      ctx.fillRect(x0, top, x1 - x0, Math.max(1, 0.7 * k));
      break;
    }
    case 'gate': {
      // The city gate, its two doors; scratches where David scrabbled on them (1 Samuel 21:13)
      const x0 = X(p.x);
      ctx.fillStyle = '#211b1c';
      ctx.fillRect(x0 - 6 * k, Y(66), 44 * k, 66 * k);
      ctx.fillStyle = '#2d241f';
      ctx.fillRect(x0 + 2 * k, Y(46), 13 * k, 46 * k);
      ctx.fillRect(x0 + 16 * k, Y(46), 13 * k, 46 * k);
      ctx.strokeStyle = 'rgba(240, 190, 140, 0.25)';
      ctx.lineWidth = Math.max(1, 0.7 * k);
      ctx.strokeRect(x0 + 2 * k, Y(46), 27 * k, 46 * k);
      ctx.strokeStyle = 'rgba(240, 220, 200, 0.45)';
      for (let i = 0; i < p.marks; i++) {
        const mx = x0 + (4 + ((i * 7) % 22)) * k;
        const my = Y(18 + ((i * 11) % 22));
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + 2 * k, my + 5 * k);
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}


/**
 * A scene that already ends on the chase's road (`runsIn`): past its end everyone running goes
 * on at the chase's pace and the camera with them, so it can be drawn over the start of play
 * while play takes over from it.
 */
export function runOn(c: Cutscene, speed: () => number): Cutscene {
  const d0 = c.duration;
  return {
    ...c,
    frame(t, view) {
      if (t <= d0) return c.frame(t, view);
      const f = c.frame(d0, view);
      const run = speed() * (t - d0);
      const actors = f.actors.map((a) =>
        a.spec.pose === 'run' || a.mount ? { ...a, x: a.x + run, spec: { ...a.spec, phase: (a.spec.phase ?? 0) + run * 0.075 } } : a,
      );
      return { ...f, cross: undefined, camX: f.camX + run, actors };
    },
  };
}

/** How long a scene that runs on into play takes to dissolve into it. */
export const GHOST_SECONDS = 0.9;
/** How long, after its last moment, such a scene runs on before play begins. */
const RUN_OFF = 1.3;
/** David and those who run with him, and those who chase: in the run-off they all run on, to the right. */
const RUNNERS = new Set(['david', 'follower', 'saul', 'soldier', 'abner', 'doeg', 'ziphite', 'sentry']);

/**
 * A scene that leads straight into the chase, made to end the way the chase begins. Any closing
 * fade to black is let go; then, for a moment more, everyone on the road runs on to the right
 * (David and his men from where they stood, his pursuers after him) while the camera eases onto
 * the chase's framing of David and the letterbox lifts. Past its end it keeps running, so it can
 * go on being drawn while it dissolves into play (`GHOST_SECONDS`).
 */
export function runOff(c: Cutscene, speed: () => number): Cutscene {
  const d0 = c.duration;
  const accel = 0.4;
  const ran = (tau: number) => (tau < accel ? (tau * tau) / (2 * accel) : tau - accel / 2);
  return {
    ...c,
    duration: d0 + RUN_OFF,
    frame(t, view) {
      // No fade to black in the closing seconds: the scene hands over in the light
      const calm = Math.min(1, Math.max(0, (d0 - 2.0 - t) / 0.5));
      if (t <= d0) {
        const f = c.frame(t, view);
        return t > d0 - 2.5 ? { ...f, fade: f.fade * calm } : f;
      }
      const f = c.frame(d0, view);
      const tau = t - d0;
      const v = speed();
      const run = v * ran(tau);
      const u = Math.min(1, tau / RUN_OFF);
      const ease = u * u * (3 - 2 * u);
      const david = f.actors.find((a) => a.spec.kind === 'david' && !(a.h ?? 0) && !a.mount);
      const actors = f.actors.map((a) => {
        if (!RUNNERS.has(a.spec.kind) || (a.h ?? 0) !== 0 || a.mount || (a.spec.alpha ?? 1) < 0.05) return { ...a, label: undefined };
        const x = a.x + run;
        return { ...a, x, label: undefined, spec: { ...a.spec, pose: 'run' as const, facing: 1 as const, phase: x * 0.075 } };
      });
      let camX = f.camX + run * ease;
      if (david) {
        const dx = david.x + run;
        const target = Math.max(dx - view.span * 0.72, dx - view.span * DAVID_SCREEN);
        camX = f.camX + (target - f.camX) * ease;
      }
      return { ...f, cross: undefined, camX, actors, fade: 0, letterbox: f.letterbox * (1 - ease), title: tau < 0.6 ? f.title : undefined, note: tau < 0.6 ? f.note : undefined };
    },
  };
}
