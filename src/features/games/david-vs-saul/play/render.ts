/**
 * David and Saul renderer. Draws the world, obstacles and figures for both
 * the opening cinematic and gameplay from the same functions, so the intro
 * hands over to play without a cut.
 */
import { drawDonkey, drawFigure, drawSpear, type FigureSpec, type Kind } from './characters';
import { drawPalace, drawSkyLife, drawTownLayer, hash, mix, type PalaceStyle } from './backdrop';
import { RAID_CARRY_SPEED, searcherX, type ChaseSim, type Obstacle, type Waystone } from './chase';

/** Height of the ledge along a ridge by the road (levels 5 and 6: `hide` and `ring`). */
const LEDGE = 64;
const ss = (u: number) => {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
};
/** The ridge's outline at `x` for a hide/ring waystone at `wx`: up from the road, a long flat ledge, down again. */
function ridgeAt(wx: number, x: number) {
  return LEDGE * ss((x - (wx - 40)) / 80) * (1 - ss((x - (wx + 380)) / 60));
}
/**
 * Levels 5 and 6: how high someone at `x` is drawn. When a hide/ring question was
 * answered right, David and his men climb the ridge and go along its ledge while
 * the searchers pass below them on the road.
 */
function climbAt(sim: ChaseSim, x: number) {
  for (const w of sim.waystones) {
    if ((w.kind !== 'hide' && w.kind !== 'ring') || w.sentry !== 'beaten') continue;
    if (x > w.x - 20 && x < w.x + 450) return LEDGE * ss((x - (w.x - 15)) / 55) * (1 - ss((x - (w.x + 382)) / 50));
  }
  return 0;
}

export interface View {
  w: number;
  h: number;
  /** Pixels per world unit. */
  k: number;
  /** Screen y of the ground line. */
  groundY: number;
  /** World x at the left edge of the screen. */
  camX: number;
  portrait: boolean;
  /** Width of the screen in world units. */
  span: number;
}

/** Where David sits on screen during play, as a fraction of width. */
export const DAVID_SCREEN = 0.34;
/** Where Samuel stands, past the end of the track. */
export const NAIOTH_SAMUEL = 150;

/**
 * The gameplay camera: David at about a third of the screen, pulled back so
 * Saul stays in frame, with David never further right than 72%. The opening
 * scene ends on exactly this framing so play starts without a jump.
 */
/** Camera for the chase. `back` is the most of the screen kept behind David (less leaves room ahead, for the donkeys in level 3). */
export function chaseCamX(view: View, davidX: number, saulX: number, back = 0.72, crowd = false) {
  // On a phone held upright, with men running behind David (levels 3 and 4), David and his line
  // sit further right, so the pursuers stay on screen with room between them and the last man
  let margin = 0.1;
  if (view.portrait && back === DONKEY_BACK) back = 0.72;
  else if (view.portrait && crowd) {
    back = 0.78;
    margin = 0.14;
  }
  return Math.max(davidX - view.span * back, Math.min(davidX - view.span * DAVID_SCREEN, saulX - view.span * margin));
}
/** Level 3 keeps more room ahead of David for his parents' donkeys. */
export const DONKEY_BACK = 0.63;

export function makeView(w: number, h: number, camX = 0): View {
  const portrait = h / w > 1.15;
  const k = portrait ? w / 250 : Math.min(h / (h < 500 ? 205 : 175), w / 360);
  const groundY = portrait ? h * 0.6 : h * 0.83;
  return { w, h, k, groundY, camX, portrait, span: w / k };
}

// ───────────────────────────────────────────── helpers


const ridge = (x: number, seed: number) =>
  Math.sin(x * 0.004 + seed) * 0.5 + Math.sin(x * 0.011 + seed * 2.3) * 0.3 + Math.sin(x * 0.027 + seed * 0.7) * 0.2;

interface Particle {
  x: number;
  h: number;
  vx: number;
  vh: number;
  life: number;
  max: number;
  color: string;
  size: number;
}

export interface Theme {
  skyTop: string;
  skyHorizon: string;
  farHill: string;
  midHill: string;
  building: string;
  ground: string;
  groundEdge: string;
  strata: string[];
  window: string;
  /** Night scenes have a moon and stars; dawn and dusk scenes a low sun. */
  moon?: boolean;
  stars?: number;
  sun?: { x: number; y: number; r: number; color: string; glow: string };
  /** 0 at night, 1 in full daylight: lamps, people abroad, clouds and birds. */
  day?: number;
  /** The Dead Sea across the middle distance: its colour and the glint on it. */
  sea?: { color: string; glint: string };
  /** How much of the sea shows (a sky turning into one with the sea in it brings it in). */
  seaAlpha?: number;
  /** Salt crusting the ground (the Dead Sea shore, the Lisan). */
  salt?: boolean;
  /** Empty wilderness: no hamlets between towns. */
  wild?: boolean;
  /** Harvest fields of standing grain between the towns (Keilah). */
  fields?: boolean;
  /** Wilderness: cacti stand among the scrub (levels 5 and 6). */
  cacti?: boolean;
  /** Wild goats on the rocks by the road (En-gedi, level 6). */
  goats?: boolean;
  /** Where the level ends, so the renderer can draw what waits there. */
  destination?: 'naioth' | 'none';
  /** A great mountain in the middle distance (Maon: Saul on one side, David on the other, 23:26). */
  mountain?: boolean;
}

/** Hex colour or an rgba() string, mixed: hex with hex, otherwise the nearer of the two. */
function mixAny(a: string, b: string, k: number) {
  if (a.startsWith('#') && b.startsWith('#') && a.length === 7 && b.length === 7) return mix(a, b, k);
  return k < 0.5 ? a : b;
}
type Sun = NonNullable<Theme['sun']>;
const setSun = (s: Sun): Sun => ({ ...s, y: 1.2 });
function mixSun(a: Theme['sun'], b: Theme['sun'], k: number): Theme['sun'] {
  if (!a && !b) return undefined;
  const sa = a ?? setSun(b!);
  const sb = b ?? setSun(a!);
  return {
    x: sa.x + (sb.x - sa.x) * k,
    y: sa.y + (sb.y - sa.y) * k,
    r: sa.r + (sb.r - sa.r) * k,
    color: mixAny(sa.color, sb.color, k),
    glow: mixAny(sa.glow, sb.glow, k),
  };
}
/** The sky of `a` turning into the sky of `b` (k 0 → 1): its colours, sun, moon, stars and daylight. */
export function mixSky(a: Theme, b: Theme, k: number): Theme {
  if (k <= 0) return a;
  return {
    ...a,
    skyTop: mixAny(a.skyTop, b.skyTop, k),
    skyHorizon: mixAny(a.skyHorizon, b.skyHorizon, k),
    farHill: mixAny(a.farHill, mixAny(a.farHill, b.farHill, 0.5), k),
    midHill: mixAny(a.midHill, mixAny(a.midHill, b.midHill, 0.5), k),
    sun: mixSun(a.sun, b.sun, k),
    moon: k < 0.5 ? a.moon : b.moon,
    stars: (a.stars ?? (a.moon ? 1 : 0)) * (1 - k) + (b.stars ?? (b.moon ? 1 : 0)) * k,
    day: (a.day ?? 0) * (1 - k) + (b.day ?? 0) * k,
    // The Dead Sea comes into view (or goes) with the light
    sea: a.sea ?? b.sea,
    seaAlpha: (a.sea ? (a.seaAlpha ?? 1) : 0) * (1 - k) + (b.sea ? (b.seaAlpha ?? 1) : 0) * k,
  };
}
/**
 * The time of day through a chase: from the sky the scene before it ended in, through the stretch's
 * own sky at its middle, to the sky the scene after it begins in (`p` 0 → 1 along the road). Where
 * all three are the same the sun still creeps on toward the west, so it never stands still.
 */
export function skyAlong(base: Theme, from: Theme | null, to: Theme | null, p: number): Theme {
  const q = Math.max(0, Math.min(1, p));
  // Only the sky changes: the land stays the stretch's own
  const f = from ? mixSky(base, from, 1) : base;
  const e = to ? mixSky(base, to, 1) : base;
  const sky = q < 0.5 ? mixSky(f, base, q / 0.5) : mixSky(base, e, (q - 0.5) / 0.5);
  const same = (x: Theme['sun'], y: Theme['sun']) => !!x && !!y && Math.abs(x.x - y.x) < 0.02 && Math.abs(x.y - y.y) < 0.02;
  if (sky.sun && same(f.sun, base.sun) && same(base.sun, e.sun)) {
    // West is to the right; past noon (sun on the right half) it also sinks
    sky.sun = { ...sky.sun, x: sky.sun.x + 0.07 * q, y: sky.sun.y + (sky.sun.x > 0.5 ? 0.05 : -0.03) * q };
  }
  return sky;
}

