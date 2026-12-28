/**
 * Level 6: En Gedi (1 Samuel 24:1–22).
 *
 *   Opening   Saul returns from following the Philistines and is told that
 *             David is in the wilderness of En Gedi (24:1). He takes three
 *             thousand chosen men to the Rocks of the Wild Goats (24:2).
 *   Chase     Across the cliffs from Maon to En Gedi: Saul throws from
 *             behind, and his search parties come up the road ahead; a right
 *             answer and the band hides in a stronghold as they pass.
 *   The cave  The sheepfolds by the road, and a cave. David's men are in its
 *             recesses; Saul goes in alone (24:3). Three questions while he
 *             walks deeper: a wrong answer makes a sound, and costs a life.
 *             David's men urge him (24:4), and the player chooses: strike
 *             Saul, or cut the corner of his robe. Striking, David stops
 *             himself: "The LORD forbid…" (24:6). Either way he cuts the
 *             corner, his heart troubles him (24:5), and he restrains his men
 *             (24:7). Mercy: one life more, carried into level 7.
 *   Ending    "My lord the king!" David bows, holds up the corner of the robe
 *             (24:8, 11). Saul weeps: "You are more righteous than I…" and
 *             "you shall surely be king" (24:16–20). Saul goes home; David
 *             and his men go up to the stronghold (24:22).
 */
import type { ChaseTuning } from '../../../../content/schema';
import { lineAudioSeconds } from './audio';
import type { FigureSpec } from './characters';
import { FOLLOWER_GAP, FOLLOWER_START } from './chase';
import { say, seg, sequence, smooth, walk, type Handover, type Part, type Segment } from './level2';
import { cliffHeight, type CueApi, type Cutscene, type SceneActor } from './scene';

export const L6 = {
  speed: 150,
  startLead: 160,
  length: 7200,
  zoom: 0.8,
};

const tuning = (t: Partial<ChaseTuning> & Pick<ChaseTuning, 'theme' | 'seed'>): ChaseTuning => ({
  length: L6.length,
  baseSpeed: L6.speed,
  startLead: L6.startLead,
  strikes: 3,
  ...t,
});

/** Questions asked in the cave while Saul walks in. */
export const CAVE_QUESTIONS = 3;

export const SEGMENTS6: Segment[] = [
  {
    tuning: tuning({ theme: 'engedi-cliffs', seed: 2601, pursuer: 'saul', escort: 5 }),
    count: 7,
    kinds: ['spear', 'hide', 'spear', 'hide', 'spear', 'hide', 'spear'],
    townEnd: -1e9,
    secondTown: [0, 0],
    routeFrom: 0,
    routeTo: 1,
    brief: 'brief_l6a',
    sky: { from: 'engedi-cliffs', to: 'engedi-cliffs' },
    options: { archer: true },
    zoom: L6.zoom,
  },
];

/** A line's length in seconds (the recorded length, or a fallback before audio exists). */
const sec = (key: string, fallback: number) => lineAudioSeconds(key) || fallback;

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

