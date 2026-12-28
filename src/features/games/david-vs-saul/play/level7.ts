/**
 * Level 7: the wilderness of Ziph to Gath and Ziklag (1 Samuel 26:1–27:7). The last level.
 *
 *   Opening   The Ziphites come to Saul at Gibeah again (26:1); Saul goes down
 *             to the wilderness of Ziph with three thousand chosen men (26:2).
 *   Chase A   Through the wilderness of Ziph at dusk toward the hill of Hachilah:
 *             Saul throws from behind; search parties come up the road, and a
 *             right answer takes the band up into the rocks as they pass below.
 *   The camp  Saul encamps on the hill; David sends out spies and sees where
 *             Saul lies (26:3–5). "Who will go down with me?" "I will" (26:6).
 *             By night through the sleeping camp (26:7): three questions as they
 *             step past the sleepers; a wrong one and a sleeper stirs (a life,
 *             never the last). Abishai: "let me strike him" (26:8), and the
 *             player chooses. Letting him strike, David stops his arm. Either
 *             way David's words follow (26:9–11), and they take the spear and the
 *             jug of water; a deep sleep from the LORD is on the camp (26:12).
 *             From the hilltop across the valley David calls to Abner (26:13–16);
 *             Saul: "I have sinned. Return, my son David" (26:17–25). Then David
 *             says in his heart that he will escape to the Philistines (27:1).
 *   The road  West at dawn into Philistine land (Saul has gone home, 26:25): no one
 *             chases; Achish's border posts bar the road, and right answers get the
 *             band through (a game device).
 *   Ending    To Achish at Gath with six hundred men (27:2); Saul seeks him no
 *             more (27:4); David asks for a town, and Achish gives him Ziklag
 *             (27:5–6).
 */
import type { ChaseTuning } from '../../../../content/schema';
import { lineAudioSeconds } from './audio';
import type { FigureSpec } from './characters';
import { FOLLOWER_GAP, FOLLOWER_START } from './chase';
import { say, seg, sequence, smooth, walk, type Handover, type Part, type Segment } from './level2';
import { cliffHeight, type CueApi, type Cutscene, type Prop, type SceneActor } from './scene';

export const L7 = {
  speed: 150,
  startLead: 160,
  length: 6400,
  zoom: 0.8,
};

const tuning = (t: Partial<ChaseTuning> & Pick<ChaseTuning, 'theme' | 'seed'>): ChaseTuning => ({
  length: L7.length,
  baseSpeed: L7.speed,
  startLead: L7.startLead,
  strikes: 3,
  ...t,
});

/** Where the first chase ends (the hill of Hachilah) and where the last one reaches Gath, as shares of the route. */
export const HACHILAH_AT = 0.45;
export const GATH_AT = 0.92;
/** Questions asked in the camp while David and Abishai step past the sleepers. */
export const CAMP_QUESTIONS = 3;

export const SEGMENTS7: Segment[] = [
  {
    tuning: tuning({ theme: 'ziph-dusk', seed: 2701, pursuer: 'saul', escort: 5 }),
    count: 4,
    kinds: ['spear', 'hide', 'spear', 'hide'],
    townEnd: -1e9,
    secondTown: [0, 0],
    routeFrom: 0,
    routeTo: HACHILAH_AT,
    brief: 'brief_l7a',
    sky: { from: 'ziph-dusk', to: 'ziph-dusk' },
    options: { archer: true },
    zoom: L7.zoom,
  },
  {
    // Saul has gone home (26:25): no one chases now. The last stretch is the road into Philistine
    // land, past Achish's border posts; a right answer and the watchmen let the band through.
    tuning: tuning({ theme: 'philistia-dawn', seed: 2702, pursuer: 'none', baseSpeed: 160 }),
    count: 3,
    kinds: ['post', 'post', 'post'],
    townEnd: -1e9,
    secondTown: [0, 0],
    routeFrom: HACHILAH_AT,
    routeTo: GATH_AT,
    brief: 'brief_l7c',
    sky: { from: 'philistia-dawn', to: 'lowland-day' },
    options: { archer: true },
    zoom: L7.zoom,
  },
];

/** A line's length in seconds (the recorded length, or a fallback before audio exists). */
const sec = (key: string, fallback: number) => lineAudioSeconds(key) || fallback;

/** Lines one after another: the start of each, and when the last one ends. */
function lineup(start: number, keys: [string, number][], gap = 0.5) {
  const at: Record<string, number> = {};
  let t = start;
  for (const [k, fb] of keys) {
    at[k] = t;
    t += sec(k, fb) + gap;
  }
  return { at, end: t };
}