export const THEMES: Record<string, Theme> = {
  'gibeah-night': {
    skyTop: '#05070b',
    skyHorizon: '#131b26',
    farHill: '#0c1219',
    midHill: '#0f161d',
    building: '#10161c',
    ground: '#141a1f',
    groundEdge: 'rgba(165, 222, 238, 0.28)',
    strata: ['#11161a', '#0f1316', '#0d1013', '#0b0e10'],
    window: 'rgba(226, 170, 110, 0.55)',
    moon: true,
    stars: 1,
    destination: 'naioth',
  },
  /** Level 2, first half: morning on the road from Gibeah to Nob (1 Samuel 20:35). */
  'nob-morning': {
    skyTop: '#3a6690',
    skyHorizon: '#e2b98c',
    farHill: '#4a4a50',
    midHill: '#37383e',
    building: '#2c2c31',
    ground: '#232428',
    groundEdge: 'rgba(255, 214, 160, 0.35)',
    strata: ['#1f2024', '#1c1d20', '#191a1d', '#161719'],
    window: 'rgba(255, 200, 130, 0.5)',
    stars: 0,
    moon: false,
    sun: { x: 0.2, y: 0.42, r: 12, color: '#ffe7a6', glow: 'rgba(255, 214, 140, 0.6)' },
    day: 0.8,
    destination: 'none',
  },
  /** Level 2, second half: David "fled that day" to Gath (21:10), across the lowlands in the afternoon. */
  'lowland-day': {
    skyTop: '#3f73a0',
    skyHorizon: '#e6c9a0',
    farHill: '#57504c',
    midHill: '#433d3b',
    building: '#35302e',
    ground: '#2a2624',
    groundEdge: 'rgba(255, 214, 160, 0.35)',
    strata: ['#252120', '#221e1d', '#1f1b1a', '#1b1817'],
    window: 'rgba(255, 200, 130, 0.5)',
    stars: 0,
    moon: false,
    sun: { x: 0.78, y: 0.3, r: 11, color: '#fff0b8', glow: 'rgba(255, 228, 160, 0.65)' },
    day: 1,
    destination: 'none',
  },
  /** Level 3: the lowland hills at dusk, the cave of Adullam (1 Samuel 22:1). */
  'shephelah-dusk': {
    skyTop: '#23304a',
    skyHorizon: '#c98a5c',
    farHill: '#3a3740',
    midHill: '#2c2a31',
    building: '#26242a',
    ground: '#211f22',
    groundEdge: 'rgba(255, 200, 150, 0.32)',
    strata: ['#1d1b1e', '#1a181b', '#171518', '#141214'],
    window: 'rgba(255, 190, 120, 0.6)',
    stars: 0.2,
    moon: false,
    sun: { x: 0.82, y: 0.78, r: 13, color: '#ffc98a', glow: 'rgba(255, 170, 110, 0.5)' },
    day: 0.35,
    destination: 'none',
  },
  /** Level 3, first half: across the hill country and down through the wilderness of Judah. */
  'judah-day': {
    skyTop: '#3d6d9a',
    skyHorizon: '#e4c7a0',
    farHill: '#6a5c4c',
    midHill: '#51473c',
    building: '#3b342e',
    ground: '#2d2723',
    groundEdge: 'rgba(255, 220, 170, 0.35)',
    strata: ['#28231f', '#25201c', '#211c19', '#1d1916'],
    window: 'rgba(255, 200, 130, 0.5)',
    stars: 0,
    moon: false,
    sun: { x: 0.3, y: 0.24, r: 11, color: '#fff0b8', glow: 'rgba(255, 228, 160, 0.6)' },
    day: 1,
    wild: true,
    destination: 'none',
  },
  /** Level 3, second half: the Lisan (the sea on either hand), then the climb into Moab. */
  'lisan-day': {
    skyTop: '#3f74a2',
    skyHorizon: '#eed6b0',
    farHill: '#8a6452',
    midHill: '#6e5244',
    building: '#4a3a32',
    ground: '#8c8474',
    groundEdge: 'rgba(255, 250, 235, 0.5)',
    strata: ['#7a7264', '#6c6558', '#5d574c', '#4e4940'],
    window: 'rgba(255, 200, 130, 0.5)',
    stars: 0,
    moon: false,
    sun: { x: 0.7, y: 0.34, r: 11, color: '#fff3c4', glow: 'rgba(255, 230, 170, 0.6)' },
    day: 1,
    sea: { color: '#3f8f9a', glint: 'rgba(255, 245, 220, 0.55)' },
    salt: true,
    wild: true,
    destination: 'none',
  },
  /** The Dead Sea shore below En-gedi at dawn, the sun rising over Moab: the ford across to the Lisan. */
  'deadsea-dawn': {
    skyTop: '#2e5a86',
    skyHorizon: '#f0c08a',
    farHill: '#8a5a4a',
    midHill: '#5e4a40',
    building: '#43362f',
    ground: '#3a342d',
    groundEdge: 'rgba(255, 240, 210, 0.45)',
    strata: ['#332d27', '#2e2823', '#29231f', '#241f1b'],
    window: 'rgba(255, 200, 130, 0.5)',
    stars: 0,
    moon: false,
    sun: { x: 0.8, y: 0.5, r: 12, color: '#ffe0a0', glow: 'rgba(255, 200, 130, 0.6)' },
    day: 0.75,
    sea: { color: '#3b8190', glint: 'rgba(255, 230, 190, 0.6)' },
    salt: true,
    wild: true,
    destination: 'none',
  },
  /** Kir-hareseth in Moab at the close of day. */
  'moab-dusk': {
    skyTop: '#2b3a5c',
    skyHorizon: '#e39a66',
    farHill: '#6a4238',
    midHill: '#4e3430',
    building: '#3a2a28',
    ground: '#2e2220',
    groundEdge: 'rgba(255, 200, 150, 0.35)',
    strata: ['#291e1c', '#251b19', '#211816', '#1c1413'],
    window: 'rgba(255, 190, 120, 0.6)',
    stars: 0.1,
    moon: false,
    sun: { x: 0.84, y: 0.72, r: 13, color: '#ffc080', glow: 'rgba(255, 160, 100, 0.55)' },
    day: 0.55,
    destination: 'none',
  },
  /** Level 4, first half: harvest round Keilah, threshing floors under raid (23:1). */
  'keilah-harvest': {
    skyTop: '#3d72a0',
    skyHorizon: '#ecd2a4',
    farHill: '#7a6a50',
    midHill: '#6a5a40',
    building: '#4a3e30',
    ground: '#5a4a30',
    groundEdge: 'rgba(255, 230, 170, 0.45)',
    strata: ['#4e4029', '#443823', '#3a301e', '#302819'],
    window: 'rgba(255, 200, 130, 0.5)',
    stars: 0,
    moon: false,
    sun: { x: 0.32, y: 0.2, r: 11, color: '#fff3c4', glow: 'rgba(255, 232, 170, 0.6)' },
    day: 1,
    fields: true,
    destination: 'none',
  },
  /** Level 4, second half: out of Keilah into the hills of Judah at sunset. */
  'judah-dusk': {
    skyTop: '#2a3c62',
    skyHorizon: '#eb9a62',
    farHill: '#5a4050',
    midHill: '#443442',
    building: '#342a32',
    ground: '#2a2228',
    groundEdge: 'rgba(255, 190, 140, 0.4)',
    strata: ['#251e23', '#211b20', '#1d171c', '#191418'],
    window: 'rgba(255, 190, 120, 0.6)',
    stars: 0.15,
    moon: false,
    sun: { x: 0.86, y: 0.74, r: 13, color: '#ffbf80', glow: 'rgba(255, 150, 100, 0.55)' },
    day: 0.5,
    wild: true,
    destination: 'none',
  },
  /** Level 5, first half: the bare chalk ridges and wadis of the wilderness of Ziph, hot afternoon (23:14). */
  'ziph-ridges': {
    skyTop: '#4a7aa6',
    skyHorizon: '#f2dcb4',
    farHill: '#a08a6c',
    midHill: '#86705a',
    building: '#5e4e40',
    ground: '#6e5e4a',
    groundEdge: 'rgba(255, 244, 214, 0.5)',
    strata: ['#62533f', '#574937', '#4b3f30', '#403629'],
    window: 'rgba(255, 200, 130, 0.5)',
    stars: 0,
    moon: false,
    sun: { x: 0.62, y: 0.16, r: 12, color: '#fff6d0', glow: 'rgba(255, 236, 180, 0.7)' },
    day: 1,
    wild: true,
    destination: 'none',
    cacti: true,
  },
  /** Level 5, second half: the wilderness of Maon, the plain south of Jeshimon, the mountain at late afternoon (23:24–26). */
  'maon-mountain': {
    skyTop: '#38628e',
    skyHorizon: '#f0c690',
    farHill: '#9a7458',
    midHill: '#7a5a46',
    building: '#563f33',
    ground: '#5c4636',
    groundEdge: 'rgba(255, 226, 180, 0.45)',
    strata: ['#523f31', '#48372b', '#3e3025', '#34291f'],
    window: 'rgba(255, 200, 130, 0.5)',
    stars: 0,
    moon: false,
    sun: { x: 0.8, y: 0.42, r: 12, color: '#ffe2a0', glow: 'rgba(255, 210, 140, 0.6)' },
    day: 0.85,
    wild: true,
    mountain: true,
    destination: 'none',
    cacti: true,
  },
  /** Level 6: the Rocks of the Wild Goats at En Gedi, pale cliffs above the Dead Sea in the morning haze (24:2). */
  'engedi-cliffs': {
    skyTop: '#5a86ae',
    skyHorizon: '#f4e2c2',
    farHill: '#b8a487',
    midHill: '#9a8468',
    building: '#6a5a48',
    ground: '#7a6a54',
    groundEdge: 'rgba(255, 246, 222, 0.5)',
    strata: ['#6e5f4a', '#625440', '#564a38', '#4a402f'],
    window: 'rgba(255, 200, 130, 0.5)',
    stars: 0,
    moon: false,
    sun: { x: 0.24, y: 0.22, r: 12, color: '#fff7dc', glow: 'rgba(255, 240, 200, 0.7)' },
    day: 1,
    wild: true,
    mountain: true,
    destination: 'none',
    cacti: true,
    goats: true,
  },
  /** Level 7, first half: the wilderness of Ziph again, at dusk, toward the hill of Hachilah (26:2–3). */
  'ziph-dusk': {
    skyTop: '#2c3a5c',
    skyHorizon: '#e09a6a',
    farHill: '#6e5a58',
    midHill: '#57464a',
    building: '#43363a',
    ground: '#3c3034',
    groundEdge: 'rgba(255, 200, 160, 0.4)',
    strata: ['#35292d', '#2f2428', '#291f23', '#231b1e'],
    window: 'rgba(255, 190, 120, 0.6)',
    stars: 0.25,
    moon: false,
    sun: { x: 0.84, y: 0.76, r: 13, color: '#ffc488', glow: 'rgba(255, 160, 110, 0.55)' },
    day: 0.45,
    wild: true,
    mountain: true,
    destination: 'none',
  },
  /** Level 7: Saul's camp on the hill of Hachilah by night (26:7). */
  'hachilah-night': {
    skyTop: '#04060c',
    skyHorizon: '#18202e',
    farHill: '#121620',
    midHill: '#0f121a',
    building: '#12141a',
    ground: '#14161c',
    groundEdge: 'rgba(170, 200, 255, 0.18)',
    strata: ['#121419', '#0f1116', '#0d0f13', '#0b0c10'],
    window: 'rgba(255, 190, 120, 0.6)',
    moon: true,
    stars: 1,
    wild: true,
    // The mountains of Judah dark against the stars
    mountain: true,
    destination: 'none',
  },
  /** Level 7, second half: west at dawn, down to the land of the Philistines (27:1–2). */
  'philistia-dawn': {
    skyTop: '#3a5680',
    skyHorizon: '#f2c39a',
    farHill: '#76685e',
    midHill: '#5e5249',
    building: '#4a3f38',
    ground: '#41372f',
    groundEdge: 'rgba(255, 226, 190, 0.45)',
    strata: ['#3a3029', '#342b24', '#2e261f', '#28211b'],
    window: 'rgba(255, 200, 130, 0.5)',
    stars: 0.05,
    moon: false,
    sun: { x: 0.18, y: 0.7, r: 14, color: '#fff0c4', glow: 'rgba(255, 210, 160, 0.6)' },
    day: 0.75,
    // The Great Sea far off to the west, catching the dawn
    sea: { color: '#6f8aa6', glint: 'rgba(255, 236, 200, 0.6)' },
    fields: true,
    destination: 'none',
  },
  /** The stronghold in Moab by night (22:4–5). */
  'moab-night': {
    skyTop: '#05070d',
    skyHorizon: '#1c1a2a',
    farHill: '#14121a',
    midHill: '#110f16',
    building: '#141118',
    ground: '#17131a',
    groundEdge: 'rgba(255, 180, 120, 0.22)',
    strata: ['#141016', '#110e13', '#0f0c11', '#0c0a0e'],
    window: 'rgba(255, 190, 120, 0.6)',
    moon: true,
    stars: 1,
    wild: true,
    destination: 'none',
  },
  /** Gibeah by day: Saul under the tamarisk (22:6). */
  'gibeah-day': {
    skyTop: '#3d6d98',
    skyHorizon: '#e0c49e',
    farHill: '#4b4a4e',
    midHill: '#38383d',
    building: '#2e2d31',
    ground: '#242427',
    groundEdge: 'rgba(255, 214, 160, 0.35)',
    strata: ['#1f2024', '#1c1d20', '#191a1d', '#161719'],
    window: 'rgba(255, 200, 130, 0.5)',
    stars: 0,
    moon: false,
    sun: { x: 0.64, y: 0.22, r: 11, color: '#fff0b8', glow: 'rgba(255, 228, 160, 0.65)' },
    day: 1,
    destination: 'none',
  },
};