export function intro6(): Cutscene {
  const told = 1.2 + sec('l6_returned', 6.7) + 0.3;

  // 1. Saul back from following the Philistines; a messenger: David is in En Gedi.
  const returned: Part = {
    duration: told + sec('l6_told', 2.6) + 2.4,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const home = seg(t, 0, told);
      for (let i = 0; i < 6; i++) {
        const x = -60 - i * 22 + home * 40;
        actors.push({ x, spec: { kind: 'soldier', pose: t < told ? 'walk' : 'stand', phase: x * 0.075 + i, held: 'javelin', facing: 1, alpha: 0.88 } });
      }
      const sx = -30 + home * 40;
      actors.push({ x: sx, spec: { kind: 'saul', pose: t < told ? 'walk' : t > told + 1 ? 'look' : 'stand', phase: sx * 0.075, held: 'javelin', facing: 1, glow: 0.4 } });
      const m = walk(t, told - 2.6, told, 300, 50);
      actors.push({
        x: m.x,
        spec: { kind: 'soldier', pose: m.moving ? 'run' : 'point', phase: m.phase, facing: -1, t },
        label: t > told - 1 ? 'A messenger' : undefined,
      });
      return {
        camX: 0 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'judah-dusk' },
        props: [],
        actors,
        letterbox: 1,
        fade: 1 - seg(t, 0, 1.2),
        title: t > 0.4 && t < 3 ? 'Saul returns' : undefined,
      };
    },
    cues: [
      { at: 1.2, run: say('l6_returned', true) },
      { at: told, run: say('l6_told') },
    ],
  };

  // 2. Three thousand chosen men, to the Rocks of the Wild Goats.
  const CHOSEN = 1 + sec('l6_chosen', 8.6) + 2.6;
  const chosen: Part = {
    duration: CHOSEN,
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
        backdrop: { kind: 'theme', theme: 'engedi-cliffs' },
        props: [
          { type: 'cliff', x0: 260, x1: 560 },
          { type: 'goats', xs: [330, 352, 420, 470, 505], cliff: { x0: 260, x1: 560 } },
        ],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, CHOSEN - 1, CHOSEN)),
        title: t > 0.4 && t < 3.4 ? 'The Rocks of the Wild Goats' : undefined,
        note: t > 0.4 && t < 3.4 ? 'Three thousand chosen men' : undefined,
      };
    },
    cues: [{ at: 1.0, run: say('l6_chosen', true) }],
  };
  return { ...sequence('l6-intro', [returned, chosen], ['l6_returned', 'l6_told', 'l6_chosen']), endsDark: true };
}

// ─────────────────────────────────────────────── the cave, the robe, the king

/** What the player did in the cave. */
interface CaveState {
  /** A wrong answer while Saul walked in: he stopped and listened. */
  heard: boolean[];
  strike: boolean;
  decided: boolean;
}

