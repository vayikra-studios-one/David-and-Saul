/**
 * Level 4: Hereth to Keilah (1 Samuel 22:5–23:13).
 *
 *   Opening   In the stronghold in Moab by night the prophet Gad tells David to
 *             go into Judah; he goes into the forest of Hereth (22:5). There
 *             Abiathar reaches him with the ephod (22:20–23; 23:6). Word comes
 *             that the Philistines are robbing Keilah's threshing floors
 *             (23:1); the men are afraid (23:3); the Lord says, Go (23:4).
 *   Battle    Defend Keilah: at each threshing floor a raiding party. A right
 *             answer and David's men shoot them down, and more men rally to
 *             David (the band grows toward six hundred).
 *   Keilah    David saves the town (23:5). Saul hears (23:7). By the ephod
 *             David asks two questions (23:11–12): each answered right is the
 *             Lord's reply in time to act on, a ruse for the escape. The
 *             townsmen begin to shut the gates.
 *   Escape    Out into the hills with Saul's scouts behind (dramatised): his advance
 *             guard has seen the band leave, while Saul and his army are still
 *             on the march to besiege the town (23:8).
 *             Each ruse sends men to draw the pursuit off: a waystone passed
 *             without a question. Nothing of the ruses is said or shown
 *             until after Keilah.
 *   Ending    The band of about six hundred scatters (23:13) and the scouts turn
 *             back; Saul arrives with his army at Keilah's gate, is told David
 *             has escaped, and halts the expedition.
 */
import type { ChaseTuning } from '../../../../content/schema';
import type { FigureSpec } from './characters';
import { launch, lerp, say, seg, sequence, smooth, walk, type Handover, type Part, type Segment } from './level2';
import type { CueApi, Cutscene, Prop, SceneActor } from './scene';
import { FOLLOWER_GAP, FOLLOWER_START } from './chase';

export const L4 = {
  speed: 150,
  startLead: 160,
  /**
   * Timed against the narration: with four waystones this leaves about six seconds of running
   * between one answer and the next question (it was ten, with the road at 6200).
   */
  length: 4400,
  zoom: 0.8,
};

const tuning = (t: Partial<ChaseTuning> & Pick<ChaseTuning, 'theme' | 'seed'>): ChaseTuning => ({
  length: L4.length,
  baseSpeed: L4.speed,
  startLead: L4.startLead,
  strikes: 3,
  ...t,
});

/** Questions asked at the ephod between the battle and the escape. */
export const EPHOD_QUESTIONS = 2;
/** Waystones on the escape (each ruse won at the ephod lets one be passed without a question). */
export const ESCAPE_MAX = 4;

export const SEGMENTS4: Segment[] = [
  {
    tuning: tuning({ theme: 'keilah-harvest', seed: 2401, pursuer: 'none' }),
    count: 4,
    kinds: ['raid', 'raid', 'raid', 'raid'],
    townEnd: -1e9,
    secondTown: [L4.length - 1500, L4.length + 800], // Keilah
    routeFrom: 0,
    routeTo: 0.5,
    brief: 'brief_l4a',
    sky: { from: 0.24, to: 'keilah-harvest' },
    options: { archer: true, band: 400 } as Segment['options'],
    zoom: L4.zoom,
  },
  {
    // Saul's scouts, his advance guard, have seen the band leave Keilah and come after it; Saul
    // and his army are still on the march toward the town (23:8)
    tuning: tuning({ theme: 'judah-dusk', seed: 2402, pursuer: 'scouts', escort: 2 }),
    count: ESCAPE_MAX,
    kinds: ['spear', 'spear', 'spear', 'spear'],
    townEnd: 700, // leaving Keilah
    secondTown: [0, 0],
    routeFrom: 0.5,
    routeTo: 1,
    brief: 'brief_l4b',
    sky: { from: 'judah-dusk', to: 'judah-dusk' },
    options: { archer: true },
    zoom: L4.zoom,
  },
];