// ───────────────────────────────────────────── renderer

export class Renderer {
  /** The drawing context (scene painters draw on it directly). */
  readonly ctx: CanvasRenderingContext2D;
  private dpr = 1;
  view: View = makeView(1, 1);
  /** Where the ground sits on a wide screen, as a share of the height (the prologue raises it to leave room for captions below). */
  landscapeGround: number | null = null;
  private particles: Particle[] = [];
  private stars: { x: number; y: number; r: number; a: number }[] = [];
  theme: Theme;

  constructor(
    private canvas: HTMLCanvasElement,
    themeKey: string,
    /** Where the starting town gives way to open country, in world x. */
    public townEnd = 2600,
    /** Where the second town's houses begin and end. */
    public secondTown: [number, number] = [5000, 6700],
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.theme = THEMES[themeKey] ?? THEMES['gibeah-night'];
    for (let i = 0; i < 140; i++) this.stars.push({ x: hash(i), y: hash(i + 99) * 0.7, r: hash(i + 7) < 0.9 ? 0.6 : 1.2, a: 0.3 + hash(i + 3) * 0.6 });
  }

  private twinR?: Renderer;
  /** The canvas this renderer draws on. */
  get element() {
    return this.canvas;
  }
  /** A second renderer on an offscreen canvas of the same size, for dissolves between scenes. */
  twin(): Renderer {
    if (!this.twinR) this.twinR = new Renderer(document.createElement('canvas'), 'gibeah-night');
    const o = this.twinR;
    if (o.canvas.width !== this.canvas.width || o.canvas.height !== this.canvas.height) {
      o.canvas.width = this.canvas.width;
      o.canvas.height = this.canvas.height;
    }
    o.dpr = this.dpr;
    o.view = { ...this.view };
    o.theme = this.theme;
    o.townEnd = this.townEnd;
    o.secondTown = this.secondTown;
    return o;
  }