export function caveScene(from: Handover, men: number): Cutscene {
  const L = L6.length;
  const v = L6.speed;
  const stop = L + 120;
  const state: CaveState = { heard: [], strike: false, decided: false };
  const band = Math.max(5, Math.min(9, men + 3));

  // 1. The sheepfolds by the road, and a cave. The men go in; Saul's army comes; Saul goes in alone.
  const MOUTH = stop + 60;
  const OUT = 1.6 + sec('l6_cave', 10.9) + 2.4;
  const outside: Part = {
    duration: OUT,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const g = glide(t, L, stop, v);
      const inside = (x: number) => Math.max(0, Math.min(1, (x - (MOUTH - 26)) / 26));
      for (let i = 0; i < band; i++) {
        const mg = glide(t, L - FOLLOWER_START - i * FOLLOWER_GAP, stop - 30 - i * 16, v);
        const into = walk(t, 2.4 + i * 0.35, 5.2 + i * 0.35, stop - 30 - i * 16, MOUTH + 8);
        const x = t < 2.4 + i * 0.35 ? mg.x : into.x;
        actors.push(man(x, i, { pose: mg.moving || into.moving ? 'run' : 'stand', alpha: 0.92 * (1 - inside(x)) }));
      }
      const dIn = walk(t, 5.6, 7.6, stop, MOUTH + 8);
      const dx = t < 5.6 ? g.x : dIn.x;
      actors.push({ x: dx, spec: { kind: 'david', pose: g.moving || dIn.moving ? 'run' : 'look', phase: from.runPhase + (dx - L) * 0.075, held: 'bow', facing: t > 4 && t < 5.6 ? -1 : 1, alpha: 1 - inside(dx), t } });
      // Saul's army comes up the road and halts at the sheepfolds; Saul walks to the cave alone.
      const army = walk(t, 6.4, 11, stop - 520, stop - 220);
      for (let i = 0; i < 7; i++) {
        const x = army.x - 30 - i * 20;
        actors.push({ x, spec: { kind: 'soldier', pose: army.moving ? 'walk' : 'stand', phase: x * 0.075 + i, held: 'javelin', facing: 1, alpha: 0.85 } });
      }
      const s = walk(t, 11, OUT - 0.6, army.x, MOUTH + 8);
      const sx = t < 11 ? army.x : s.x;
      actors.push({ x: sx, spec: { kind: 'saul', pose: army.moving || s.moving ? 'walk' : 'stand', phase: sx * 0.075, held: 'javelin', facing: 1, glow: 0.4, alpha: 1 - inside(sx) } });
      const target = stop - 60 - view.span * 0.5;
      return {
        camX: from.camX + (target - from.camX) * (1 - Math.exp(-t / 1.2)),
        backdrop: { kind: 'theme', theme: 'engedi-cliffs' },
        props: [
          { type: 'fold', x: stop - 170 },
          { type: 'cliff', x0: MOUTH - 120, x1: MOUTH + 260, mouth: MOUTH },
          { type: 'goats', xs: [MOUTH + 120, MOUTH + 150, MOUTH + 200], cliff: { x0: MOUTH - 120, x1: MOUTH + 260 } },
          { type: 'goats', xs: [stop - 300, stop - 270] },
        ],
        actors,
        letterbox: 1 - Math.exp(-t / 0.6),
        fade: 0,
        title: t > 1.4 && t < 4.4 ? 'The sheepfolds by the road' : undefined,
      };
    },
    cues: [{ at: 1.6, run: say('l6_cave', true) }],
  };

  // 2. In the cave. Saul walks in from the light; three questions; he stops near the men.
  const OPEN = 140; // the cave mouth, seen from inside
  const briefEnd = 1 + sec('brief_l6b', 10) + 0.6;
  const ASK = [briefEnd, briefEnd + 6.4, briefEnd + 12.8];
  const STEPS = [OPEN - 30, 128, 98, 70];
  const settle = ASK[2] + 3.4; // he turns to the light and crouches
  const urge = settle + 1.4;
  const choose = urge + sec('l6_men', 6.8) + 0.6;
  const DECIDE = choose + sec('l6_choose', 1.5) + 0.4;
  // After the choice: three slots, filled in the order the choice gives.
  const forbid = sec('l6_forbid', 7.9);
  const cut = sec('l6_cut', 4.4);
  const troubled = sec('l6_troubled', 6.2);
  const S1 = DECIDE + 3.2;
  const S2 = S1 + Math.max(forbid, cut) + 0.7;
  const S3 = S2 + Math.max(cut, troubled) + 0.7;
  const RESTRAIN = S3 + Math.max(troubled, forbid) + 0.7;
  const RISE = RESTRAIN + 4.5;
  const caveEnd = RESTRAIN + sec('l6_restrained', 10.4) + 1.6;
  /** When David cuts the robe. */
  const cutAt = () => (state.strike ? S2 : S1);

  const SAUL_SPOT = 70;
  const DAVID_HOME = 4;
  const recess = (i: number) => -112 + (i % 6) * 20 + (i >= 6 ? 10 : 0);

  const cave: Part = {
    duration: caveEnd,
    // In from the light: the cave dissolves in as Saul steps through its mouth (no fade to black)
    xfade: 1.2,
    frame(t, view) {
      const actors: SceneActor[] = [];
      // Saul: in from the light, a few steps at a time, held still while each question is open.
      const legs: [number, number][] = [
        [0.4, ASK[0] - 0.4],
        [ASK[0] + 3, ASK[1] - 0.2],
        [ASK[1] + 3, ASK[2] - 0.2],
      ];
      let saulX = OPEN + 20;
      let moving = false;
      legs.forEach(([a, b], i) => {
        if (t >= a) {
          const w = walk(t, a, b, i === 0 ? OPEN + 20 : STEPS[i], STEPS[i + 1]);
          saulX = w.x;
          moving = w.moving;
        }
      });
      // A sound in the dark: he stops and stares back into the cave.
      const listening = ASK.some((a, i) => state.heard[i] && t >= a && t < a + 3);
      const out = walk(t, RISE, caveEnd - 0.4, SAUL_SPOT, OPEN + 30);
      if (t >= RISE) {
        saulX = out.x;
        moving = out.moving;
      }
      const crouched = t >= settle && t < RISE;
      actors.push({
        x: saulX,
        spec: {
          kind: 'saul',
          pose: moving ? 'walk' : crouched ? 'kneel' : listening ? 'look' : 'stand',
          phase: saulX * 0.075,
          held: crouched ? null : 'javelin',
          facing: moving ? (t >= RISE ? 1 : -1) : crouched ? 1 : -1,
          glow: listening ? 0.8 : 0.3,
        },
        label: t > 1 && t < 5 ? 'Saul' : undefined,
      });
      // His robe laid by as he crouches: the corner David cuts.
      const cutDone = state.decided && t >= cutAt() + 1.2;

      // David's men in the recesses, crouched in the dark; one leans to David and urges him.
      for (let i = 0; i < band; i++) {
        const urging = i === 2 && t >= urge && t < choose;
        const hush = t >= RESTRAIN && t < RESTRAIN + 4 && i < 4;
        actors.push(
          man(recess(i), i, {
            pose: urging ? 'point' : hush ? 'look' : state.heard.some(Boolean) && t < settle ? 'cower' : 'duck',
            // The man who urges David points past him to Saul, crouched by the light (to the right)
            facing: 1,
            alpha: 0.55,
            t: t + i,
          }),
        );
      }
      // David: creeps out to Saul after the choice, and back.
      let dx = DAVID_HOME;
      let dPose: FigureSpec['pose'] = 'duck';
      let held: FigureSpec['held'] = null;
      let amount = 0;
      if (state.decided && t >= DECIDE) {
        const c = cutAt();
        const go = walk(t, DECIDE + 0.4, DECIDE + 3, DAVID_HOME, SAUL_SPOT - 34);
        const back = walk(t, c + 1.6, c + 4.4, SAUL_SPOT - 34, DAVID_HOME);
        dx = t < c + 1.6 ? go.x : back.x;
        if (go.moving || back.moving) dPose = 'walk';
        else if (state.strike && t >= DECIDE + 3 && t < S2) {
          // Sword raised over Saul, then lowered: "The LORD forbid…"
          dPose = 'swing';
          held = 'sword';
          amount = t < S1 + 2 ? 0 : seg(t, S1 + 2, S1 + 3.6) * 0.15;
        } else if (t >= c && t < c + 1.6) {
          dPose = 'kneel';
          held = t > c + 0.8 ? 'cloth' : 'sword';
        } else if (t >= c + 4.4) {
          dPose = 'kneel';
          held = 'cloth';
        } else dPose = 'duck';
        if (state.strike && t >= DECIDE + 0.4 && t < c) held = 'sword';
      }
      actors.push({
        x: dx,
        spec: { kind: 'david', pose: dPose, phase: dx * 0.075, facing: t >= cutAt() + 1.6 && state.decided && t < cutAt() + 4.4 ? -1 : 1, held, amount, t, glow: 0.2 },
        label: t > 2 && t < 6 ? 'David' : undefined,
      });
      return {
        camX: 40 - view.span * 0.5,
        backdrop: { kind: 'cave' },
        props: [
          { type: 'opening', x: OPEN + 40 },
          { type: 'robe', x: SAUL_SPOT - 16, cut: cutDone, show: crouched },
        ],
        actors,
        letterbox: 1,
        // Out into the light with Saul: it dissolves to the cave's mouth outside, where he comes out
        fade: 0,
        title: t > 0.6 && t < 3.6 ? 'The recesses of the cave' : undefined,
        note: state.strike && t > S1 && t < S1 + forbid ? 'David will not harm the LORD’s anointed' : undefined,
      };
    },
    cues: [
      { at: 1, run: say('brief_l6b', true) },
      ...ASK.map((at, i) => ({
        at,
        ask: true,
        run: (a: CueApi) =>
          a.ask((ok) => {
            state.heard[i] = !ok;
            if (!ok) a.sfx('thud');
          }, 'cave'),
      })),
      { at: urge, run: say('l6_men', true) },
      { at: choose, run: say('l6_choose') },
      {
        at: DECIDE,
        ask: true,
        run: (a: CueApi) =>
          a.decide((strike) => {
            state.strike = strike;
            state.decided = true;
          }),
      },
      // The same lines either way, in the order the choice gives them.
      { at: S1, run: (a: CueApi) => a.say(state.strike ? 'l6_forbid' : 'l6_cut', true) },
      { at: S2, run: (a: CueApi) => a.say(state.strike ? 'l6_cut' : 'l6_troubled', true) },
      { at: S3, run: (a: CueApi) => a.say(state.strike ? 'l6_troubled' : 'l6_forbid', true) },
      { at: RESTRAIN, run: say('l6_restrained', true) },
      // Mercy: David spared the LORD's anointed. One life more, carried on.
      { at: RESTRAIN + 1.2, run: (a: CueApi) => a.grant('mercy'), keep: true },
    ],
  };

  // 3. Outside: Saul comes out of the cave and goes down to his men; David comes out after him.
  //    "My lord the king!" The corner of the robe. Saul weeps. Then (4) Saul goes home and David
  //    and his men go up to the stronghold: the same place and the same people, carried straight on.
  const ROCK = 0;
  const MOUTH_OUT = ROCK + 60;
  const EMERGE = 3.4;
  const call = EMERGE + 1.6;
  const bowed = call + sec('l6_mylord', 1.4) + 0.5;
  const robe = bowed + sec('l6_bowed', 6.5) + 0.5;
  const voice = robe + sec('l6_robe', 16) + 0.8;
  const wept = voice + sec('l6_voice', 2.7) + 0.4;
  const righteous = wept + sec('l6_wept', 2.8) + 0.6;
  const king = righteous + sec('l6_righteous', 6.7) + 0.5;
  const kingEnd = king + sec('l6_king', 6.7) + 1.0;
  /** How far Saul's men have gone on before the call stops them. */
  const awayAt = (t: number) => Math.max(0, Math.min(t, call + 0.6) - EMERGE) * 18;
  const soldierX = (i: number, away: number) => -180 - i * 20 - away;
  const calling: Part = {
    duration: kingEnd,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const away = awayAt(t);
      for (let i = 0; i < 8; i++) {
        const x = soldierX(i, away);
        const walking = t >= EMERGE && t < call + 0.6;
        actors.push({ x, spec: { kind: 'soldier', pose: walking ? 'walk' : 'stand', phase: x * 0.075 + i, held: 'javelin', facing: t < call + 1.6 ? -1 : 1, alpha: 0.82 } });
      }
      // Saul out of the cave mouth and down the road to his men
      const outW = walk(t, 0, EMERGE, MOUTH_OUT, -140);
      const sx = t < EMERGE ? outW.x : -140 - away;
      const weeping = t >= wept;
      actors.push({
        x: sx,
        spec: { kind: 'saul', pose: outW.moving || (t >= EMERGE && t < call + 0.6) ? 'walk' : weeping && t < righteous + 2 ? 'weep' : t >= king ? 'bless' : 'look', phase: sx * 0.075, held: 'javelin', facing: t < call + 1 ? -1 : 1, glow: 0.3, t },
        label: t > call + 1 && t < call + 4 ? 'Saul' : undefined,
      });
      // David comes out of the cave after him, calls, bows, and holds up the corner of the robe.
      const o = walk(t, EMERGE - 0.4, call, MOUTH_OUT, ROCK - 10);
      const bowing = t >= bowed && t < robe;
      actors.push({
        x: o.x,
        spec: {
          kind: 'david',
          pose: o.moving ? 'walk' : bowing ? 'bow' : t >= robe && t < voice ? 'raise' : t < bowed ? 'point' : 'stand',
          phase: o.phase,
          facing: -1,
          held: 'cloth',
          amount: bowing ? smooth(seg(t, bowed, bowed + 1)) : 1,
          alpha: t < EMERGE - 0.4 ? 0 : Math.min(1, (t - EMERGE + 0.4) / 0.5),
          t,
        },
      });
      for (let i = 0; i < Math.min(5, band); i++) {
        const x = ROCK + 56 + i * 14;
        const showAt = EMERGE + 1 + i * 0.3;
        actors.push(man(x, i, { pose: t > showAt ? 'stand' : 'duck', facing: -1, alpha: t < showAt ? 0 : 0.85 }));
      }
      return {
        camX: -80 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'engedi-cliffs' },
        props: [
          { type: 'cliff', x0: ROCK - 30, x1: ROCK + 320, mouth: MOUTH_OUT },
          { type: 'goats', xs: [ROCK + 190, ROCK + 230, ROCK + 285], cliff: { x0: ROCK - 30, x1: ROCK + 320 } },
        ],
        actors,
        letterbox: 1,
        fade: 0,
      };
    },
    cues: [
      { at: call, run: say('l6_mylord', true) },
      { at: bowed, run: say('l6_bowed', true) },
      { at: robe, run: say('l6_robe', true) },
      { at: voice, run: say('l6_voice', true) },
      { at: wept, run: say('l6_wept', true) },
      { at: righteous, run: say('l6_righteous', true) },
      { at: king, run: say('l6_king', true) },
    ],
  };

  // 4. Saul goes home; David and his men go up to the stronghold (the same shot, carried on).
  const HOME = 1 + sec('l6_home', 6.5) + 3.4;
  const away0 = awayAt(kingEnd);
  const home: Part = {
    duration: HOME,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const away = away0 + t * 22;
      for (let i = 0; i < 8; i++) {
        const x = soldierX(i, away);
        actors.push({ x, spec: { kind: 'soldier', pose: 'walk', phase: x * 0.075 + i, held: 'javelin', facing: -1, alpha: 0.82 } });
      }
      const sx = -140 - away;
      actors.push({ x: sx, spec: { kind: 'saul', pose: 'walk', phase: sx * 0.075, held: 'javelin', facing: -1, glow: 0.3 } });
      // Up the slope of the rock beside the cave, to the stronghold
      const up = seg(t, 1.2, HOME - 1.4);
      for (let i = 0; i < Math.min(5, band); i++) {
        const x0 = ROCK + 56 + i * 14;
        const x = x0 + up * 230;
        actors.push({ x, h: cliffTop(x, ROCK - 30, ROCK + 320), spec: { kind: 'follower', pose: up > 0 && up < 1 ? 'walk' : 'stand', phase: x * 0.075 + i, facing: up > 0 ? 1 : -1, alpha: 0.85 } });
      }
      const dx = ROCK - 10 + up * 250;
      actors.push({ x: dx, h: cliffTop(dx, ROCK - 30, ROCK + 320), spec: { kind: 'david', pose: up > 0 && up < 1 ? 'walk' : 'look', phase: dx * 0.075, facing: up > 0 ? 1 : -1, held: 'cloth', t } });
      return {
        camX: -80 - view.span * 0.5 + smooth(seg(t, 0.8, HOME - 1)) * 170,
        backdrop: { kind: 'theme', theme: 'engedi-cliffs' },
        props: [
          { type: 'cliff', x0: ROCK - 30, x1: ROCK + 320, mouth: MOUTH_OUT },
          { type: 'goats', xs: [ROCK + 190, ROCK + 230, ROCK + 285], cliff: { x0: ROCK - 30, x1: ROCK + 320 } },
        ],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, HOME - 1, HOME)),
        title: t > 4 && t < HOME - 1.2 ? 'Up to the stronghold' : undefined,
        note: t > 4 && t < HOME - 1.2 ? '1 Samuel 24:22' : undefined,
      };
    },
    cues: [{ at: 0.6, run: say('l6_home', true) }],
  };

  return sequence('l6-cave', [outside, cave, calling, home], [
    'l6_cave', 'brief_l6b', 'l6_men', 'l6_choose', 'l6_cut', 'l6_troubled', 'l6_forbid', 'l6_restrained',
    'l6_mylord', 'l6_bowed', 'l6_robe', 'l6_voice', 'l6_wept', 'l6_righteous', 'l6_king', 'l6_home',
  ]);
}