/** Height of the top of a `cliff` prop at `x` (the same outline scene.ts draws). */
function cliffTop(x: number, x0: number, x1: number) {
  return cliffHeight((x - x0) / (x1 - x0));
}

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

export function intro7(): Cutscene {
  const zAt = 3.8;
  const G = zAt + sec('l7_ziphites', 4.1) + 2.2;
  // 1. Gibeah: the Ziphites come again.
  const gibeah: Part = {
    duration: G,
    frame(t, view) {
      const actors: SceneActor[] = [];
      for (let i = 0; i < 3; i++) {
        const z = walk(t, 0.6 + i * 0.3, 3.4 + i * 0.3, 280 + i * 22, 70 + i * 22);
        actors.push({
          x: z.x,
          spec: { kind: 'ziphite', pose: z.moving ? 'run' : i === 0 && t > zAt ? 'point' : 'stand', phase: z.phase, facing: -1, t: t + i },
          label: i === 0 && t > 1 ? 'The Ziphites' : undefined,
        });
      }
      for (let i = 0; i < 4; i++) actors.push({ x: -120 - i * 20, spec: { kind: 'soldier', pose: 'stand', held: 'javelin', facing: 1, alpha: 0.88 } });
      actors.push({ x: 0, spec: { kind: 'saul', pose: t > zAt + 2 ? 'point' : 'look', held: 'javelin', facing: 1, glow: 0.6 } });
      return {
        camX: 40 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'gibeah-day', town: true },
        props: [{ type: 'palace', x: -60, w: 240, style: 'saul' }],
        actors,
        letterbox: 1,
        fade: 1 - seg(t, 0, 1.2) + smooth(seg(t, G - 1, G)),
        title: t > 0.3 && t < 3 ? 'Again, at Gibeah' : undefined,
      };
    },
    cues: [{ at: zAt, run: say('l7_ziphites', true) }],
  };

  // 2. Down to the wilderness of Ziph with three thousand chosen men.
  const CH = 1 + sec('l7_chosen', 10.6) + 2.2;
  const chosen: Part = {
    duration: CH,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const march = t * 26;
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 9; i++) {
          const x = -40 - i * 24 - row * 9 + march;
          actors.push({ x, h: row * 3, spec: { kind: 'soldier', pose: 'walk', phase: x * 0.075 + row, held: 'javelin', facing: 1, alpha: 0.6 + row * 0.15 } });
        }
      }
      const sx = 10 + march;
      actors.push({ x: sx, spec: { kind: 'saul', pose: 'walk', phase: sx * 0.075, held: 'javelin', facing: 1, glow: 0.6 } });
      return {
        camX: march - 40 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'ziph-dusk' },
        props: [],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, CH - 1, CH)),
        title: t > 0.4 && t < 3.4 ? 'The wilderness of Ziph' : undefined,
        note: t > 0.4 && t < 3.4 ? 'Three thousand chosen men' : undefined,
      };
    },
    cues: [{ at: 1.0, run: say('l7_chosen', true) }],
  };
  return { ...sequence('l7-intro', [gibeah, chosen], ['l7_ziphites', 'l7_chosen']), endsDark: true };
}

// ─────────────────────────────────────────────── the camp by night, the hilltop

interface CampState {
  /** A wrong answer while they stepped through: a sleeper stirred. */
  stirred: boolean[];
  strike: boolean;
  decided: boolean;
}