/** Deceleration to a stop at `stop`, from `from` at speed `v`. */
function glide(t: number, from: number, stop: number, v: number) {
  const d = Math.max(1, stop - from);
  const T = (2 * d) / v;
  const u = Math.min(1, t / T);
  return { x: from + d * (1 - (1 - u) * (1 - u)), moving: u < 1 };
}

const man = (x: number, i: number, spec: Partial<FigureSpec>): SceneActor => ({
  x,
  spec: { kind: 'follower', pose: 'stand', facing: 1, alpha: 0.92, phase: x * 0.07 + i, ...spec } as FigureSpec,
});

// ─────────────────────────────────────────────── opening

/**
 * The camp in the stronghold of Moab by night: a rock face behind, tents, bedrolls, kit and
 * shields laid by, spears stacked, a pot on the fire, Moab's own fires far off, fireflies.
 */
const STRONGHOLD_CAMP: Prop[] = [
  { type: 'cliff', x0: -360, x1: -190 },
  { type: 'farFires', x0: -320, x1: 340, seed: 4 },
  { type: 'tent', x: -150, w: 54 },
  { type: 'tent', x: 140 },
  { type: 'tent', x: 205, w: 58 },
  { type: 'spearStack', x: -112 },
  { type: 'shields', x: 112, n: 3 },
  { type: 'bedroll', x: -100 },
  { type: 'bedroll', x: 100 },
  { type: 'gear', x: -126, seed: 0 },
  { type: 'gear', x: -92, seed: 3 },
  { type: 'gear', x: 22, seed: 2 },
  { type: 'gear', x: 92, seed: 4 },
  { type: 'gear', x: 160, seed: 1 },
  { type: 'campfire', x: 0 },
  { type: 'pot', x: 2 },
  { type: 'fireflies', x0: -260, x1: 260, seed: 3 },
];

/**
 * The camp in the forest of Hereth: tents among the trees, a donkey grazing, spears stacked,
 * shields on a log, kit strewn, a small fire, and fireflies in the dark under the leaves.
 */
const HERETH_CAMP: Prop[] = [
  { type: 'tent', x: -170, w: 52 },
  { type: 'tent', x: 150 },
  { type: 'tent', x: 215, w: 56 },
  { type: 'donkey', x: -215, facing: 1, phase: 0 },
  { type: 'spearStack', x: -130 },
  { type: 'shields', x: 112, n: 3 },
  { type: 'bedroll', x: 175 },
  { type: 'gear', x: -150, seed: 3 },
  { type: 'gear', x: -112, seed: 2 },
  { type: 'gear', x: 30, seed: 0 },
  { type: 'gear', x: 104, seed: 1 },
  { type: 'gear', x: 132, seed: 4 },
  { type: 'campfire', x: 72 },
  { type: 'fireflies', x0: -280, x1: 280, seed: 9 },
];