  /** Below 1 shows more of the world (level 3 needs room for the donkeys and the men). */
  zoom = 1;

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    const base = makeView(r.width, r.height, this.view.camX);
    const v = this.landscapeGround && !base.portrait ? { ...base, groundY: r.height * this.landscapeGround } : base;
    this.view = this.zoom === 1 ? v : { ...v, k: v.k * this.zoom, span: v.span / this.zoom };
  }

  setCamera(camX: number) {
    this.view.camX = camX;
  }

  sx(x: number) {
    return (x - this.view.camX) * this.view.k;
  }
  sy(h: number) {
    return this.view.groundY - h * this.view.k;
  }

  // ─────────────── particles

  dust(x: number, count: number, color = 'rgba(190, 200, 205, 0.5)') {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x,
        h: 1,
        vx: -30 - Math.random() * 60,
        vh: 20 + Math.random() * 50,
        life: 0,
        max: 0.4 + Math.random() * 0.4,
        color,
        size: 0.8 + Math.random() * 1.2,
      });
    }
  }

  sparks(x: number, h: number, color: string) {
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 40 + Math.random() * 90;
      this.particles.push({ x, h, vx: Math.cos(a) * v, vh: Math.sin(a) * v, life: 0, max: 0.5 + Math.random() * 0.5, color, size: 0.7 + Math.random() });
    }
  }

  private stepParticles(dt: number) {
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.h = Math.max(0, p.h + p.vh * dt);
      p.vh -= 120 * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.max);
  }

  // ─────────────── world

  /** Screen shake in px, decays each frame. */
  shake = 0;

  begin() {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.86;
    } else this.shake = 0;
  }

  drawHarp(x: number, h: number, rot: number) {
    const { ctx, view } = this;
    const k = view.k;
    ctx.save();
    ctx.translate(this.sx(x), this.sy(h));
    ctx.rotate(rot);
    ctx.scale(k, k);
    ctx.strokeStyle = 'rgba(165, 222, 238, 0.9)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.quadraticCurveTo(-6, -2, -3.5, -8);
    ctx.moveTo(4, 6);
    ctx.quadraticCurveTo(6, -2, 3.5, -8);
    ctx.moveTo(-5, -7);
    ctx.lineTo(5, -7);
    ctx.moveTo(-4, 6);
    ctx.lineTo(4, 6);
    ctx.stroke();
    // Strings, as on the lyre in his hands
    ctx.globalAlpha *= 0.6;
    ctx.lineWidth = 0.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 1.3, 6);
      ctx.lineTo(i * 1.3, -7);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** A stretch of house wall (dressed stone), for the spear to strike in the opening. */
  drawHouseWall(x: number, w: number, top: number) {
    const { ctx, view } = this;
    const k = view.k;
    const x0 = this.sx(x);
    const y0 = this.sy(top);
    const y1 = this.sy(0);
    ctx.save();
    ctx.fillStyle = '#15191d';
    ctx.fillRect(x0, y0, w * k, y1 - y0);
    ctx.strokeStyle = 'rgba(186, 214, 228, 0.1)';
    ctx.lineWidth = Math.max(1, 0.5 * k);
    const course = 9;
    for (let h = course, i = 0; h < top; h += course, i++) {
      const y = this.sy(h);
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + w * k, y);
      ctx.stroke();
      const off = i % 2 ? w * 0.5 : w * 0.25;
      ctx.beginPath();
      ctx.moveTo(x0 + off * k, y);
      ctx.lineTo(x0 + off * k, this.sy(h - course));
      ctx.stroke();
    }
    // Moonlit edge
    ctx.fillStyle = 'rgba(165, 222, 238, 0.28)';
    ctx.fillRect(x0, y0, Math.max(1, 0.7 * k), y1 - y0);
    ctx.fillRect(x0, y0, w * k, Math.max(1, 0.7 * k));
    ctx.restore();
  }

  drawBackground(t: number) {
    const { ctx, view, theme } = this;
    const { w, groundY, k, camX } = view;

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(1, theme.skyHorizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, groundY + 1);

    // Stars
    for (const s of this.stars) {
      const x = (((s.x * w * 1.6 - camX * k * 0.015) % (w * 1.6)) + w * 1.6) % (w * 1.6);
      if (x > w) continue;
      ctx.globalAlpha = s.a * (0.8 + 0.2 * Math.sin(t * 1.3 + s.x * 40)) * (theme.stars ?? 1);
      ctx.fillStyle = '#dfe8ee';
      ctx.fillRect(x, s.y * groundY, s.r, s.r);
    }
    ctx.globalAlpha = 1;

    if (theme.sun) this.drawSun(theme.sun);
    if (theme.moon !== false && !theme.sun) this.drawMoon();
    drawSkyLife(this, t);

    // Far hills
    this.hillLayer(0.08, 26, 34, 1.3, theme.farHill);
    if (theme.mountain) this.drawMountain();
    // Mid ridge
    this.hillLayer(0.22, 10, 18, 4.1, theme.midHill);
    if (theme.sea && (theme.seaAlpha ?? 1) > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, theme.seaAlpha ?? 1);
      this.drawSea(t);
      ctx.restore();
    }
    // Towns: a hazy far quarter, then the near streets with their people
    drawTownLayer(this, 0.3, t, true);
    drawTownLayer(this, 0.5, t, false);
  }

  /**
   * The mountain at Maon: a broad massif standing over the road, with paths
   * worn round its shoulders. Saul's men go round one side, David the other.
   */
  drawMountain() {
    const { ctx, view, theme } = this;
    const { w, groundY, k, camX } = view;
    const par = 0.1;
    // One massif every so often along the way, so it stays in view through the stretch
    const period = 2600;
    const first = Math.floor((camX * par - w / k) / period);
    for (let i = first; i <= first + 2 + Math.ceil(w / k / period); i++) {
      const cx = (i * period + 900 - camX * par) * k;
      const half = 520 * k;
      if (cx + half < 0 || cx - half > w) continue;
      const top = groundY - Math.min(groundY * 0.62, 210 * k);
      const g = ctx.createLinearGradient(0, top, 0, groundY);
      g.addColorStop(0, mix(theme.farHill, '#ffffff', 0.08));
      g.addColorStop(1, mix(theme.farHill, theme.midHill, 0.6));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx - half, groundY);
      for (let s = 0; s <= 40; s++) {
        const u = s / 40;
        const x = cx - half + u * half * 2;
        const peak = Math.pow(Math.sin(Math.PI * u), 1.4);
        const rough = (hash(i * 97 + s) - 0.5) * 10 * k;
        ctx.lineTo(x, groundY - (groundY - top) * peak + rough);
      }
      ctx.lineTo(cx + half, groundY);
      ctx.closePath();
      ctx.fill();
      // Paths worn round its shoulders
      ctx.strokeStyle = 'rgba(255, 236, 200, 0.18)';
      ctx.lineWidth = Math.max(1, 0.9 * k);
      for (const [a, b, lift] of [[0.12, 0.48, 0.32], [0.55, 0.9, 0.42]] as const) {
        ctx.beginPath();
        for (let s = 0; s <= 20; s++) {
          const u = a + ((b - a) * s) / 20;
          const x = cx - half + u * half * 2;
          const y = groundY - (groundY - top) * Math.pow(Math.sin(Math.PI * u), 1.4) * lift;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  }

  /** The Dead Sea: a flat band of blue-green between the far hills of Moab and the shore, glinting. */
  drawSea(t: number) {
    const { ctx, view, theme } = this;
    const { w, groundY, k, camX } = view;
    const sea = theme.sea!;
    const top = groundY - 30 * k;
    const g = ctx.createLinearGradient(0, top, 0, groundY);
    g.addColorStop(0, sea.color);
    g.addColorStop(1, '#1e4a52');
    ctx.fillStyle = g;
    ctx.fillRect(0, top, w, groundY - top);
    // Far shore line of salt
    ctx.fillStyle = 'rgba(245, 240, 225, 0.35)';
    ctx.fillRect(0, top, w, Math.max(1, 0.8 * k));
    // Glints drifting on the water
    ctx.fillStyle = sea.glint;
    for (let i = 0; i < 40; i++) {
      const gx = ((((hash(i + 900) * w * 1.4 - camX * k * 0.25 + t * 6 * k) % (w * 1.4)) + w * 1.4) % (w * 1.4)) - w * 0.2;
      const gy = top + (2 + hash(i + 901) * 26) * k;
      const a = 0.4 + 0.6 * Math.sin(t * 2 + i);
      if (a <= 0) continue;
      ctx.globalAlpha = a * 0.7;
      ctx.fillRect(gx, gy, (3 + hash(i + 902) * 8) * k, Math.max(1, 0.5 * k));
    }
    ctx.globalAlpha = 1;
  }

  /** The royal house of Saul or of Achish, hung with purple. */
  drawPalace(x: number, w: number, style: PalaceStyle, t: number) {
    drawPalace(this, x, w, style, t);
  }

  /** A low sun with a wide glow (dawn and dusk themes). Fractions of the sky. */
  drawSun(sun: NonNullable<Theme['sun']>) {
    const { ctx, view } = this;
    const sx = view.w * sun.x;
    const sy = view.groundY * sun.y;
    const r = Math.max(8, sun.r * view.k);
    const g = ctx.createRadialGradient(sx, sy, r * 0.4, sx, sy, r * 9);
    g.addColorStop(0, sun.glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - r * 9, sy - r * 9, r * 18, r * 18);
    ctx.fillStyle = sun.color;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawMoon() {
    const { ctx, view, theme } = this;
    const { w, h, groundY, k } = view;
    // Moon and its halo
    const mx = w * 0.8;
    const my = view.portrait ? groundY * 0.3 : h * 0.2;
    const mr = Math.max(10, k * 9);
    const halo = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 7);
    halo.addColorStop(0, 'rgba(190, 225, 240, 0.18)');
    halo.addColorStop(1, 'rgba(190, 225, 240, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - mr * 7, my - mr * 7, mr * 14, mr * 14);
    ctx.fillStyle = '#dbe6ea';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.skyTop;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(mx + mr * 0.45, my - mr * 0.2, mr * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  private hillLayer(par: number, base: number, amp: number, seed: number, color: string) {
    const { ctx, view } = this;
    const { w, groundY, k, camX } = view;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 1);
    for (let x = 0; x <= w + 8; x += 8) {
      const wx = camX * par + x / k;
      ctx.lineTo(x, groundY - (base + ridge(wx, seed) * amp + amp) * k);
    }
    ctx.lineTo(w, groundY + 1);
    ctx.closePath();
    ctx.fill();
  }

  drawGround() {
    const { ctx, view, theme } = this;
    const { w, h, groundY, k, camX } = view;
    ctx.fillStyle = theme.ground;
    ctx.fillRect(0, groundY, w, h - groundY);
    // Strata below the road (visible in portrait): a section through the tell
    const bandH = 16 * k;
    theme.strata.forEach((c, i) => {
      const y = groundY + 10 * k + i * bandH;
      if (y > h) return;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w + 10; x += 10) {
        const wx = camX + x / k;
        ctx.lineTo(x, y + Math.sin(wx * 0.02 + i) * 1.5 * k);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(165, 222, 238, 0.04)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    // Road stones
    const step = 23;
    const first = Math.floor(camX / step) - 1;
    for (let i = first; i < first + w / k / step + 3; i++) {
      const x = (i * step + hash(i) * 10 - camX) * k;
      const y = groundY + (2 + hash(i + 11) * 6) * k;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(x, y, (3 + hash(i + 12) * 5) * k, 1.2 * k);
    }
    // Moonlit edge of the road
    ctx.fillStyle = theme.groundEdge;
    ctx.fillRect(0, groundY, w, Math.max(1, 0.6 * k));
    if (theme.salt) {
      // Crusts of salt on the shore
      const cell = 17;
      const f0 = Math.floor(camX / cell) - 1;
      ctx.fillStyle = 'rgba(250, 248, 240, 0.55)';
      for (let i = f0; i < f0 + w / k / cell + 3; i++) {
        if (hash(i + 77) > 0.6) continue;
        const x = (i * cell + hash(i) * 9 - camX) * k;
        const y = groundY + (1.5 + hash(i + 5) * 9) * k;
        ctx.beginPath();
        ctx.ellipse(x, y, (2 + hash(i + 6) * 6) * k, (0.6 + hash(i + 7)) * k, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawForeground() {
    const { ctx, view } = this;
    const { w, groundY, k, camX } = view;
    const par = 1.3;
    const step = 90;
    const lx0 = camX * par;
    const first = Math.floor(lx0 / step) - 1;
    ctx.fillStyle = '#05070a';
    for (let i = first; i < first + w / k / step + 3; i++) {
      if (hash(i + 40) > 0.5) continue;
      const x = (i * step - lx0) * k;
      const y = groundY + 9 * k;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 5; j++) {
        ctx.lineTo(x + (j * 2.5 + 1) * k, y - (5 + hash(i * 5 + j) * 7) * k);
        ctx.lineTo(x + (j * 2.5 + 2) * k, y);
      }
      ctx.fill();
    }
  }

  // ─────────────── game objects

  drawObstacle(o: Obstacle) {
    const { ctx, view } = this;
    const k = view.k;
    const x = this.sx(o.x);
    if (x < -60 * k || x > view.w + 20) return;
    const knocked = o.hit ? 1 : 0;
    const fade = o.cleared > 0 ? Math.max(0, 1 - o.cleared * 3) : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    if (o.kind === 'beam') {
      // A timber hung across the lane from ropes
      const y0 = this.sy(o.top);
      const y1 = this.sy(o.bottom);
      ctx.strokeStyle = 'rgba(120, 110, 95, 0.22)';
      ctx.lineWidth = Math.max(1, 0.5 * k);
      ctx.beginPath();
      ctx.moveTo(x + 4 * k, 0);
      ctx.lineTo(x + 4 * k, y0);
      ctx.moveTo(x + (o.w - 4) * k, 0);
      ctx.lineTo(x + (o.w - 4) * k, y0);
      ctx.stroke();
      ctx.translate(x + (o.w / 2) * k, (y0 + y1) / 2);
      ctx.rotate(knocked * 0.25);
      ctx.fillStyle = '#1d1a17';
      ctx.fillRect((-o.w / 2) * k, (y0 - y1) / 2, o.w * k, 6 * k);
      // Hanging cloth
      ctx.fillStyle = '#2a1f1b';
      ctx.beginPath();
      ctx.moveTo((-o.w / 2 + 2) * k, (y0 - y1) / 2 + 6 * k);
      ctx.lineTo((o.w / 2 - 2) * k, (y0 - y1) / 2 + 6 * k);
      ctx.lineTo((o.w / 2 - 6) * k, (y1 - y0) / 2);
      ctx.lineTo((-o.w / 2 + 6) * k, (y1 - y0) / 2 - 1.5 * k);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(165, 222, 238, 0.35)';
      ctx.fillRect((-o.w / 2) * k, (y0 - y1) / 2, o.w * k, Math.max(1, 0.6 * k));
    } else {
      // Dry-stone wall
      const courses = o.kind === 'tall-wall' ? 3 : 2;
      const ch = (o.top - o.bottom) / courses;
      ctx.translate(x, this.sy(0));
      ctx.rotate(knocked * 0.18);
      for (let c = 0; c < courses; c++) {
        const y = -(c + 1) * ch * k;
        const off = c % 2 ? 6 : 0;
        for (let bx = -off; bx < o.w; bx += 12) {
          const x0 = Math.max(0, bx) * k;
          const x1 = Math.min(o.w, bx + 11.4) * k;
          ctx.fillStyle = c === courses - 1 ? '#232a30' : '#1b2127';
          ctx.fillRect(x0, y, x1 - x0, ch * k - 0.6 * k);
        }
      }
      ctx.fillStyle = 'rgba(165, 222, 238, 0.4)';
      ctx.fillRect(0, -o.top * k, o.w * k, Math.max(1, 0.6 * k));
    }
    ctx.restore();
  }

  drawWaystone(ws: Waystone, t: number) {
    const { ctx, view } = this;
    const k = view.k;
    const x = this.sx(ws.x);
    if (x < -40 * k || x > view.w + 40 * k) return;
    const gy = this.sy(0);
    const hgt = 44 * k;
    const wid = 13 * k;
    // Light column when waiting for an answer
    if (ws.state === 'active') {
      const pulse = 0.6 + 0.4 * Math.sin(t * 5);
      const col = ctx.createLinearGradient(0, gy - hgt * 4, 0, gy);
      col.addColorStop(0, 'rgba(125, 211, 230, 0)');
      col.addColorStop(1, `rgba(125, 211, 230, ${0.22 * pulse})`);
      ctx.fillStyle = col;
      ctx.fillRect(x - wid, gy - hgt * 4, wid * 2, hgt * 4);
    }
    // The stone
    ctx.fillStyle = '#1e252b';
    ctx.beginPath();
    ctx.moveTo(x - wid / 2, gy);
    ctx.lineTo(x - wid / 2 + 1 * k, gy - hgt + 4 * k);
    ctx.quadraticCurveTo(x, gy - hgt - 3 * k, x + wid / 2 - 1 * k, gy - hgt + 5 * k);
    ctx.lineTo(x + wid / 2, gy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(165, 222, 238, 0.35)';
    ctx.lineWidth = Math.max(1, 0.5 * k);
    ctx.stroke();
    // Inscribed marks
    const glyph =
      ws.state === 'right' ? '#7dd3e6' : ws.state === 'wrong' ? '#e2734f' : ws.state === 'active' ? '#a8e6f3' : 'rgba(165,222,238,0.25)';
    ctx.strokeStyle = glyph;
    ctx.lineWidth = Math.max(1, 0.7 * k);
    if (ws.state === 'active' || ws.state === 'right') {
      ctx.shadowColor = '#7dd3e6';
      ctx.shadowBlur = 10;
    }
    for (let i = 0; i < 4; i++) {
      const y = gy - hgt + (10 + i * 7) * k;
      ctx.beginPath();
      ctx.moveTo(x - 3 * k, y);
      ctx.lineTo(x + (hash(ws.index * 10 + i) * 5 - 1) * k, y);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    if (ws.state === 'wrong') {
      ctx.strokeStyle = '#e2734f';
      ctx.beginPath();
      ctx.moveTo(x + 1 * k, gy - hgt);
      ctx.lineTo(x - 2 * k, gy - hgt * 0.6);
      ctx.lineTo(x + 2 * k, gy - hgt * 0.35);
      ctx.stroke();
    }
  }

  /** `wall`: stuck level in a wall (with an optional quiver angle) rather than angled in the ground. */
  drawJavelin(x: number, h: number, stuck: boolean, wall?: { rot: number }) {
    const { ctx, view } = this;
    const k = view.k;
    const sx = this.sx(x);
    const sy = this.sy(h);
    ctx.save();
    ctx.translate(sx, sy);
    if (wall) ctx.rotate(wall.rot);
    else if (stuck) ctx.rotate(0.55);
    drawSpear(ctx, 34, k, stuck ? 1 : -1.5);
    if (!stuck) {
      // Motion trail
      const g = ctx.createLinearGradient(-62 * k, 0, -32 * k, 0);
      g.addColorStop(0, 'rgba(226, 115, 79, 0)');
      g.addColorStop(1, 'rgba(226, 115, 79, 0.45)');
      ctx.strokeStyle = g;
      ctx.lineWidth = Math.max(1, 0.8 * k);
      ctx.beginPath();
      ctx.moveTo(-62 * k, 0);
      ctx.lineTo(-34 * k, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Screen boxes of the figures drawn this frame, [left, right, top, bottom] (captions keep clear of them). */
  figs: [number, number, number, number][] = [];
  resetFigures() {
    this.figs = [];
  }

  figure(x: number, h: number, spec: FigureSpec) {
    const sx = this.sx(x);
    const sy = this.sy(h);
    const k = this.view.k;
    if ((spec.alpha ?? 1) > 0.15 && sx > -24 * k && sx < this.view.w + 24 * k && sy > 0) {
      // The tallest figure (Saul, with a raised spear or arm) reaches about 72 units above his feet.
      this.figs.push([sx - 20 * k, sx + 20 * k, sy - 72 * k, sy + 2 * k]);
    }
    drawFigure(this.ctx, sx, sy, k, spec);
  }

  /** Warm glow on the left edge showing how close Saul is when he is off screen. */
  drawPursuitEdge(lead: number, windup: number, t: number) {
    const { ctx, view } = this;
    const danger = Math.max(0, Math.min(1, 1 - (lead - 40) / 200));
    if (danger <= 0.02 && windup <= 0) return;
    const flash = windup > 0 ? 0.5 + 0.5 * Math.sin(t * 30) : 0;
    const a = Math.min(0.75, danger * 0.55 + flash * 0.35);
    const g = ctx.createLinearGradient(0, 0, view.w * 0.28, 0);
    g.addColorStop(0, `rgba(226, 115, 79, ${a})`);
    g.addColorStop(1, 'rgba(226, 115, 79, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.w * 0.28, view.h);
    // Spear warning at head height
    if (windup > 0) {
      const y = this.sy(36);
      ctx.fillStyle = `rgba(240, 160, 124, ${0.6 + flash * 0.4})`;
      ctx.beginPath();
      ctx.moveTo(8, y - 7);
      ctx.lineTo(22, y);
      ctx.lineTo(8, y + 7);
      ctx.closePath();
      ctx.fill();
    }
  }

  /** Cool glow on the right edge while an active waystone is still ahead, off screen. */
  drawWaystoneEdge(t: number) {
    const { ctx, view } = this;
    const a = 0.25 + 0.15 * Math.sin(t * 6);
    const g = ctx.createLinearGradient(view.w, 0, view.w * 0.8, 0);
    g.addColorStop(0, `rgba(125, 211, 230, ${a})`);
    g.addColorStop(1, 'rgba(125, 211, 230, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(view.w * 0.8, 0, view.w * 0.2, view.groundY + 4 * view.k);
  }

  drawBurst(x: number, h: number, amount: number) {
    const { ctx, view } = this;
    const k = view.k;
    ctx.strokeStyle = `rgba(125, 211, 230, ${0.35 * amount})`;
    ctx.lineWidth = Math.max(1, 0.5 * k);
    for (let i = 0; i < 5; i++) {
      const y = this.sy(h + 8 + i * 7);
      const len = (18 + hash(i + Math.floor(performance.now() / 60)) * 26) * k;
      const sx = this.sx(x) - 10 * k;
      ctx.beginPath();
      ctx.moveTo(sx - len, y);
      ctx.lineTo(sx, y);
      ctx.stroke();
    }
  }

  drawParticles(dt: number) {
    this.stepParticles(dt);
    const { ctx, view } = this;
    for (const p of this.particles) {
      ctx.globalAlpha = 1 - p.life / p.max;
      ctx.fillStyle = p.color;
      const s = p.size * view.k;
      ctx.fillRect(this.sx(p.x), this.sy(p.h), s, s);
    }
    ctx.globalAlpha = 1;
  }

  /** Lay another canvas of the same size over this one (a scene dissolving into play). */
  overlay(src: HTMLCanvasElement, alpha: number) {
    if (alpha <= 0.002) return;
    const { ctx } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(src, 0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();
  }

  /** Full-screen colour wash (fades, flashes, letterbox). */
  wash(color: string, alpha: number) {
    if (alpha <= 0) return;
    const { ctx, view } = this;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.globalAlpha = 1;
  }

  letterbox(amount: number) {
    if (amount <= 0) return;
    const { ctx, view } = this;
    const bar = view.h * 0.11 * amount;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, view.w, bar);
    ctx.fillRect(0, view.h - bar, view.w, bar);
  }

  vignette() {
    const { ctx, view } = this;
    const g = ctx.createRadialGradient(view.w / 2, view.h * 0.55, Math.min(view.w, view.h) * 0.35, view.w / 2, view.h * 0.55, Math.max(view.w, view.h) * 0.8);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.w, view.h);
  }

  // ─────────────── full gameplay frame

  // ─────────────── the showbread eaten: a light from heaven
  private blessLeft = 0;
  private static BLESS = 3.6;
  /** David has eaten the showbread: the clouds part over him, light comes down, he is lifted a little. */
  bless() {
    this.blessLeft = Renderer.BLESS;
  }
  /** 0 → 1 → 0 over the blessing. */
  private blessAmount() {
    if (this.blessLeft <= 0) return 0;
    const e = Renderer.BLESS - this.blessLeft;
    return Math.min(1, e / 0.6) * Math.min(1, this.blessLeft / 0.9);
  }
  private drawBlessing(x: number) {
    const a = this.blessAmount();
    if (a <= 0) return;
    const { ctx, view } = this;
    const { k, groundY } = view;
    const e = Renderer.BLESS - this.blessLeft;
    const open = Math.min(1, e / 1.1);
    const cx = this.sx(x);
    const top = groundY * 0.22;
    ctx.save();
    // Through the gap in the clouds, the bright heaven
    const g = ctx.createRadialGradient(cx, top, 0, cx, top, (30 + 50 * open) * k);
    g.addColorStop(0, `rgba(255, 248, 220, ${0.9 * a})`);
    g.addColorStop(1, 'rgba(255, 236, 190, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 90 * k, 0, 180 * k, top + 80 * k);
    // The clouds drawing back to either side
    for (const side of [-1, 1]) {
      const ox = cx + side * (24 + 60 * open) * k;
      ctx.fillStyle = mix(this.theme.skyHorizon, '#b8bcc4', 0.5);
      ctx.globalAlpha = 0.95 * a;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(ox + side * i * 22 * k, top + (i % 2) * 7 * k - 6 * k, (30 - i * 3) * k, (12 - i * 1.4) * k, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Their edges catch the light
      ctx.strokeStyle = `rgba(255, 236, 190, ${0.7 * a})`;
      ctx.lineWidth = Math.max(1, 0.8 * k);
      ctx.beginPath();
      ctx.ellipse(ox, top - 6 * k, 30 * k, 12 * k, 0, side < 0 ? -0.6 : Math.PI - 0.8, side < 0 ? 0.8 : Math.PI + 0.6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // The beam, down onto David
    const beam = ctx.createLinearGradient(0, top, 0, groundY);
    beam.addColorStop(0, `rgba(255, 246, 214, ${0.55 * a})`);
    beam.addColorStop(1, `rgba(255, 236, 190, ${0.22 * a})`);
    ctx.fillStyle = beam;
    const shimmer = Math.sin(e * 6) * 2 * k;
    ctx.beginPath();
    ctx.moveTo(cx - (8 + 4 * open) * k, top);
    ctx.lineTo(cx + (8 + 4 * open) * k, top);
    ctx.lineTo(cx + 26 * k + shimmer, groundY);
    ctx.lineTo(cx - 26 * k - shimmer, groundY);
    ctx.closePath();
    ctx.fill();
    // A pool of light where it falls
    const pool = ctx.createRadialGradient(cx, groundY, 0, cx, groundY, 34 * k);
    pool.addColorStop(0, `rgba(255, 240, 200, ${0.4 * a})`);
    pool.addColorStop(1, 'rgba(255, 240, 200, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(cx - 34 * k, groundY - 34 * k, 68 * k, 68 * k);
    ctx.restore();
  }

  /** The sky the chase starts from and runs into (the scenes either side of it); see `skyAlong`. */
  skyFrom: Theme | null = null;
  skyTo: Theme | null = null;

  drawChase(sim: ChaseSim, t: number, dt: number) {
    const v = this.view;
    const theme0 = this.theme;
    if (this.skyFrom || this.skyTo) this.theme = skyAlong(theme0, this.skyFrom, this.skyTo, sim.progress);
    this.setCamera(chaseCamX(v, sim.x, sim.saulX, sim.donkeys ? DONKEY_BACK : 0.72, sim.joined > 0));
    // Road run while the narrator spoke is extra road: the towns ahead move on with it
    const townEnd0 = this.townEnd;
    const second0 = this.secondTown;
    if (sim.holdDist > 0) {
      this.townEnd = townEnd0 + sim.holdDist;
      this.secondTown = [second0[0] + sim.holdDist, second0[1] + sim.holdDist];
    }
    this.begin();
    this.drawBackground(t);
    this.drawGround();
    this.drawBlessing(sim.x);
    this.blessLeft = Math.max(0, this.blessLeft - dt);

    // Ridges by the road first, so the waystones stand in front of them
    for (const w of sim.waystones) if (w.kind === 'hide' || w.kind === 'ring') this.drawRidge(w);
    for (const w of sim.waystones) this.drawWaystone(w, t);
    if ((this.theme.destination ?? 'naioth') === 'naioth') this.drawNaioth(sim.endX, t);
    // Sentries standing in the road (Philistine outposts)
    for (const w of sim.waystones) if (w.kind === 'sentry' || w.kind === 'post') this.drawSentry(w, sim, t);
    for (const w of sim.waystones) if (w.kind === 'raid') this.drawRaid(w, sim, t);
    for (const o of sim.obstacles) this.drawObstacle(o);
    // Spears broken by an arrow become pieces, tumbling down
    for (const b of sim.broken.splice(0)) this.breakSpear(b.x, b.h, b.vx, b.vy, b.rot);
    for (const j of sim.javelins) if (!j.broken) this.drawJavelin(j.x, j.h, j.stuck, { rot: j.rot });
    this.drawShards(dt);

    // David's men: recruits waiting by the road, the line running behind him, and any who fell.
    for (const f of sim.followers) {
      if (f.state === 'waiting') {
        // Standing by a rock, waving David on
        this.drawRock(f.x + 12, f.seed);
        this.figure(f.x, 0, { kind: 'follower', pose: 'wave', t: t + f.seed, facing: -1 });
      } else if (f.state === 'fallen') {
        this.figure(f.x + 10 * (f.fall ?? 1), 0, { kind: 'follower', pose: 'prone', facing: f.fall ?? 1, alpha: 0.8 });
      }
    }
    for (const f of [...sim.followers].filter((f) => f.state === 'joined').sort((a, b) => a.x - b.x)) {
      // Loosing an arrow up the road with David (a raid answered right), else running
      const st = f.shootT ?? 0;
      const spec: FigureSpec =
        st > 0 && st < 0.55
          ? { kind: 'follower', pose: 'shoot', amount: st > 0.45 ? (0.55 - st) / 0.1 : 0, facing: 1, held: 'bow', alpha: 0.95 }
          : st >= 0.55
            ? { kind: 'follower', pose: 'shoot', amount: 0, facing: 1, held: 'bow', alpha: 0.95 }
            : { kind: 'follower', pose: 'run', phase: sim.runPhase * 0.98 + f.seed, held: f.seed % 3 === 0 ? 'staff' : null, alpha: 0.95 };
      this.figure(f.x, climbAt(sim, f.x), spec);
    }

    // The pursuer (Saul, Saul's soldiers or scouts, or Doeg), with any escort running behind.
    const none = sim.tuning.pursuer === 'none';
    const pk = sim.tuning.pursuer ?? 'saul';
    const kind: Kind = pk === 'scouts' || pk === 'none' ? 'soldier' : pk;
    // Saul leads his army; others run with their own kind
    const escortKind: Kind = kind === 'saul' ? 'soldier' : kind;
    for (let i = none ? 0 : sim.tuning.escort ?? 0; i >= 1; i--) {
      this.figure(sim.saulX - i * 20, 0, {
        kind: escortKind,
        pose: 'run',
        phase: sim.runPhase * 1.02 + 1.3 + i * 1.7,
        held: 'javelin',
        alpha: 0.85,
        glow: 0.15,
      });
    }
    const saulOnScreen = none || this.sx(sim.saulX) > -20 * v.k;
    if (saulOnScreen && !none) {
      const pose = sim.saulWindup > 0 ? 'windup' : 'run';
      this.figure(sim.saulX, 0, {
        kind,
        pose,
        phase: sim.runPhase * 1.02 + 1.3,
        held: sim.saulWindup > 0 || !sim.javelins.some((j) => !j.stuck) ? 'javelin' : null,
        amount: sim.saulWindup > 0 ? 1 - sim.saulWindup / 0.75 : 0,
        glow: sim.saulWindup > 0 ? 1 : 0.3,
      });
    }

    // David's father and mother on donkeys, ahead of him
    if (sim.donkeys) this.drawParents(sim.x, sim.runPhase, true);

    // Arrows from David's bow
    for (const a of sim.arrows) this.drawArrow(a.x, a.h, a.rot ?? Math.PI, true, t);

    // David
    if (sim.burstMul > 1) this.drawBurst(sim.x, sim.h, Math.min(1, sim.burstT));
    const pose = sim.stumble > 0 ? 'stumble' : !sim.onGround ? 'jump' : sim.ducking ? 'duck' : 'run';
    const flicker = sim.invulnerable > 0 && Math.floor(t * 18) % 2 === 0 ? 0.45 : 1;
    const swinging = sim.swingT > 0;
    const shooting = sim.shootT > 0;
    // Lifted a little off the ground while the light is on him
    const lift = 7 * this.blessAmount();
    this.figure(sim.x, sim.h + climbAt(sim, sim.x) + lift, {
      kind: 'david',
      glow: lift > 0 ? lift / 7 : undefined,
      pose: shooting ? 'shoot' : swinging ? 'swing' : pose,
      amount: shooting ? (sim.shootT > 0.45 ? (0.55 - sim.shootT) / 0.1 : 0) : swinging ? 1 - sim.swingT / 0.4 : undefined,
      facing: shooting ? sim.shootDir : 1,
      phase: sim.runPhase,
      alpha: flicker,
      held: sim.archer ? 'bow' : sim.sword ? 'sword' : null,
    });
    // Levels 5 and 6: search parties and Saul's men on the road, drawn in front of the ridge
    for (const w of sim.waystones) if (w.kind === 'hide' || w.kind === 'ring') this.drawSearchers(w, sim, t);

    this.drawParticles(dt);
    this.drawForeground();
    if (!saulOnScreen) this.drawPursuitEdge(sim.lead, sim.saulWindup, t);
    this.townEnd = townEnd0;
    this.secondTown = second0;
    const ws = sim.activeWaystone;
    if (ws && this.sx(ws.x) > v.w) this.drawWaystoneEdge(t);
    this.vignette();
    this.theme = theme0;
  }

  /** Jesse and David's mother, each on a donkey (level 3). `x` is David's position. */
  drawParents(x: number, phase: number, moving: boolean, gap = [36, 64]) {
    const riders: { kind: Kind; dx: number; ph: number }[] = [
      { kind: 'jesse', dx: gap[1], ph: phase * 0.9 + 1.2 },
      { kind: 'mother', dx: gap[0], ph: phase * 0.9 },
    ];
    for (const r of riders) this.drawRider(x + r.dx, r.kind, r.ph, moving);
  }

  /** A donkey with a rider astride it. */
  drawRider(x: number, kind: Kind, phase: number, moving: boolean, facing: 1 | -1 = 1, alpha = 1, h = 0) {
    const back = drawDonkey(this.ctx, this.sx(x), this.sy(h), this.view.k, { phase, moving, pack: true, facing, alpha });
    this.figure(x - 1 * facing, h + back - 5, { kind, pose: 'ride', phase, facing, alpha });
  }

  drawDonkey(x: number, phase: number, moving: boolean, facing: 1 | -1 = 1, pack = true) {
    drawDonkey(this.ctx, this.sx(x), this.sy(0), this.view.k, { phase, moving, pack, facing });
  }

  /** An arrow in flight, pointing along `rot` (0 = right). */
  /** Pieces of spears broken in the air: shaft halves and the iron head, spinning down to the ground. */
  private shards: { x: number; h: number; vx: number; vh: number; rot: number; vr: number; len: number; head: boolean; life: number }[] = [];

  breakSpear(x: number, h: number, vx: number, vy: number, rot: number) {
    const pieces = [
      { off: -16, len: 18, head: false },
      { off: -2, len: 13, head: true },
      { off: -26, len: 8, head: false },
    ];
    for (const [i, p] of pieces.entries()) {
      this.shards.push({
        x: x + p.off,
        h,
        vx: vx * (0.25 - i * 0.12) + (Math.random() - 0.5) * 60,
        vh: Math.abs(vy) * 0.2 + 70 + Math.random() * 90,
        rot,
        vr: (i % 2 ? -1 : 1) * (5 + Math.random() * 7),
        len: p.len,
        head: p.head,
        life: 0,
      });
    }
    this.sparks(x, h, '#ffb066');
    this.sparks(x, h, '#ffe2a8');
  }

  private drawShards(dt: number) {
    const { ctx } = this;
    const k = this.view.k;
    for (const s of this.shards) {
      s.life += dt;
      if (s.h > 0) {
        s.vh -= 520 * dt;
        s.x += s.vx * dt;
        s.h = Math.max(0, s.h + s.vh * dt);
        s.rot += s.vr * dt;
        if (s.h === 0) {
          s.vr = 0;
          s.rot = Math.round(s.rot / Math.PI) * Math.PI + 0.08;
        }
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, s.life - 4) / 1.5);
      ctx.translate(this.sx(s.x), this.sy(s.h + 1));
      ctx.rotate(s.rot);
      ctx.strokeStyle = '#2b2622';
      ctx.lineWidth = Math.max(1.2, 1.1 * k);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo((-s.len / 2) * k, 0);
      ctx.lineTo((s.len / 2) * k, 0);
      ctx.stroke();
      // Splintered ends, glowing where the fire caught
      ctx.strokeStyle = 'rgba(255, 150, 70, 0.8)';
      ctx.lineWidth = Math.max(1, 0.8 * k);
      ctx.beginPath();
      ctx.moveTo((-s.len / 2) * k, 0);
      ctx.lineTo((-s.len / 2 - 1.5) * k, 1.2 * k);
      ctx.stroke();
      if (s.head) {
        ctx.strokeStyle = '#f0a07c';
        ctx.lineWidth = Math.max(1.5, 1.6 * k);
        ctx.beginPath();
        ctx.moveTo((s.len / 2 - 3) * k, 0);
        ctx.lineTo((s.len / 2 + 2) * k, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
    this.shards = this.shards.filter((s) => s.life < 5.5);
  }

  drawArrow(x: number, h: number, rot: number, fiery = false, time = 0) {
    const { ctx, view } = this;
    const k = view.k;
    ctx.save();
    ctx.translate(this.sx(x), this.sy(h));
    ctx.rotate(rot);
    if (fiery) {
      // A fire arrow: a flickering flame streaming back from the head, and a glow
      const f = 0.85 + 0.15 * Math.sin(time * 40 + x) + 0.1 * Math.sin(time * 67);
      const glowG = ctx.createRadialGradient(0, 0, 0, 0, 0, 14 * k);
      glowG.addColorStop(0, 'rgba(255, 170, 70, 0.55)');
      glowG.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = glowG;
      ctx.beginPath();
      ctx.arc(0, 0, 14 * k, 0, Math.PI * 2);
      ctx.fill();
      const flame = ctx.createLinearGradient(2 * k, 0, -22 * k * f, 0);
      flame.addColorStop(0, 'rgba(255, 246, 200, 0.95)');
      flame.addColorStop(0.3, 'rgba(255, 170, 60, 0.9)');
      flame.addColorStop(1, 'rgba(220, 70, 20, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(2 * k, 0);
      ctx.quadraticCurveTo(-6 * k, -3.2 * k * f, -22 * k * f, Math.sin(time * 30) * 1.2 * k);
      ctx.quadraticCurveTo(-6 * k, 3.2 * k * f, 2 * k, 0);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(236, 220, 180, 0.95)';
    ctx.lineWidth = Math.max(1, 0.8 * k);
    ctx.beginPath();
    ctx.moveTo(-12 * k, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.fillStyle = fiery ? '#ffe7b0' : '#bff2ff';
    ctx.beginPath();
    ctx.moveTo(2.5 * k, 0);
    ctx.lineTo(-0.5 * k, -1.3 * k);
    ctx.lineTo(-0.5 * k, 1.3 * k);
    ctx.fill();
    ctx.restore();
  }

  /** A boulder by the road (where a recruit waits). */
  drawRock(x: number, seed: number) {
    const { ctx } = this;
    const k = this.view.k;
    const cx = this.sx(x);
    const cy = this.sy(0);
    const w = 12 + (seed % 5) * 2;
    ctx.fillStyle = mix(this.theme.building, this.theme.skyHorizon, 0.12);
    ctx.beginPath();
    ctx.moveTo(cx - w * k, cy);
    ctx.quadraticCurveTo(cx - w * k, cy - 14 * k, cx - 2 * k, cy - 16 * k);
    ctx.quadraticCurveTo(cx + w * 0.9 * k, cy - 14 * k, cx + w * k, cy);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Levels 5 and 6: a rocky ridge beside the road, with a ledge along its top
   * (the strongholds of Ziph and En Gedi, the mountain of Maon). Answered right,
   * David's band climbs it and goes along the ledge above the searchers.
   */
  drawRidge(w: Waystone) {
    const { ctx, view, theme } = this;
    const k = view.k;
    const x0 = w.x - 50;
    const x1 = w.x + 450;
    if (this.sx(x1) < -20 * k || this.sx(x0) > view.w + 20 * k) return;
    const gy = this.sy(0);
    ctx.fillStyle = mix(theme.ground, theme.skyHorizon, 0.16);
    ctx.beginPath();
    ctx.moveTo(this.sx(x0), gy);
    for (let i = 0; i <= 60; i++) {
      const x = x0 + ((x1 - x0) * i) / 60;
      const h = ridgeAt(w.x, x);
      // Broken rock along the crest, but a walkable ledge
      ctx.lineTo(this.sx(x), this.sy(h + (h > LEDGE * 0.9 ? Math.sin(x * 0.21) * 1.2 : 0)));
    }
    ctx.lineTo(this.sx(x1), gy);
    ctx.closePath();
    ctx.fill();
    // Seams in the rock face
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = Math.max(1, 0.8 * k);
    for (let i = 0; i < 11; i++) {
      const sx0 = w.x + 30 + i * 32;
      ctx.beginPath();
      ctx.moveTo(this.sx(sx0), this.sy(LEDGE - 8));
      ctx.lineTo(this.sx(sx0 + 8), this.sy(LEDGE * 0.5));
      ctx.lineTo(this.sx(sx0 + 3), this.sy(10));
      ctx.stroke();
    }
    // The ledge path along the top, pale against the rock
    ctx.strokeStyle = 'rgba(255, 240, 210, 0.45)';
    ctx.lineWidth = Math.max(1.2, 1.5 * k);
    ctx.beginPath();
    for (let i = 0; i <= 50; i++) {
      const x = w.x - 20 + (430 * i) / 50;
      const y = this.sy(ridgeAt(w.x, x));
      if (i === 0) ctx.moveTo(this.sx(x), y);
      else ctx.lineTo(this.sx(x), y);
    }
    ctx.stroke();
  }

  /**
   * Levels 5 and 6: a search party (a Ziphite guide in the wilderness of Ziph,
   * 23:23) or Saul's men coming round the mountain, walking up the road toward
   * David. Answered right, David is up on the ledge and they pass below him,
   * looking ahead and never up; answered wrong, he is caught on the road and
   * they close on him and strike.
   */
  drawSearchers(w: Waystone, sim: ChaseSim, t: number) {
    const k = this.view.k;
    const M = w.x + 200;
    // Walking slowly toward David, tied to his own position: right below him as he crosses the ledge
    const along = (dx: number) => searcherX(w, sim.x) + dx;
    const guideKind: Kind = w.kind === 'hide' && sim.tuning.theme === 'ziph-ridges' ? 'ziphite' : 'soldier';
    if (w.chargeAt !== undefined) {
      // Answered wrong with men behind David: they run down the road at the line and seize the
      // hindmost man; then they hold him on his knees where they caught him, and point out David
      const ks: Kind[] = [guideKind, 'soldier', 'soldier'];
      if (w.grabAt === undefined) {
        ks.forEach((kind, i) => {
          const x = w.raidX! + i * 16;
          if (this.sx(x) < -40 * k || this.sx(x) > this.view.w + 40 * k) return;
          this.figure(x, 0, { kind, pose: 'run', phase: x * 0.075 + i * 1.3, facing: -1, held: kind === 'soldier' ? 'javelin' : 'staff', glow: 0.5 });
        });
        return;
      }
      const gx = w.grabX!;
      const since = sim.time - w.grabAt;
      if (this.sx(gx + 40) < -60 * k || this.sx(gx - 30) > this.view.w + 40 * k) return;
      if (w.carried !== undefined) this.figure(gx, 0, { kind: 'follower', pose: 'kneel', facing: 1, alpha: 0.95 });
      // One holds him by the shoulder; one points up the road after David; one stands guard
      this.figure(gx - 12, 0, { kind: ks[1], pose: 'stand', facing: 1, held: 'javelin', glow: 0.25 });
      this.figure(gx + 16, 0, { kind: ks[0], pose: since > 0.4 ? 'point' : 'stand', facing: 1, t, held: ks[0] === 'soldier' ? 'javelin' : 'staff', glow: 0.35 });
      this.figure(gx + 34, 0, { kind: ks[2], pose: since > 0.7 && Math.sin(t * 2.2) > -0.3 ? 'point' : 'look', facing: 1, t: t + 1, held: 'javelin', glow: 0.25 });
      return;
    }
    const struck = w.sentry === 'struck';
    const beaten = w.sentry === 'beaten';
    const age = w.at !== undefined ? sim.time - w.at : 0;
    const kinds: Kind[] = [guideKind, 'soldier', 'soldier'];
    kinds.forEach((kind, i) => {
      let x = along(i * 20);
      let pose: FigureSpec['pose'] = 'walk';
      let facing: 1 | -1 = -1;
      if (struck) {
        // Seen on the road: they close on David and strike, then stand there shouting
        const from = M - (w.x - 18 - M) * 0.2 + i * 20;
        x = from + (w.x + 10 + i * 14 - from) * Math.min(1, age / 0.35);
        pose = age < 0.6 ? (i === 0 ? 'point' : 'throw') : 'point';
        facing = sim.x > x ? 1 : -1;
      } else if (beaten) {
        // Passing below the ledge: the guide peers into the rocks along the road, not up
        if (i === 0 && Math.sin(t * 1.3) > 0.4) pose = 'look';
      } else if (i === 0 && sim.x < M - 140) {
        pose = Math.sin(t * 1.3) > 0.3 ? 'point' : 'walk';
      }
      if (this.sx(x) < -40 * k || this.sx(x) > this.view.w + 40 * k) return;
      // A step nearer the viewer than the road, so they are seen to pass in front of the ridge
      this.figure(x, -7, {
        kind,
        pose,
        amount: 0.8,
        phase: x * 0.06 + i * 1.7,
        facing,
        t: t + i,
        held: kind === 'soldier' ? 'javelin' : 'staff',
        glow: w.state === 'active' ? 0.6 : struck && age < 0.8 ? 0.6 : 0.25,
      });
    });
  }

  /** A Philistine sentry in the road: spear levelled; knocked aside when beaten; thrusting when he strikes. */
  drawSentry(w: Waystone, sim: ChaseSim, t: number) {
    const x = w.x + 8;
    if (this.sx(x) < -40 * this.view.k || this.sx(x) > this.view.w + 40 * this.view.k) return;
    const past = sim.x > x + 4;
    if (w.kind === 'post') this.drawPost(x + 30);
    if (w.sentry === 'beaten' && w.kind === 'post') {
      // A border post (level 7): the watchman stands aside and waves the band through.
      this.figure(x + 16, 0, { kind: 'sentry', pose: past ? 'stand' : 'wave', t, held: 'javelin', facing: -1, alpha: 0.95 });
      return;
    }
    if (w.sentry === 'beaten') {
      // Knocked down beside the road, and left behind.
      this.figure(x + 18, 0, { kind: 'sentry', pose: 'prone', facing: 1, alpha: 0.9 });
      return;
    }
    const struck = w.sentry === 'struck';
    this.figure(x, 0, {
      kind: 'sentry',
      pose: struck && !past ? 'throw' : w.state === 'active' ? 'windup' : 'stand',
      amount: struck ? 0.8 : 0.6 + Math.sin(t * 3) * 0.05,
      held: 'javelin',
      facing: -1,
      glow: w.state === 'active' ? 0.8 : 0.3,
    });
  }

  /** A Philistine border post (level 7): a low watchtower of stacked stone with a pennant. */
  drawPost(x: number) {
    const { ctx, view, theme } = this;
    const k = view.k;
    const sx = this.sx(x);
    const gy = this.sy(0);
    ctx.fillStyle = mix(theme.building, '#000', 0.2);
    ctx.beginPath();
    ctx.moveTo(sx - 12 * k, gy);
    ctx.lineTo(sx - 10 * k, gy - 52 * k);
    ctx.lineTo(sx + 10 * k, gy - 52 * k);
    ctx.lineTo(sx + 12 * k, gy);
    ctx.closePath();
    ctx.fill();
    // Battlements and a window
    for (let i = -1; i <= 1; i++) ctx.fillRect(sx + (i * 7 - 2.5) * k, gy - 57 * k, 5 * k, 5 * k);
    ctx.fillStyle = 'rgba(255, 200, 130, 0.55)';
    ctx.fillRect(sx - 2 * k, gy - 38 * k, 4 * k, 6 * k);
    // The pennant of Gath
    ctx.strokeStyle = mix(theme.building, '#000', 0.3);
    ctx.lineWidth = Math.max(1, 1 * k);
    ctx.beginPath();
    ctx.moveTo(sx, gy - 57 * k);
    ctx.lineTo(sx, gy - 74 * k);
    ctx.stroke();
    ctx.fillStyle = '#b49ad8';
    ctx.beginPath();
    ctx.moveTo(sx, gy - 74 * k);
    ctx.lineTo(sx + 11 * k, gy - 70 * k);
    ctx.lineTo(sx, gy - 66 * k);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * A Philistine raid on a threshing floor outside Keilah (1 Samuel 23:1):
   * raiders loading sacks of grain onto a donkey. Driven off, they drop the
   * sacks and run; if they strike David, they get away with the grain.
   */
  drawRaid(w: Waystone, sim: ChaseSim, t: number) {
    const { ctx, view } = this;
    const k = view.k;
    const x = w.x + 20;
    const charging = w.chargeAt !== undefined;
    const carrying = w.grabAt !== undefined;
    // While they charge or carry a man off they may be far from their floor: draw them wherever they are
    const runX = carrying ? w.grabX! - RAID_CARRY_SPEED * (sim.time - w.grabAt!) : charging ? w.raidX! : x;
    const onScreen = (wx: number) => this.sx(wx) > -140 * k && this.sx(wx) < view.w + 160 * k;
    if (!onScreen(x) && !onScreen(runX) && !onScreen(runX + 80)) return;
    const age = w.at !== undefined ? sim.time - w.at : 0;
    const beaten = w.sentry === 'beaten';
    const struck = w.sentry === 'struck';
    // The threshing floor: a flat stone circle with its heap of grain
    const fx = this.sx(x + 34);
    const fy = this.sy(0);
    ctx.fillStyle = 'rgba(120, 100, 70, 0.55)';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 1.5 * k, 40 * k, 4 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    const heap = struck && !w.carried ? 0.45 : 1;
    ctx.fillStyle = '#d9b25a';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 22 * k * heap, 9 * k * heap, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 190, 0.5)';
    ctx.beginPath();
    ctx.ellipse(fx - 4 * k, fy - 6 * k * heap, 8 * k * heap, 2 * k * heap, 0, 0, Math.PI * 2);
    ctx.fill();

    // The volley (a right answer): arrows from David and his men up the road, one or more at each raider
    const vt = w.volleyAt !== undefined ? sim.time - w.volleyAt : -1;
    const hitAt = [Infinity, Infinity, Infinity];
    for (const a of w.volley ?? []) {
      const end = a.delay + a.flight;
      hitAt[a.raider] = Math.min(hitAt[a.raider], end);
      const u = (vt - a.delay) / a.flight;
      if (u < 0 || u >= 1) continue;
      const tx = x + a.raider * 20;
      const ax = a.x0 + (tx - a.x0) * u;
      const ah = a.h0 + (24 - a.h0) * u + Math.sin(u * Math.PI) * 14;
      const slope = (24 - a.h0) / Math.max(1, tx - a.x0) + (Math.cos(u * Math.PI) * Math.PI * 14) / Math.max(1, tx - a.x0);
      this.drawArrow(ax, ah, Math.atan2(-slope, 1), false, t);
    }
    // Sacks dropped where they stood, once they fall
    if (beaten || vt > 0.4) {
      ctx.fillStyle = '#7a5a34';
      for (const dx of [-10, 8, 30]) {
        ctx.beginPath();
        ctx.ellipse(this.sx(x + dx), fy - 2.5 * k, 4 * k, 3 * k, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // The donkey they are loading: it bolts up the road when they fall; it charges with them,
    // and goes off with them, on a wrong answer
    const firstFall = Math.min(...hitAt);
    if (charging || carrying) {
      const dx = runX + 62;
      if (onScreen(dx)) this.drawDonkey(dx, dx * 0.07, true, -1, true);
    } else if (vt >= firstFall) {
      const bolt = (vt - firstFall) * 210;
      this.drawDonkey(x + 80 + bolt, (x + bolt) * 0.07, true, 1, true);
    } else if (struck) {
      const dRun = age * 120;
      if (age < 2.4) this.drawDonkey(x + 80 + dRun, (x + dRun) * 0.07, true, 1, true);
    } else {
      this.drawDonkey(x + 80, x * 0.07, false, 1, true);
    }

    // Three raiders
    for (let i = 0; i < 3; i++) {
      const bx = x + i * 20;
      if (vt >= hitAt[i]) {
        // Struck by an arrow: down on his back where he stood
        const since = vt - hitAt[i];
        if (since < 0.25) this.figure(bx + since * 20, 0, { kind: 'sentry', pose: 'stumble', facing: -1, alpha: 1 });
        else this.figure(bx + 6, 0, { kind: 'sentry', pose: 'supine', facing: 1, alpha: 0.9 });
        continue;
      }
      if (charging || carrying) {
        // Running down the road at the line (leftward), then off with the man between them
        const rx = runX + i * 16;
        this.figure(rx, 0, { kind: 'sentry', pose: 'run', phase: rx * 0.075 + i * 1.3, facing: -1, held: i === 0 && !carrying ? 'javelin' : null, alpha: 1 });
        continue;
      }
      if (beaten || struck) {
        const run = age * (beaten ? 210 : 130) - (i === 0 && struck ? 60 : 0);
        const a = beaten ? Math.max(0, 1 - age / 1.3) : Math.max(0, 1 - age / 2.4);
        if (a <= 0) continue;
        const striking = struck && i === 0 && age < 0.45;
        this.figure(bx + Math.max(0, run), 0, {
          kind: 'sentry',
          pose: striking ? 'throw' : 'run',
          amount: 0.8,
          phase: (bx + run) * 0.075 + i,
          facing: striking ? -1 : 1,
          held: struck && !striking ? 'bundle' : striking ? 'javelin' : null,
          alpha: a,
        });
      } else {
        const alert = w.state === 'active' || sim.x > w.x - 260;
        this.figure(bx, 0, {
          kind: 'sentry',
          pose: alert ? (i === 0 ? 'windup' : 'look') : 'give',
          amount: 0.6,
          t: t + i,
          facing: -1,
          held: i === 0 ? 'javelin' : 'bundle',
          glow: w.state === 'active' ? 0.6 : 0,
        });
      }
    }
    // The man they took, carried off between the first two, struggling
    if (carrying && w.carried !== undefined) {
      const mx = runX + 8;
      this.figure(mx, 14 + Math.sin(sim.time * 14) * 1.2, { kind: 'follower', pose: 'prone', facing: -1, alpha: 0.95 });
    }
  }

  /**
   * Samuel and the company of prophets at Naioth (1 Samuel 19:20). Samuel
   * stands in front, lit warm white, with his name above him. `bless` (0–1)
   * raises his hand toward David.
   */
  drawNaioth(length: number, t: number, bless = 0) {
    const { ctx, view } = this;
    const x0 = length + NAIOTH_SAMUEL;
    if (this.sx(x0) > view.w + 80 * view.k) return;
    const people: [number, FigureSpec][] = [
      [x0 + 26, { kind: 'prophet', pose: 'sway', t: t + 1, facing: -1 }],
      [x0 + 44, { kind: 'prophet', pose: 'sway', t: t + 2.3, facing: -1 }],
      [x0 + 62, { kind: 'prophet', pose: 'stand', t, facing: -1 }],
    ];
    for (const [x, spec] of people) this.figure(x, 0, spec);

    // A warm light around Samuel
    const sx = this.sx(x0);
    const sy = this.sy(28);
    const r = 70 * view.k;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    const a = 0.16 + bless * 0.14 + Math.sin(t * 1.4) * 0.02;
    g.addColorStop(0, `rgba(246, 230, 190, ${a})`);
    g.addColorStop(1, 'rgba(246, 230, 190, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);

    this.figure(x0, 0, {
      kind: 'samuel',
      pose: bless > 0.2 ? 'bless' : 'stand',
      held: 'staff',
      facing: -1,
      t,
      glow: 0.45 + bless * 0.4,
    });

    // Name label
    const ly = this.sy(68);
    ctx.save();
    ctx.font = `500 ${Math.max(10, 5.2 * view.k)}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(246, 236, 210, 0.92)';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 6;
    ctx.fillText('S A M U E L', sx, ly);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(246, 236, 210, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, ly + 4 * view.k);
    ctx.lineTo(sx, this.sy(58));
    ctx.stroke();
    ctx.restore();
  }

}