export function campScene(from: Handover, men: number): Cutscene {
  const L = L7.length;
  const v = L7.speed;
  const stop = L + 120;
  const band = Math.max(5, Math.min(9, men + 3));
  const state: CampState = { stirred: [], strike: false, decided: false };

  // 1. Dusk: the band halts in the wilderness; the spies come back.
  const SP = 1.4;
  const dusk1 = SP + sec('l7_spies', 11.6) + 1.6;
  const dusk: Part = {
    duration: dusk1,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const g = glide(t, L, stop, v);
      for (let i = 0; i < band; i++) {
        const mg = glide(t, L - FOLLOWER_START - i * FOLLOWER_GAP, stop - 30 - i * 16, v);
        actors.push(man(mg.x, i, { pose: mg.moving ? 'run' : i % 3 === 0 ? 'sit' : 'stand', facing: i % 2 ? 1 : -1 }));
      }
      actors.push({ x: g.x, spec: { kind: 'david', pose: g.moving ? 'run' : 'look', phase: from.runPhase + (g.x - L) * 0.075, held: 'bow', t } });
      // Two spies run back in
      for (let i = 0; i < 2; i++) {
        const s = walk(t, SP + 3 + i * 0.4, SP + 6 + i * 0.4, stop + 280 + i * 20, stop + 30 + i * 16);
        actors.push(man(s.x, 20 + i, { pose: s.moving ? 'run' : 'point', facing: -1, phase: s.phase }));
      }
      const target = stop - 40 - view.span * 0.5;
      return {
        camX: from.camX + (target - from.camX) * (1 - Math.exp(-t / 1.2)),
        backdrop: { kind: 'theme', theme: 'ziph-dusk' },
        // The band makes camp for the night where it halts; Saul's fires are seen far off
        props: [
          { type: 'farFires', x0: stop + 160, x1: stop + 600, seed: 7 },
          { type: 'campfire', x: stop - 56 },
          { type: 'bedroll', x: stop - 110 },
          { type: 'bedroll', x: stop + 6 },
          { type: 'spearStack', x: stop - 150 },
          { type: 'shields', x: stop - 200, n: 2 },
          { type: 'gear', x: stop - 84, seed: 3 },
          { type: 'gear', x: stop - 20, seed: 0 },
          { type: 'fireflies', x0: stop - 260, x1: stop + 160, seed: 11 },
        ],
        actors,
        letterbox: 1 - Math.exp(-t / 0.6),
        fade: smooth(seg(t, dusk1 - 0.8, dusk1)),
        title: t > 1.4 && t < 4.4 ? 'The Hill of Hachilah' : undefined,
      };
    },
    cues: [{ at: SP, run: say('l7_spies', true) }],
  };

  // The camp on the hill of Hachilah, shared by the night parts: tents round Saul's, fires near and far,
  // sleepers on their backs with their spears planted beside them, and their kit on the ground.
  const SAUL = 230;
  /** How close the camera comes in the camp and on the hill (above 1: nearer). */
  const CLOSE = 1.7;
  const SPEAR_AT = SAUL + 22;
  const JUG_AT = SAUL + 30;
  const sleepers = [-180, -146, -112, -70, -36, 4, 40, 92, 126, 160, SAUL + 64, SAUL + 96, SAUL + 132];
  const campProps = (taken: boolean, shift = 0): Prop[] => {
    const props: Prop[] = [
      { type: 'farFires', x0: -400 + shift, x1: 700 + shift, seed: 3 },
      { type: 'fireflies', x0: -300 + shift, x1: 420 + shift, seed: 13 },
      { type: 'tent', x: -210 + shift },
      { type: 'tent', x: -60 + shift, w: 54 },
      { type: 'tent', x: 70 + shift },
      { type: 'tent', x: SAUL + 10 + shift, royal: true },
      { type: 'tent', x: SAUL + 170 + shift, w: 52 },
      // The fires burn in the open spaces between the sleepers, so none is hidden behind them
      { type: 'campfire', x: -93 + shift },
      { type: 'campfire', x: 66 + shift },
      { type: 'campfire', x: SAUL + 80 + shift },
    ];
    sleepers.forEach((x, i) => {
      if (Math.abs(x - SAUL) > 4) props.push({ type: 'standingSpear', x: x + shift + 14 });
      props.push({ type: 'gear', x: x + shift - 14, seed: i * 7 + 1 });
    });
    if (!taken) {
      props.push({ type: 'royalSpear', x: SPEAR_AT + shift });
      props.push({ type: 'jug', x: JUG_AT + shift });
    }
    return props;
  };
  const sleeperActors = (stirred: (i: number) => boolean, shift = 0, wake?: (i: number) => boolean): SceneActor[] =>
    sleepers.map((x, i) => {
      const up = wake?.(i) ?? false;
      const sit = stirred(i);
      return { x: x + shift, spec: { kind: 'soldier', pose: up ? 'stand' : sit ? 'sit' : 'supine', facing: i % 2 ? 1 : -1, held: up ? 'javelin' : null, alpha: up || sit ? 0.85 : 0.55 } } as SceneActor;
    });

  // The hill across the valley (26:13), where David stands to call to Abner: the hill shot's
  // coordinates. Its opening framing (HILL_CAM, hillZoom) shows David and the camp together,
  // even on a phone, and the camp shot ends on exactly that framing.
  // The hill rises just past the last sleepers, so Saul and Abner, where they lie and then stand,
  // are not far across from David, and a phone need not draw far back to show them all
  const CX0 = 380;
  const CX1 = 680;
  const DAVID_HILL = 500;
  const HILL_SHIFT = 0;
  const CAMP_SAUL = SAUL + HILL_SHIFT;
  const HILL_CAM = (DAVID_HILL + CAMP_SAUL - 34) / 2 + 10;
  const hillZoom = (view: { span: number; portrait?: boolean }) => (view.portrait ? Math.min(1, view.span / 400) : 1);

  // 2. Night, from a ridge: the camp below; "Who will go down with me?"
  const ov = lineup(1.0, [
    ['l7_saw', 10.9],
    ['l7_whowill', 2.3],
    ['l7_iwill', 1.5],
  ]);
  const OVER = ov.end + 1.2;
  const RIDGE0 = -560;
  const RIDGE1 = -300;
  const overlook: Part = {
    duration: OVER,
    xfade: 0.8,
    frame(t, view) {
      const actors: SceneActor[] = sleeperActors(() => false);
      actors.push({ x: SAUL - 34, spec: { kind: 'abner', pose: 'supine', facing: 1, alpha: 0.7 } });
      actors.push({ x: SAUL, spec: { kind: 'saul', pose: 'supine', facing: 1, alpha: 0.85, glow: 0.4 }, label: t > 3 && t < 9 ? 'Saul' : undefined });
      // David and his men on the ridge above the camp
      for (let i = 0; i < 5; i++) {
        const x = RIDGE0 + 40 + i * 18;
        actors.push({ x, h: cliffTop(x, RIDGE0, RIDGE1), spec: { kind: 'follower', pose: 'look', facing: 1, alpha: 0.85, t: t + i } });
      }
      const aStep = t > ov.at.l7_iwill - 0.3;
      const ax = RIDGE0 + 150;
      actors.push({
        x: ax + (aStep ? 8 : 0),
        h: cliffTop(ax, RIDGE0, RIDGE1),
        spec: { kind: 'follower', pose: aStep ? 'point' : 'look', facing: aStep ? -1 : 1, held: 'javelin', t },
        label: aStep ? 'Abishai' : undefined,
      });
      const dx = RIDGE0 + 176;
      const asking = t > ov.at.l7_whowill && t < ov.at.l7_iwill;
      actors.push({ x: dx, h: cliffTop(dx, RIDGE0, RIDGE1), spec: { kind: 'david', pose: asking ? 'point' : 'look', facing: asking ? -1 : 1, t }, label: t > 1 && t < 4 ? 'David' : undefined });
      // The camera drifts from the ridge out over the camp, then back to David as he speaks
      const out = smooth(seg(t, 0.5, ov.at.l7_whowill - 1.5)) * (1 - smooth(seg(t, ov.at.l7_whowill - 1.5, ov.at.l7_whowill + 0.5)));
      return {
        camX: RIDGE0 + 150 + out * (SAUL + 40 - RIDGE0 - 150) - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'hachilah-night' },
        props: [{ type: 'cliff', x0: RIDGE0, x1: RIDGE1 }, ...campProps(false)],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, OVER - 0.8, OVER)),
        title: t > 0.4 && t < 3.2 ? 'By Night' : undefined,
      };
    },
    cues: [
      { at: ov.at.l7_saw, run: say('l7_saw', true) },
      { at: ov.at.l7_whowill, run: say('l7_whowill', true) },
      { at: ov.at.l7_iwill, run: say('l7_iwill', true) },
    ],
  };

  // 3. Into the camp on hands and knees: three questions, the spear by his head, the choice.
  const by = lineup(0.8, [
    ['l7_bynight', 12.1],
    ['brief_l7b', 10.1],
  ]);
  const ASK = [by.end, by.end + 5.6, by.end + 11.2];
  const STEPS = [-150, -80, 20, 110, SAUL - 64];
  const arrive = ASK[2] + 3.6;
  const urgeAt = arrive + 1.2;
  const chooseAt = urgeAt + sec('l7_abishai', 9.3) + 0.5;
  const DECIDE = chooseAt + sec('l6_choose', 1.5) + 0.4;
  const words = lineup(DECIDE + 1.2, [
    ['l7_destroy', 5.8],
    ['l7_lives', 6.2],
    ['l7_take', 9.2],
  ]);
  const takeAt = words.end + 0.2;
  const tookAt = takeAt + 2.4;
  const CAMP = tookAt + sec('l7_took', 11) + 1.4;
  /** The hill across the valley, in the camp's coordinates (the hill shot shifts everything by HILL_SHIFT). */
  const HILL0 = CX0 - HILL_SHIFT;
  const HILL1 = CX1 - HILL_SHIFT;
  const HILL_FOOT = HILL0 - 30;
  const DAVID_TOP = DAVID_HILL - HILL_SHIFT;
  const HILL_MID = HILL_CAM - HILL_SHIFT;
  const OUT_AT = takeAt + 1.6 + (HILL_FOOT - (SAUL - 64)) / 34;
  const UP_AT = Math.min(CAMP - 0.4, OUT_AT + 0.4 + (DAVID_TOP - HILL_FOOT) / 46);
  const camp: Part = {
    duration: CAMP,
    xfade: 0.8,
    frame(t, view) {
      const taken = t >= takeAt;
      // A sleeper near where they are stirs and sits up at a wrong answer
      const actors: SceneActor[] = sleeperActors((i) => ASK.some((a, j) => state.stirred[j] && t >= a && t < a + 3 && i === [2, 5, 8][j]));
      actors.push({ x: SAUL - 34, spec: { kind: 'abner', pose: 'supine', facing: 1, alpha: 0.75 }, label: t > by.at.l7_bynight + 5 && t < by.at.l7_bynight + 9 ? 'Abner' : undefined });
      actors.push({ x: SAUL, spec: { kind: 'saul', pose: 'supine', facing: 1, glow: 0.35 }, label: t > by.at.l7_bynight + 2 && t < by.at.l7_bynight + 6 ? 'Saul' : undefined });
      // David and Abishai creep in on hands and knees, held still while each question is open
      const legs: [number, number][] = [
        [0.6, ASK[0] - 0.3],
        [ASK[0] + 2.4, ASK[1] - 0.2],
        [ASK[1] + 2.4, ASK[2] - 0.2],
        [ASK[2] + 2.4, arrive],
      ];
      let px = STEPS[0];
      let moving = false;
      legs.forEach(([a, b], i) => {
        if (t >= a) {
          const w = walk(t, a, b, STEPS[i], STEPS[i + 1]);
          px = w.x;
          moving = w.moving;
        }
      });
      // Away again once they have the spear and the jug: crawling on to the right, past the last
      // sleepers, then up on their feet and up the hill across the valley, where the next shot
      // finds them (the hill and the camp are the same ones there, a little further along)
      const crawlOut = walk(t, takeAt + 1.6, OUT_AT, px, HILL_FOOT);
      const climb = walk(t, OUT_AT + 0.4, UP_AT, HILL_FOOT, DAVID_TOP);
      const standing = t >= OUT_AT + 0.4;
      if (t >= takeAt + 1.6) {
        px = t < OUT_AT + 0.4 ? crawlOut.x : climb.x;
        moving = t < OUT_AT + 0.4 ? crawlOut.moving : climb.moving;
      }
      const raising = state.decided && state.strike && t >= DECIDE && t < words.at.l7_lives;
      // Abishai: behind David on the way in; on the way out he goes ahead up the hill, to stand
      // beside him (on his right) at the top
      const abX = px - 24 + 44 * smooth(seg(t, OUT_AT + 0.4, UP_AT));
      const onHill = (x: number) => (x > HILL0 && x < HILL1 ? cliffTop(x, HILL0, HILL1) : 0);
      actors.push({
        x: raising ? SAUL - 18 : abX,
        h: onHill(abX),
        spec: {
          kind: 'follower',
          pose: raising ? 'windup' : standing ? (moving ? 'walk' : 'stand') : 'crawl',
          amount: raising ? smooth(seg(t, DECIDE, DECIDE + 0.8)) : 0,
          phase: moving ? (standing ? abX * 0.075 : t * 6) : 0,
          facing: t >= UP_AT ? -1 : 1,
          held: taken ? 'jug' : 'javelin',
          t,
        },
        // The two names are shown one after the other, so they never overlap
        label: t > 5.2 && t < 8.6 ? 'Abishai' : undefined,
      });
      const stay = raising && t > words.at.l7_destroy - 0.2;
      actors.push({
        x: stay ? SAUL - 40 : px,
        h: stay ? 0 : onHill(px),
        spec: { kind: 'david', pose: stay ? 'point' : standing ? (moving ? 'walk' : 'stand') : 'crawl', phase: moving ? (standing ? px * 0.075 : t * 6 + 1.6) : 0, facing: t >= UP_AT ? -1 : 1, held: taken ? 'royalSpear' : null, t },
        label: t > 1.6 && t < 5 ? 'David' : undefined,
      });
      // Camera: follows them in, starting with both on screen; on the way out it widens to the
      // framing the hill shot opens with
      const follow = Math.max(STEPS[0] + 50, Math.min(SAUL - 10, px + 50));
      const zIn = CLOSE;
      const zEnd = hillZoom(view);
      const out = smooth(seg(t, takeAt + 1.6, CAMP));
      const zoomC = zIn + (zEnd - zIn) * out;
      const fx = follow + (HILL_MID - follow) * out;
      const span = view.span / zoomC;
      return {
        camX: fx - span * 0.5,
        zoom: zoomC,
        backdrop: { kind: 'theme', theme: 'hachilah-night' },
        props: [{ type: 'cliff', x0: HILL0, x1: HILL1 }, ...campProps(taken)],
        actors,
        letterbox: 1,
        fade: 0,
        title: t > 0.4 && t < 3.2 ? 'Saul’s Camp' : undefined,
        note: raising && t > words.at.l7_destroy ? 'David will not harm the LORD’s anointed' : undefined,
      };
    },
    cues: [
      { at: by.at.l7_bynight, run: say('l7_bynight', true) },
      { at: by.at.brief_l7b, run: say('brief_l7b', true) },
      ...ASK.map((at, i) => ({
        at,
        ask: true,
        run: (a: CueApi) =>
          a.ask((ok) => {
            state.stirred[i] = !ok;
            if (!ok) a.sfx('thud');
          }, 'camp'),
      })),
      { at: urgeAt, run: say('l7_abishai', true) },
      { at: chooseAt, run: say('l6_choose') },
      {
        at: DECIDE,
        ask: true,
        run: (a: CueApi) =>
          a.decide(
            (strike) => {
              state.strike = strike;
              state.decided = true;
            },
            {
              ref: '1 Samuel 26:8',
              text: 'Saul lies asleep with his spear stuck in the ground by his head. Abishai asks to strike him. What will David do?',
              strike: 'Let Abishai strike',
              spare: 'Take the spear and the jug',
            },
          ),
      },
      { at: words.at.l7_destroy, run: say('l7_destroy', true) },
      { at: words.at.l7_lives, run: say('l7_lives', true) },
      { at: words.at.l7_take, run: say('l7_take', true) },
      // The jug of water: the band refreshed, every life back for the road ahead
      { at: takeAt + 0.6, run: (a: CueApi) => a.grant('water'), keep: true },
      { at: tookAt, run: say('l7_took', true) },
    ],
  };

  // 4. The hilltop across the valley: David calls to Abner; Saul knows his voice.
  const H = lineup(1.2, [
    ['l7_hilltop', 7.4],
    ['l7_answer', 1.8],
    ['l7_whoare', 2.3],
    ['l7_guard', 9],
    ['l7_see', 4.6],
    ['l7_voice', 2.6],
    ['l7_myvoice', 2.4],
    ['l7_sinned', 11],
    ['l7_here', 4.6],
    ['l7_blessed', 6.2],
    ['l7_went', 4.2],
  ]);
  const HILL = H.end + 1.4;
  const hilltop: Part = {
    duration: HILL,
    // The camp shot ends on this one's opening framing, with David already on the hill
    xfade: 0.6,
    frame(t, view) {
      // The camp on the left, waking: the men stand at the call, Abner answers, then Saul
      const actors: SceneActor[] = sleeperActors(
        () => false,
        HILL_SHIFT,
        (i) => i < 10 && t > H.at.l7_whoare + i * 0.3,
      );
      actors.push({ x: SAUL - 34 + HILL_SHIFT, spec: { kind: 'abner', pose: t > H.at.l7_whoare - 0.3 ? (t < H.at.l7_guard ? 'point' : 'look') : 'supine', facing: 1 }, label: t > H.at.l7_whoare && t < H.at.l7_guard ? 'Abner' : undefined });
      const saulUp = t > H.at.l7_voice - 0.4;
      actors.push({
        x: CAMP_SAUL,
        spec: { kind: 'saul', pose: !saulUp ? 'supine' : t > H.at.l7_sinned && t < H.at.l7_here ? 'weep' : t > H.at.l7_blessed ? 'bless' : 'look', facing: 1, glow: 0.4, t },
        label: saulUp && t < H.at.l7_voice + 3 ? 'Saul' : undefined,
      });
      // David on the far hill with Saul's spear; Abishai with the jug
      const dx = DAVID_HILL;
      const showing = (t > H.at.l7_see - 0.2 && t < H.at.l7_voice) || (t > H.at.l7_here && t < H.at.l7_blessed);
      actors.push({ x: dx, h: cliffTop(dx, CX0, CX1), spec: { kind: 'david', pose: showing ? 'raise' : t > H.at.l7_answer - 0.2 && t < H.at.l7_whoare + 2 ? 'point' : 'stand', facing: -1, held: 'royalSpear', t }, label: t > 0.6 && t < 3.4 ? 'David' : undefined });
      actors.push({ x: dx + 20, h: cliffTop(dx + 20, CX0, CX1), spec: { kind: 'follower', pose: showing ? 'raise' : 'stand', facing: -1, held: 'jug', alpha: 0.95 }, label: t > 3.6 && t < 6.4 ? 'Abishai' : undefined });
      // The camera crosses the valley to whoever is speaking (on a phone held upright it stays
      // wide instead, with David on his hill and Abner and Saul in the camp both in sight)
      const HILLX = DAVID_HILL;
      const CAMPX = CAMP_SAUL - 10;
      const focus: [number, number][] = [
        [0, (HILLX + CAMPX) / 2],
        [H.at.l7_answer - 0.6, HILLX],
        [H.at.l7_whoare - 0.4, CAMPX],
        [H.at.l7_guard - 0.4, HILLX],
        [H.at.l7_voice - 0.4, CAMPX],
        [H.at.l7_myvoice - 0.4, HILLX],
        [H.at.l7_sinned - 0.4, CAMPX],
        [H.at.l7_here - 0.4, HILLX],
        [H.at.l7_blessed - 0.4, CAMPX],
        [H.at.l7_went - 0.2, (HILLX + CAMPX) / 2],
      ];
      let cx = focus[0][1];
      for (let i = 1; i < focus.length; i++) {
        const [at, x] = focus[i];
        if (t >= at) cx = cx + (x - cx) * smooth(seg(t, at, at + 1.4));
      }
      let zoom = 1 + 0.45 * smooth(seg(t, H.at.l7_answer - 1.6, H.at.l7_answer - 0.2)) * (1 - smooth(seg(t, H.at.l7_went, H.at.l7_went + 1.4)));
      if (view.portrait) {
        zoom = hillZoom(view);
        cx = HILL_CAM;
      } else if (t < H.at.l7_answer - 0.6) cx = HILL_CAM + (cx - HILL_CAM) * smooth(seg(t, 0, H.at.l7_answer - 0.6));
      return {
        camX: cx - view.span / zoom / 2,
        zoom,
        backdrop: { kind: 'theme', theme: 'hachilah-night' },
        props: [{ type: 'cliff', x0: CX0, x1: CX1 }, ...campProps(true, HILL_SHIFT)],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, HILL - 0.9, HILL)),
        title: t > 0.4 && t < 3.6 ? 'A Hill Afar Off' : undefined,
      };
    },
    cues: (Object.keys(H.at) as string[]).map((k) => ({ at: H.at[k], run: say(k, true) })),
  };

  // 5. Dawn: David says in his heart he will go to the Philistines.
  const HE = 1.2 + sec('l7_heart', 15) + 1.4;
  const heart: Part = {
    duration: HE,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      for (let i = 0; i < band; i++) actors.push(man(-40 - i * 16, i, { pose: i % 3 ? 'stand' : 'sit', facing: 1 }));
      actors.push({ x: 10, spec: { kind: 'david', pose: t > HE * 0.55 ? 'point' : 'look', facing: 1, held: 'bow', t } });
      return {
        camX: -20 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'philistia-dawn' },
        props: [],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, HE - 1, HE)),
        title: t > 0.4 && t < 3.2 ? 'Toward the Philistines' : undefined,
      };
    },
    cues: [{ at: 1.2, run: say('l7_heart', true) }],
  };

  return {
    ...sequence('l7-camp', [dusk, overlook, camp, hilltop, heart], [
      'l7_spies', 'l7_saw', 'l7_whowill', 'l7_iwill', 'l7_bynight', 'brief_l7b', 'l7_abishai', 'l6_choose', 'l7_destroy', 'l7_lives', 'l7_take', 'l7_took',
      ...Object.keys(H.at), 'l7_heart',
    ]),
    endsDark: true,
  };
}