export function intro4(): Cutscene {
  // 1. The stronghold in Moab, by night: Gad's word.
  const stronghold: Part = {
    duration: 13,
    frame(t, view) {
      const leave = seg(t, 10.8, 13);
      const actors: SceneActor[] = [];
      const seats = [-78, -62, -46, 34, 50, 66, 82];
      seats.forEach((x, i) => {
        const w = walk(t, 10.8 + i * 0.08, 13, x, x - 260);
        actors.push(man(w.x, i, { pose: leave > 0 ? 'run' : 'sit', facing: leave > 0 ? -1 : x < 0 ? 1 : -1, phase: w.phase }));
      });
      const g = walk(t, 1.5, 4.4, 240, 58);
      actors.push({
        x: t < 10.8 ? g.x : walk(t, 10.8, 13, 58, 240).x,
        spec: { kind: 'prophet', pose: g.moving ? 'run' : t > 4.4 && t < 8.8 ? 'point' : 'stand', phase: g.phase * 0.6, facing: t < 10.8 ? -1 : 1, held: 'staff', t },
        label: 'Gad',
      });
      const dw = walk(t, 10.8, 13, -16, -270);
      actors.push({
        x: t < 10.8 ? -16 : dw.x,
        spec: { kind: 'david', pose: t < 5 ? 'sit' : t > 9 && t < 10 ? 'bow' : leave > 0 ? 'run' : 'stand', amount: 0.7, facing: t < 10.8 ? 1 : -1, phase: dw.phase },
      });
      return {
        camX: 0 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'moab-night' },
        props: STRONGHOLD_CAMP,
        actors,
        letterbox: 1,
        fade: 1 - seg(t, 0, 1.2) + smooth(seg(t, 12.2, 13)),
        title: t > 0.4 && t < 2.8 ? 'The stronghold in Moab' : undefined,
      };
    },
    cues: [
      { at: 4.6, run: say('l4_gad', true) },
      { at: 9.4, run: say('l4_hereth') },
    ],
  };

  // 2. The forest of Hereth: Abiathar arrives with the ephod; news of Keilah.
  const hereth: Part = {
    duration: 21.5,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      [-96, -80, 44, 62, 80, 98].forEach((x, i) => actors.push(man(x, i, { facing: x < 0 ? 1 : -1, pose: t > 12.6 && i > 2 ? 'look' : 'stand' })));
      const a = walk(t, 1.0, 4.0, -240, -30);
      actors.push({
        x: a.x,
        spec: { kind: 'priest', pose: a.moving ? 'run' : t < 7.2 ? 'kneel' : 'stand', phase: a.phase * 0.7, facing: 1, held: 'bundle' },
        label: 'Abiathar',
      });
      const dav: FigureSpec =
        t > 4.2 && t < 5.2 ? { kind: 'david', pose: 'give', facing: -1 } : t > 7.2 && t < 10.4 ? { kind: 'david', pose: 'embrace', facing: -1 } : { kind: 'david', pose: t > 12.8 ? 'look' : 'stand', facing: t > 12.8 ? 1 : -1 };
      actors.push({ x: -8, spec: dav });
      const m = walk(t, 11.0, 12.6, 250, 26);
      if (t > 11) actors.push(man(m.x, 9, { pose: m.moving ? 'run' : 'point', facing: m.moving ? -1 : -1, phase: m.phase }));
      return {
        camX: 0 - view.span * 0.5,
        backdrop: { kind: 'forest' },
        props: HERETH_CAMP,
        actors,
        letterbox: 1,
        fade: 0,
        title: t > 0.3 && t < 2.6 ? 'The forest of Hereth' : undefined,
      };
    },
    cues: [
      { at: 5.0, run: say('l4_safe', true) },
      { at: 12.8, run: say('l4_keilah') },
    ],
  };

  // 3. The men are afraid; David asks again; the Lord answers, Go.
  const inquire: Part = {
    duration: 16,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const cheer = t > 13.9;
      [-96, 44, 62, 80, 98, 116].forEach((x, i) => actors.push(man(x, i, { facing: -1, pose: cheer ? 'wave' : i === 1 && t > 0.8 && t < 7 ? 'shrug' : 'stand', t: t + i })));
      actors.push({ x: -34, spec: { kind: 'priest', pose: t > 7 && t < 14 ? 'give' : 'stand', facing: 1, held: 'bundle' }, label: 'Abiathar' });
      actors.push({
        x: -8,
        spec: { kind: 'david', pose: t > 7.2 && t < 13.9 ? 'kneel' : cheer ? 'point' : 'look', facing: cheer ? 1 : 1, t },
      });
      return {
        camX: 10 - view.span * 0.5,
        backdrop: { kind: 'forest' },
        props: [...HERETH_CAMP, { type: 'beam', x: -8, amount: smooth(seg(t, 8.0, 9.2)) * (1 - smooth(seg(t, 13.6, 14.6))) }],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, 14.8, 16)),
      };
    },
    cues: [
      { at: 1.0, run: say('l4_afraid', true) },
      { at: 8.4, run: say('l4_arise') },
    ],
  };
  return { ...sequence('l4-intro', [stronghold, hereth, inquire], ['l4_gad', 'l4_hereth', 'l4_safe', 'l4_keilah', 'l4_afraid', 'l4_arise']), endsDark: true };
}

// ─────────────────────────────────────────────── Keilah and the ephod

export function keilahScene(from: Handover, men: number, state: { right: number }): Cutscene {
  const L = L4.length;
  const v = L4.speed;
  const GATE = L + 230;

  // 1. The town saved: the people come out to meet them.
  const saved: Part = {
    duration: 8,
    frame(t, view) {
      const g = glide(t, L, L + 150, v);
      const actors: SceneActor[] = [];
      for (let i = 0; i < men; i++) {
        const mg = glide(t, L - FOLLOWER_START - i * FOLLOWER_GAP, L + 110 - i * 18, v);
        actors.push(man(mg.x, i, { pose: mg.moving ? 'run' : 'stand' }));
      }
      actors.push({ x: g.x, spec: { kind: 'david', pose: g.moving ? 'run' : t > 3 ? 'wave' : 'stand', phase: from.runPhase + (g.x - L) * 0.075, held: 'bow', t } });
      const props: Prop[] = [
        { type: 'citygate', x: GATE, shut: 0 },
        {
          type: 'crowd',
          people: Array.from({ length: 7 }, (_, i) => {
            const c = walk(t, 1.4 + i * 0.2, 3.4 + i * 0.2, GATE - 10 + i * 8, GATE - 60 + i * 12);
            return { x: c.x, i: 30 + i, moving: c.moving, dir: -1 as const, arm: t > 3.5 ? 2.2 + Math.sin(t * 6 + i) * 0.5 : 0.3 };
          }),
        },
      ];
      const target = (L + 150 + GATE) / 2 - view.span * 0.5;
      return {
        camX: from.camX + (target - from.camX) * (1 - Math.exp(-t / 1.2)),
        backdrop: { kind: 'theme', theme: 'keilah-harvest', town: true },
        props,
        actors,
        letterbox: 1 - Math.exp(-t / 0.6),
        fade: 0,
      };
    },
    cues: [{ at: 1.4, run: say('l4_saved', true) }],
  };

  // 2. Meanwhile at Gibeah: Saul hears, and calls up his army.
  const saul: Part = {
    duration: 8.4,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      for (let i = 0; i < 6; i++) {
        const m = walk(t, 0.4 + i * 0.25, 3.6 + i * 0.25, -260 - i * 22, -120 - i * 20);
        actors.push({ x: m.x, spec: { kind: 'soldier', pose: m.moving ? 'run' : 'stand', phase: m.phase, held: 'javelin', alpha: 0.9 } });
      }
      actors.push({ x: 0, spec: { kind: 'saul', pose: t > 1 && t < 6.6 ? 'point' : 'stand', held: t > 1 && t < 6.6 ? null : 'javelin', facing: -1, glow: 0.7 } });
      return {
        camX: -70 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'gibeah-day', town: true },
        props: [{ type: 'palace', x: -40, w: 240, style: 'saul' }],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, 7.6, 8.4)),
        title: t > 0.2 && t < 2.2 ? 'Gibeah' : undefined,
      };
    },
    cues: [{ at: 1.0, run: say('l4_saulhears', true) }],
  };

  // 3. Inside Keilah at evening: the two questions at the ephod, then out before the gates shut.
  const RUN = 12.0;
  const TOWN_GATE = 150;
  const ephod: Part = {
    duration: 19,
    frame(t, view) {
      const actors: SceneActor[] = [];
      // How fast the townsmen shut the gates: slower with each answer understood in time
      const rate = [0.24, 0.14, 0.085][Math.min(2, state.right)];
      const shut = Math.min(1, Math.max(0, (t - 12.6) * rate));
      const runU = seg(t, RUN, RUN + 4);
      const dx = t < RUN ? 0 : launch(runU, 330, 4, v);
      // Abiathar stands well apart from David with the ephod (not at his elbow)
      actors.push({ x: -50 + (t < RUN ? 0 : dx * 0.9), spec: { kind: 'priest', pose: t < RUN ? (t > 0.5 && t < 11 ? 'give' : 'stand') : 'run', phase: dx * 0.07, facing: 1, held: 'bundle' }, label: 'Abiathar' });
      for (let i = 0; i < 6; i++) {
        const x = -78 - i * 14 + (t < RUN + 0.3 ? 0 : launch(seg(t, RUN + 0.3, RUN + 4.6), 380, 4.3, v));
        actors.push(man(x, i, { pose: t < RUN + 0.3 ? 'stand' : 'run', facing: 1, alpha: 0.9 }));
      }
      actors.push({
        x: dx,
        spec: { kind: 'david', pose: t < RUN ? (t > 3.4 && t < 10.4 ? 'kneel' : 'stand') : 'run', phase: dx * 0.075, facing: t < RUN ? -1 : 1, held: 'bow' },
      });
      // The men of Keilah, going to the gate to shut it
      for (let i = 0; i < 2; i++) {
        const g = walk(t, 11.0 + i * 0.3, 12.6 + i * 0.3, -150 - i * 20, TOWN_GATE - 18 + i * 36);
        actors.push({ x: g.x, spec: { kind: 'guest', pose: g.moving ? 'run' : 'give', phase: g.phase, facing: i ? -1 : 1, alpha: 0.9 } });
      }
      // Nothing is said of ruses here: the escape's briefing tells of them
      const verdict = state.right === 2 ? 'Out before the gates shut' : state.right === 1 ? 'Out as the gates close' : 'Through the closing gates';
      return {
        camX: 40 - view.span * 0.5 + smooth(runU) * 110,
        backdrop: { kind: 'theme', theme: 'judah-dusk', town: true },
        props: [
          { type: 'citygate', x: TOWN_GATE, shut },
          { type: 'crowd', people: [-170, -140, -110].map((x, i) => ({ x, i: 40 + i, dir: 1 as const })) },
        ],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, 17.6, 19)),
        title: t > 12.4 && t < 15.6 ? verdict : undefined,
      };
    },
    cues: [
      { at: 0.8, run: say('l4_ask1', true) },
      { at: 3.6, ask: true, run: (a: CueApi) => a.ask((ok) => (state.right += ok ? 1 : 0)) },
      { at: 4.0, run: say('l4_come', true) },
      { at: 6.0, run: say('l4_ask2') },
      { at: 9.8, ask: true, run: (a: CueApi) => a.ask((ok) => (state.right += ok ? 1 : 0)) },
      { at: 10.2, run: say('l4_deliver', true) },
      { at: 12.8, run: (a: CueApi) => a.sfx('soldiers') },
    ],
  };
  // The scene starts inside the town (x = 0 there); only the first part uses the chase's coordinates.
  return { ...sequence('l4-keilah', [saved, saul, { ...ephod, xfade: 1.0 }], ['l4_saved', 'l4_saulhears', 'l4_ask1', 'l4_come', 'l4_ask2', 'l4_deliver']), endsDark: true };
}