// ─────────────────────────────────────────────── Gath and Ziklag

export function gathScene7(from: Handover, men: number): Cutscene {
  const L = L7.length;
  const v = SEGMENTS7[1].tuning.baseSpeed;
  const stop = L + 150;
  const band = Math.max(6, Math.min(10, men + 4));

  // 1. To Achish at Gath with six hundred men.
  const g1 = lineup(1.6, [['l7_gath', 8]]);
  const GA = g1.end + 1.8;
  const gath: Part = {
    duration: GA,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const g = glide(t, L, stop, v);
      for (let i = 0; i < band; i++) {
        const mg = glide(t, L - FOLLOWER_START - i * FOLLOWER_GAP, stop - 30 - i * 16, v);
        actors.push(man(mg.x, i, { pose: mg.moving ? 'run' : 'stand' }));
      }
      actors.push({ x: g.x, spec: { kind: 'david', pose: g.moving ? 'run' : t > 5 ? 'bow' : 'stand', amount: 0.6, phase: from.runPhase + (g.x - L) * 0.075, held: 'bow', t } });
      const ach = walk(t, 3, 5, stop + 160, stop + 60);
      actors.push({ x: ach.x, spec: { kind: 'achish', pose: ach.moving ? 'walk' : 'bless', phase: ach.phase, facing: -1, t }, label: t > 3 && t < 7 ? 'Achish' : undefined });
      const target = stop - 20 - view.span * 0.5;
      return {
        camX: from.camX + (target - from.camX) * (1 - Math.exp(-t / 1.2)),
        // The chase's own land and sky as play left it, Gath's houses about the king's house
        backdrop: { kind: 'theme', theme: SEGMENTS7[1].tuning.theme, sky: SEGMENTS7[1].sky?.to, town: true },
        props: [{ type: 'palace', x: stop + 80, w: 240, style: 'achish' }],
        actors,
        letterbox: 1 - Math.exp(-t / 0.6),
        fade: 0,
        title: t > 1.4 && t < 4.6 ? 'Gath' : undefined,
      };
    },
    cues: [{ at: g1.at.l7_gath, run: say('l7_gath', true) }],
  };

  // 2. Meanwhile at Gibeah: Saul is told, and seeks him no more.
  const NM = 2.6 + sec('l7_nomore', 5) + 2;
  const nomore: Part = {
    duration: NM,
    xfade: 0.8,
    frame(t, view) {
      const actors: SceneActor[] = [];
      // Inside Saul's house: the king on his throne; a messenger comes in and bows to tell him
      const m = walk(t, 0.3, 2.4, 260, 50);
      actors.push({ x: -26, spec: { kind: 'soldier', pose: 'stand', held: 'javelin', facing: 1, alpha: 0.85 } });
      actors.push({ x: m.x, spec: { kind: 'soldier', pose: m.moving ? 'run' : t < 2.9 ? 'bow' : 'point', amount: 0.6, phase: m.phase, facing: -1, t }, label: 'A messenger' });
      actors.push({ x: 0, spec: { kind: 'saul', pose: 'sit', held: 'javelin', facing: 1, glow: t > 2.6 ? 0.4 : 0.2, t } });
      return {
        camX: 50 - view.span * 0.5,
        backdrop: { kind: 'feast' },
        props: [
          { type: 'hanging', x0: -24, x1: 30 },
          { type: 'throne', x: 0 },
          { type: 'torch', x: -60, h: 40 },
          { type: 'torch', x: 140, h: 40 },
        ],
        actors,
        letterbox: 1,
        fade: 0,
        title: t > 0.3 && t < 2.6 ? 'Meanwhile, at Gibeah' : undefined,
      };
    },
    cues: [{ at: 2.6, run: say('l7_nomore', true) }],
  };

  // 3. "Give me a place": Achish gives him Ziklag.
  const z = lineup(1.0, [
    ['l7_aplace', 10],
    ['l7_ziklag', 7],
  ]);
  const ZK = z.end + 3.4;
  const ziklag: Part = {
    duration: ZK,
    xfade: 1.0,
    frame(t, view) {
      const inZiklag = t > z.at.l7_ziklag + 2;
      const actors: SceneActor[] = [];
      if (!inZiklag) {
        actors.push({ x: 0, spec: { kind: 'david', pose: t < z.at.l7_ziklag ? 'give' : 'bow', amount: 0.5, facing: 1, t } });
        actors.push({ x: 70, spec: { kind: 'achish', pose: t > z.at.l7_ziklag ? 'point' : 'stand', facing: -1, t } });
      } else {
        for (let i = 0; i < band; i++) actors.push(man(-80 + i * 22, i, { pose: i % 2 ? 'wave' : 'stand', facing: i % 2 ? 1 : -1, t: t + i }));
        actors.push({ x: 40, spec: { kind: 'david', pose: 'bless', facing: 1, t } });
      }
      return {
        camX: 30 - view.span * 0.5,
        backdrop: inZiklag ? { kind: 'theme', theme: 'shephelah-dusk', town: true } : { kind: 'theme', theme: 'lowland-day', town: true },
        props: inZiklag ? [] : [{ type: 'palace', x: -40, w: 240, style: 'achish' }],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, ZK - 1, ZK)) + (t > z.at.l7_ziklag + 1.4 && t < z.at.l7_ziklag + 2.6 ? Math.sin(((t - z.at.l7_ziklag - 1.4) / 1.2) * Math.PI) : 0),
        title: inZiklag && t < ZK - 0.6 ? 'Ziklag' : undefined,
        note: inZiklag && t < ZK - 0.6 ? '1 Samuel 27:6' : undefined,
      };
    },
    cues: [
      { at: z.at.l7_aplace, run: say('l7_aplace', true) },
      { at: z.at.l7_ziklag, run: say('l7_ziklag', true) },
    ],
  };

  return sequence('l7-gath', [gath, nomore, ziklag], ['l7_gath', 'l7_nomore', 'l7_aplace', 'l7_ziklag']);
}