// ─────────────────────────────────────────────── ending

export function hillsScene(from: Handover, men: number): Cutscene {
  const L = L4.length;
  const v = L4.speed;
  const stop = L + 120;
  // 1. The band scatters into the hills.
  const scatter: Part = {
    duration: 11.5,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const g = glide(t, L, stop, v);
      const band = Math.max(6, men + 6);
      for (let i = 0; i < band; i++) {
        const baseX = stop - 30 - i * 14;
        const mg = glide(t, L - FOLLOWER_START - i * FOLLOWER_GAP, baseX, v);
        const dir = i % 3 === 0 ? -1 : 1;
        // Each runs right off the edge of the picture (no fading), at a run's pace
        const t0 = 2.4 + (i % 5) * 0.35;
        const gone = view.span * 0.75 + 80 + (i % 4) * 30;
        const ru = Math.max(0, t - t0);
        const dist = Math.min(gone, ru < 0.5 ? (v * ru * ru) / 1.0 : v * (ru - 0.25));
        const x = (t < 2.4 ? mg.x : baseX) + dir * dist;
        if (dist >= gone) continue;
        actors.push(man(x, i, { pose: mg.moving || ru > 0 ? 'run' : 'stand', facing: ru > 0 ? (dir as 1 | -1) : 1, phase: x * 0.075 + i }));
      }
      // The scouts come up behind, see the band scatter, and turn back to tell Saul
      const sc = glide(t, L - from.lead, L - from.lead + 70, v);
      for (let k = 2; k >= 0; k--) {
        const x0 = sc.x - k * 20;
        const x = t < 3.6 ? x0 : x0 - (t - 3.6) * 170;
        const ph = from.runPhase * 1.02 + 1.3 + k * 1.7 + (x - (L - from.lead - k * 20)) * 0.075;
        actors.push({ x, spec: { kind: 'soldier', pose: sc.moving || t >= 3.6 ? 'run' : 'look', phase: ph, held: 'javelin', facing: t >= 3.6 ? -1 : 1, alpha: k ? 0.88 : 1, glow: 0.3 } });
      }
      const off = walk(t, 8.4, 11.5, stop, stop + 300);
      actors.push({ x: t < 8.4 ? g.x : off.x, spec: { kind: 'david', pose: g.moving || off.moving ? 'run' : t > 1.6 && t < 3.4 ? 'wave' : 'look', phase: (t < 8.4 ? g.x : off.x) * 0.075, facing: t > 1.6 && t < 8.4 ? -1 : 1, held: 'bow', t } });
      const target = stop - 40 - view.span * 0.5;
      return {
        camX: from.camX + (target - from.camX) * (1 - Math.exp(-t / 1.2)),
        backdrop: { kind: 'theme', theme: 'judah-dusk' },
        props: [],
        actors,
        letterbox: 1 - Math.exp(-t / 0.6),
        fade: 0,
      };
    },
    cues: [{ at: 1.0, run: say('l4_scatter', true) }],
  };
  // 2. Saul arrives with his army at Keilah's gate; a scout runs in and tells him David has
  //    escaped; Saul halts the expedition and the army turns back (23:13).
  const halt: Part = {
    duration: 12.6,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const back = seg(t, 7.6, 12.6);
      const march = walk(t, 0, 3.2, -260, 0);
      for (let i = 0; i < 8; i++) {
        const x = march.x - 70 - i * 20 - back * 220;
        actors.push({ x, spec: { kind: 'soldier', pose: march.moving || back > 0 ? 'walk' : 'stand', phase: x * 0.075 + i, held: 'javelin', facing: back > 0 ? -1 : 1, alpha: 0.88 } });
      }
      const sx = march.x - 40 - back * 220;
      actors.push({
        x: sx,
        spec: { kind: 'saul', pose: march.moving || back > 0 ? 'walk' : t > 5.6 ? 'look' : 'stand', phase: sx * 0.075, facing: back > 0 ? -1 : 1, held: 'javelin', glow: 0.5 },
        label: t > 1 && t < 4 ? 'Saul' : undefined,
      });
      // A scout comes out of the hills from the right to tell him
      const m = walk(t, 3.0, 5.0, 300, sx + 30);
      const mx = t < 7.6 ? m.x : m.x - back * 220;
      actors.push({ x: mx, spec: { kind: 'soldier', pose: m.moving || back > 0 ? 'run' : 'point', phase: m.phase, facing: back > 0 ? -1 : -1, t }, label: t > 4 && t < 7.6 ? 'A scout' : undefined });
      return {
        camX: 40 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'judah-dusk', town: true },
        props: [{ type: 'citygate', x: 150, shut: 1 }],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, 11.6, 12.6)),
        title: t > 0.4 && t < 3.0 ? 'Keilah’s gate' : undefined,
      };
    },
    cues: [{ at: 5.2, run: say('l4_halted', true) }],
  };
  return sequence('l4-hills', [scatter, halt], ['l4_scatter', 'l4_halted']);
}

export const lerp4 = lerp;
