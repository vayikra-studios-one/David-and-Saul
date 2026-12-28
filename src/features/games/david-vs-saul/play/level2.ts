/**
 * Level 2: Gibeah to Gath (1 Samuel 20–22).
 *
 *   Opening   The feast of the new moon: David's place is empty; Saul casts a
 *             javelin at Jonathan (20:24–34). Night and day pass. In the
 *             morning Jonathan shoots the arrows beyond the lad; he and David
 *             weep and part (20:35–42). Soldiers are heard; Jonathan hides and
 *             David runs. (The soldiers are dramatised.)
 *   Chase 1   Saul's soldiers pursue him to Nob, throwing spears.
 *   Nob       David slips into the house of God and the soldiers run past.
 *             Ahimelech gives him the showbread and Goliath's sword, if every
 *             question on the road was answered right (21:1–9); Doeg watches
 *             from a window (21:7). Meanwhile Doeg reports to Saul, and at
 *             Saul's word falls upon the priests (22:9–20, told out of order
 *             here and not shown directly). Then back to David, fleeing to
 *             Gath (21:10).
 *   Chase 2   Doeg pursues him (dramatised); Philistine sentries stand in the
 *             road near Gath. A right answer gets David past each one.
 *   Gath      Achish's servants recognise David; he feigns madness at the
 *             gate; Achish sends him away (21:10–15).
 *
 * Every scene is a pure timeline: a function from time to a SceneFrame.
 */
import type { ChaseTuning } from '../../../../content/schema';
import type { FigureSpec } from './characters';
import { chaseCamX, type View } from './render';
import type { ChaseOptions, WaystoneKind } from './chase';
import { LEAD_X, type CueApi, type Cutscene, type Prop, type SceneActor, type SceneFrame } from './scene';

// ─────────────────────────────────────────────── helpers

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** From standing to exactly running speed at the end: x(u) = c3·u³ + c2·u². */
export const launch = (u: number, dist: number, secs: number, speed: number) => {
  const v = speed * secs;
  const c3 = v - 2 * dist;
  const c2 = 3 * dist - v;
  return Math.max(0, c3 * u * u * u + c2 * u * u);
};
/** Walk from a to b between times t0 and t1 (eased), with a stepping phase. */
export const walk = (t: number, t0: number, t1: number, a: number, b: number) => {
  const u = seg(t, t0, t1);
  const x = lerp(a, b, smooth(u));
  return { x, moving: u > 0 && u < 1, phase: x * 0.075 };
};

/** Parts of a cutscene placed one after another. */
export interface Part {
  duration: number;
  frame(t: number, view: View): SceneFrame;
  cues?: { at: number; run: (api: CueApi) => void; ask?: boolean; keep?: boolean }[];
  /** Seconds this part dissolves in over the end of the one before. */
  xfade?: number;
}
export function sequence(id: string, parts: Part[], lines: string[]): Cutscene {
  const starts: number[] = [];
  let total = 0;
  parts.forEach((p, i) => {
    if (i > 0) total -= p.xfade ?? 0;
    starts.push(total);
    total += p.duration;
  });
  return {
    id,
    duration: total,
    lines,
    frame(t, view) {
      let i = parts.length - 1;
      while (i > 0 && t < starts[i]) i--;
      const local = t - starts[i];
      const f = parts[i].frame(Math.min(local, parts[i].duration), view);
      const xf = parts[i].xfade ?? 0;
      if (i > 0 && xf > 0 && local < xf) {
        const prev = parts[i - 1].frame(Math.min(t - starts[i - 1], parts[i - 1].duration), view);
        return { ...f, cross: { frame: prev, mix: local / xf } };
      }
      return f;
    },
    cues: parts.flatMap((p, i) => (p.cues ?? []).map((c) => ({ at: starts[i] + c.at, run: c.run, ask: c.ask, keep: c.keep }))),
  };
}
export const say = (key: string, interrupt = false) => (api: CueApi) => api.say(key, interrupt);

export const blank = (camX = 0): SceneFrame => ({ camX, backdrop: { kind: 'black' }, props: [], actors: [], letterbox: 1, fade: 0 });

// ─────────────────────────────────────────────── the level

export const L2 = {
  speed: 150,
  // Closer than level 1, so the pursuer stays on screen even with an extra life.
  startLead: 118,
  length: 6400,
};

const tuning = (t: Partial<ChaseTuning> & Pick<ChaseTuning, 'theme' | 'seed'>): ChaseTuning => ({
  length: L2.length,
  baseSpeed: L2.speed,
  startLead: L2.startLead,
  strikes: 3,
  ...t,
});

export interface Segment {
  tuning: ChaseTuning;
  /** Chase rules for this stretch (level 3: the bow, recruits, the donkeys). */
  options?: Pick<ChaseOptions, 'archer' | 'recruits' | 'donkeys'>;
  /** Below 1 shows more of the road. */
  zoom?: number;
  count: number;
  kinds: WaystoneKind[];
  /** Houses at the start of the road, and a town toward its end. */
  townEnd: number;
  secondTown: [number, number];
  /** Share of the whole route this segment covers, and where it starts. */
  routeFrom: number;
  routeTo: number;
  /** The narrator's word to the player as this stretch begins: what is happening and what to do (a voice line key). */
  brief?: string;
  /**
   * The time of day it runs from and into: the sky the scene before it ends in, and the one the
   * scene after it begins in (a theme name, or a phase of the day for a scene drawn under `skyTheme`).
   * The sun moves the whole way between them.
   */
  sky?: { from?: string | number; to?: string | number };
}

export const SEGMENTS: Segment[] = [
  {
    tuning: tuning({ theme: 'nob-morning', seed: 2101, pursuer: 'soldier', escort: 2 }),
    count: 5,
    kinds: ['spear', 'spear', 'spear', 'spear', 'spear'],
    // Open field from the start: the chase picks David up in the field where he parted from Jonathan
    townEnd: -1e9,
    secondTown: [5500, 7000],
    routeFrom: 0,
    routeTo: 0.5,
    brief: 'brief_l2a',
    sky: { from: 0.28, to: 'nob-morning' },
  },
  {
    tuning: tuning({ theme: 'lowland-day', seed: 2102, pursuer: 'doeg' }),
    count: 5,
    kinds: ['spear', 'sentry', 'spear', 'sentry', 'sentry'],
    townEnd: -1e9,
    secondTown: [5800, 7200],
    routeFrom: 0,
    routeTo: 1,
    brief: 'brief_l2b',
    sky: { from: 'lowland-day', to: 'lowland-day' },
  },
];
SEGMENTS[1].routeFrom = 0.5;

/** Where the chase left off, so a scene can pick up without a cut. */
export interface Handover {
  lead: number;
  runPhase: number;
  camX: number;
}

// ─────────────────────────────────────────────── opening

// The long table: Saul on his throne at the far left, Abner at his side
// (1 Samuel 20:25), men and women of the court along it, David's empty place,
// and Jonathan at the far right.
const FEAST = {
  saulX: -150,
  abnerX: -124,
  guests: [
    { x: -98, kind: 'woman' },
    { x: -72, kind: 'guest' },
    { x: -46, kind: 'woman' },
    { x: -20, kind: 'guest' },
    { x: 6, kind: 'woman' },
    { x: 32, kind: 'guest' },
    { x: 58, kind: 'woman' },
    { x: 84, kind: 'guest' },
  ] as { x: number; kind: 'woman' | 'guest' }[],
  seatX: 110,
  jonX: 136,
  tableX: -136,
  tableW: 290,
  wallX: 168,
};
const FEAST_ZOOM = 0.64;
// Well back from the start of the chase road, so David runs on from the field into the chase
const FIELD = { stone: -750, jon: -830, lad: -812, arrowAt: -608, soldiers: -1100 };
/** How far from Jonathan David kneels to bow. */
const BOW_GAP = 38;

export const INTRO2 = {
  // The feast
  narrate: 1.4,
  saulLine: 5.6,
  jonLine: 9.2,
  windup: [12.0, 13.2] as const,
  release: 13.4,
  /** The javelin crosses the whole hall. */
  javelinHit: 14.05,
  narrateJavelin: 14.2,
  jonLeaves: [15.4, 16.8] as const,
  feastEnd: 17.2,
  // Night and day pass over the field
  lapse: [17.2, 23.6] as const,
  // The field
  walkIn: [23.6, 25.6] as const,
  /** The narrator: David hidden by the stone Ezel, and the sign agreed (the lad and the arrows). */
  sign: 26.0,
  draw: [33.6, 34.4] as const,
  shot: 34.45,
  arrowLands: 35.3,
  /** "Is not the arrow beyond you? Make haste…": the lad does not move until he hears it. */
  jonArrow: 35.6,
  ladRuns: [37.9, 39.5] as const,
  /** He stoops for the arrow. */
  pick: [39.5, 40.1] as const,
  ladBack: [40.2, 42.0] as const,
  give: [42.0, 42.6] as const,
  ladLeaves: [42.8, 44.6] as const,
  /** Jonathan watches the lad go, to be sure he is gone. */
  lookBack: [43.0, 45.4] as const,
  davidRises: 45.6,
  davidWalks: [45.9, 47.0] as const,
  /** The narrator: David bows, embraces Jonathan and weeps, his thanks to his friend (20:41). */
  thanks: 46.4,
  bows: [47.2, 50.6] as const,
  embrace: [50.8, 57.6] as const,
  peace: 55.6,
  soldiersHeard: 57.2,
  jonHides: [58.0, 58.6] as const,
  run: 58.4,
  end: 62.4,
};

export function intro2(): Cutscene {
  const I = INTRO2;
  const feast: Part = {
    duration: I.feastEnd,
    frame(t, view) {
      const zoom = FEAST_ZOOM + 0.05 * smooth(seg(t, 0, I.feastEnd));
      const camX = -8 + 12 * smooth(seg(t, 0, I.feastEnd)) - view.span / zoom / 2;
      const windup = smooth(seg(t, I.windup[0], I.windup[1]));
      const thrown = t >= I.release;
      const follow = smooth(seg(t, I.release, I.release + 0.45));
      // Saul: on his throne, rises to speak, draws back and hurls the javelin.
      const standing = t >= I.saulLine;
      const saul: FigureSpec = thrown
        ? { kind: 'saul', pose: 'throw', amount: follow, glow: 1 }
        : t >= I.windup[0]
          ? { kind: 'saul', pose: 'windup', amount: windup, held: 'javelin', glow: 0.4 + windup * 0.6 }
          : standing
            ? { kind: 'saul', pose: 'stand', held: 'javelin', glow: 0.5 }
            : { kind: 'saul', pose: 'sit', held: null, glow: 0.2 };
      const saulX = standing ? FEAST.saulX + 12 * smooth(seg(t, I.saulLine, I.saulLine + 0.6)) : FEAST.saulX;
      const jonDuck = t >= I.release + 0.2 && t < I.javelinHit + 0.6;
      const leave = walk(t, I.jonLeaves[0], I.jonLeaves[1], FEAST.jonX, FEAST.jonX + 150);
      const jon: FigureSpec =
        t >= I.jonLeaves[0]
          ? { kind: 'jonathan', pose: leave.moving ? 'run' : 'stand', phase: leave.phase, facing: 1 }
          : jonDuck
            ? { kind: 'jonathan', pose: 'duck', facing: -1 }
            : t >= I.jonLine && t < I.windup[0]
              ? { kind: 'jonathan', pose: 'stand', facing: -1 }
              : { kind: 'jonathan', pose: t >= I.javelinHit ? 'stand' : 'sit', facing: -1 };
      const props: Prop[] = [
        { type: 'hanging', x0: FEAST.saulX - 24, x1: FEAST.saulX + 30 },
        { type: 'throne', x: FEAST.saulX },
        { type: 'table', x: FEAST.tableX, w: FEAST.tableW, front: true },
        { type: 'emptySeat', x: FEAST.seatX, glow: 0.5 + 0.5 * Math.sin(t * 2.2) },
      ];
      // The javelin: from Saul's hand, the length of the hall, over Jonathan's head into the wall.
      let spearX = -1e9;
      if (thrown) {
        const x0 = saulX + 12;
        const x1 = FEAST.wallX;
        const u = seg(t, I.release, I.javelinHit);
        const q = t - I.javelinHit;
        spearX = lerp(x0, x1, u);
        props.push({
          type: 'javelin',
          x: spearX,
          h: 42 + Math.sin(u * Math.PI) * 6 - u * 4,
          stuck: u >= 1,
          rot: u >= 1 ? Math.sin(q * 38) * 0.09 * Math.exp(-q * 3.5) : -Math.atan2(6 * Math.PI * Math.cos(u * Math.PI) - 4, Math.abs(x1 - x0)),
        });
      }
      const inFlight = thrown && t < I.javelinHit;
      const actors: SceneActor[] = [
        { x: saulX, h: standing ? 0 : 7, spec: saul },
        { x: FEAST.abnerX, spec: { kind: 'abner', pose: thrown && t < I.javelinHit + 1 ? 'look' : 'sit', facing: 1 } },
      ];
      FEAST.guests.forEach((g, i) => {
        // Heads down as the javelin flies over; after, they turn to look.
        const flinch = inFlight && Math.abs(spearX - g.x) < 34;
        const shock = t > I.javelinHit && t < I.javelinHit + 0.9;
        const after = t > I.javelinHit;
        // While the king and his son speak, the table turns to watch them.
        const watching = t >= I.saulLine && t < I.windup[0];
        actors.push({
          x: g.x,
          spec: {
            kind: g.kind,
            variant: i >> 1,
            pose: flinch || shock ? 'cower' : after || watching ? 'sit' : 'eat',
            t: t + i * 1.3,
            facing: after ? 1 : watching ? (t < I.jonLine ? -1 : 1) : i % 3 === 0 ? -1 : 1,
          },
        });
      });
      actors.push({ x: leave.x, spec: jon });
      return {
        camX,
        zoom,
        backdrop: { kind: 'feast' },
        props,
        actors,
        letterbox: 1,
        fade: 1 - seg(t, 0, 1.2),
      };
    },
    cues: [
      { at: I.narrate, run: say('l2_feast', true) },
      { at: I.saulLine, run: say('l2_saulFetch') },
      { at: I.jonLine, run: say('l2_jonathanWhy') },
      { at: I.windup[0] + 0.3, run: (a) => a.sfx('windup') },
      { at: I.release, run: (a) => a.sfx('throw') },
      {
        at: I.javelinHit,
        run: (a) => {
          a.sfx('spearMiss');
          a.shake(6);
        },
      },
      { at: I.narrateJavelin + 0.3, run: say('l2_javelin') },
    ],
  };

  const fieldStart = I.lapse[0];
  const field: Part = {
    duration: I.end - fieldStart,
    xfade: 1.4,
    frame(tt, view) {
      const t = tt + fieldStart;
      // Night passes, then the day, to the next morning.
      const phase = 0.72 + 0.56 * smooth(seg(t, I.lapse[0], I.lapse[1]));
      const W = view.span;
      const cam0 = FIELD.stone - W * 0.42;

      // Jonathan and the lad walk in.
      const jonIn = walk(t, I.walkIn[0], I.walkIn[1], FIELD.jon - 100, FIELD.jon);
      const ladRun = walk(t, I.ladRuns[0], I.ladRuns[1], FIELD.lad, FIELD.arrowAt + 4);
      const ladBack = walk(t, I.ladBack[0], I.ladBack[1], FIELD.arrowAt + 4, FIELD.jon + 14);
      const ladOut = walk(t, I.ladLeaves[0], I.ladLeaves[1], FIELD.jon + 14, FIELD.jon - 160);
      let ladX = t < I.walkIn[1] ? lerp(FIELD.lad - 100, FIELD.lad, smooth(seg(t, I.walkIn[0], I.walkIn[1]))) : FIELD.lad;
      let ladSpec: FigureSpec = { kind: 'lad', pose: 'stand', facing: 1 };
      if (t < I.walkIn[1]) ladSpec = { kind: 'lad', pose: t > I.walkIn[0] ? 'run' : 'stand', phase: ladX * 0.075, facing: 1 };
      else if (t < I.ladRuns[0]) {
        // Waits by Jonathan, watching the arrow fly over him, until he is told to make haste
        ladSpec = { kind: 'lad', pose: t > I.shot && t < I.jonArrow + 1.4 ? 'look' : 'stand', facing: t > I.shot ? 1 : -1 };
      } else if (t < I.pick[0]) {
        ladX = ladRun.x;
        ladSpec = { kind: 'lad', pose: ladRun.moving ? 'run' : 'stand', phase: ladRun.phase, facing: 1 };
      } else if (t < I.ladBack[0]) {
        ladX = ladRun.x;
        ladSpec = { kind: 'lad', pose: t < I.pick[1] ? 'duck' : 'stand', facing: 1 };
      } else if (t < I.ladLeaves[0]) {
        ladX = ladBack.x;
        ladSpec = { kind: 'lad', pose: ladBack.moving ? 'run' : 'stand', phase: ladBack.phase, facing: -1, held: t > I.give[1] ? 'bow' : null };
      } else {
        ladX = ladOut.x;
        ladSpec = { kind: 'lad', pose: ladOut.moving ? 'run' : 'stand', phase: ladOut.phase, facing: -1, held: 'bow' };
      }

      // Jonathan: walks in, shoots, gives his bow to the lad, embraces David, hides.
      const draw = smooth(seg(t, I.draw[0], I.draw[1]));
      const hide = walk(t, I.jonHides[0], I.jonHides[1], FIELD.jon + 8, FIELD.stone - 3);
      let jonX = jonIn.x;
      let jon: FigureSpec = { kind: 'jonathan', pose: jonIn.moving ? 'run' : 'stand', phase: jonIn.phase, facing: 1, held: 'bow' };
      if (t >= I.draw[0] && t < I.shot + 0.5) jon = { kind: 'jonathan', pose: 'shoot', amount: t < I.shot ? draw : 0, facing: 1, held: 'bow' };
      else if (t >= I.give[0] && t < I.give[1]) jon = { kind: 'jonathan', pose: 'give', facing: 1, held: 'bow' };
      else if (t >= I.give[1] && t < I.lookBack[1]) {
        // He watches the lad all the way back to the city before David may come out
        jon = { kind: 'jonathan', pose: t > I.lookBack[0] ? 'look' : 'stand', facing: t > I.lookBack[0] ? -1 : 1 };
      } else if (t >= I.give[1]) jon = { kind: 'jonathan', pose: 'stand', facing: 1 };
      if (t >= I.embrace[0] && t < I.embrace[1]) {
        jonX = FIELD.jon + 8;
        jon = { kind: 'jonathan', pose: t < I.embrace[0] + 1.4 ? 'embrace' : 'weep', facing: 1 };
      } else if (t >= I.davidWalks[0] && t < I.embrace[0]) {
        jonX = lerp(FIELD.jon, FIELD.jon + 8, seg(t, I.davidWalks[0], I.davidWalks[1]));
      }
      if (t >= I.soldiersHeard && t < I.jonHides[0]) {
        jonX = FIELD.jon + 8;
        jon = { kind: 'jonathan', pose: 'look', facing: -1 };
      } else if (t >= I.jonHides[0]) {
        jonX = hide.x;
        jon = { kind: 'jonathan', pose: hide.moving ? 'run' : 'duck', phase: hide.phase, facing: 1 };
      }

      // David: hidden behind the stone, rises, bows three times, embraces Jonathan, runs.
      const dWalk = walk(t, I.davidWalks[0], I.davidWalks[1], FIELD.stone, FIELD.jon + BOW_GAP);
      // After the bows he rises and goes to Jonathan
      const dClose = walk(t, I.bows[1], I.embrace[0] + 0.3, FIELD.jon + BOW_GAP, FIELD.jon + 22);
      const runU = seg(t, I.run, I.end);
      let davidX = FIELD.stone;
      let david: FigureSpec = { kind: 'david', pose: 'duck', facing: -1 };
      if (t >= I.davidRises) {
        davidX = dWalk.x;
        david = { kind: 'david', pose: dWalk.moving ? 'run' : 'stand', phase: dWalk.phase, facing: -1 };
      }
      if (t >= I.bows[0] && t < I.bows[1]) {
        // On one knee, bowing three times (20:41), well apart from Jonathan
        const k = Math.abs(Math.sin(seg(t, I.bows[0] + 0.3, I.bows[1] - 0.2) * Math.PI * 3));
        david = { kind: 'david', pose: 'kneelbow', amount: t < I.bows[0] + 0.3 || t > I.bows[1] - 0.2 ? 0 : k, facing: -1 };
      } else if (t >= I.bows[1] && t < I.embrace[1]) {
        davidX = dClose.x;
        david = dClose.moving
          ? { kind: 'david', pose: 'walk', phase: dClose.phase, facing: -1 }
          : { kind: 'david', pose: t < I.embrace[0] + 1.4 ? 'embrace' : 'weep', facing: -1 };
      }
      if (t >= I.soldiersHeard && t < I.run) david = { kind: 'david', pose: 'look', facing: -1 };
      if (t >= I.run) {
        davidX = FIELD.jon + 22 + launch(runU, -LEAD_X - (FIELD.jon + 22), I.end - I.run, L2.speed);
        david = { kind: 'david', pose: 'run', phase: davidX * 0.075, facing: 1 };
      }

      // Saul's soldiers come over the hill from the left.
      const actors: SceneActor[] = [];
      if (t >= I.soldiersHeard) {
        const sU = seg(t, I.soldiersHeard + 0.4, I.end);
        const lead = FIELD.soldiers + launch(sU, -LEAD_X - L2.startLead - FIELD.soldiers, I.end - I.soldiersHeard - 0.4, L2.speed);
        for (let i = 2; i >= 0; i--) {
          actors.push({
            x: lead - i * 20,
            spec: { kind: 'soldier', pose: sU > 0 ? 'run' : 'stand', phase: 1.3 + (lead + L2.startLead) * 0.075 * 1.02 + i * 1.7, held: 'javelin', alpha: i ? 0.85 : 1 },
          });
        }
      }
      actors.push({ x: ladX, spec: ladSpec, label: t > I.walkIn[1] && t < I.ladLeaves[0] ? 'The lad' : undefined }, { x: jonX, spec: jon }, { x: davidX, spec: david });

      // The arrow, shot beyond the lad.
      const props: Prop[] = [{ type: 'stone', x: FIELD.stone, front: true }];
      if (t >= I.shot && t < I.pick[0] + 0.3) {
        const u = seg(t, I.shot, I.arrowLands);
        const x = lerp(FIELD.jon + 6, FIELD.arrowAt, u);
        const h = 34 + Math.sin(u * Math.PI) * 26 - u * 32;
        props.push({ type: 'arrow', x, h: Math.max(2, h), rot: u < 1 ? -0.5 + u * 1.1 : 0.6 });
      }
      if (t >= I.embrace[0] + 1.2 && t < I.embrace[1]) {
        // Tears falling before their faces, where they can be seen
        props.push({ type: 'drops', x: jonX + 6, h: 37, t, color: 'rgba(165, 222, 238, 0.95)', tear: true, front: true });
        props.push({ type: 'drops', x: davidX - 6, h: 36, t: t + 0.6, color: 'rgba(165, 222, 238, 0.95)', tear: true, front: true });
      }

      // Camera holds on the field, then eases onto the chase framing as David runs.
      const kk = smooth(runU);
      const camPlay = chaseCamX(view, davidX, actors.length ? (t >= I.soldiersHeard ? actors[2].x : -L2.startLead) : -L2.startLead);
      return {
        camX: cam0 + (camPlay - cam0) * kk,
        backdrop: { kind: 'sky', phase, land: SEGMENTS[0].tuning.theme, road: SEGMENTS[0] },
        props,
        actors,
        letterbox: 1,
        fade: 0,
        title: t > I.lapse[1] - 1.6 && t < I.lapse[1] + 1.2 ? 'The next morning' : undefined,
      };
    },
    cues: [
      { at: I.lapse[1] - fieldStart - 1.6, run: say('l2_morning', true) },
      { at: I.draw[0] - fieldStart, run: (a) => a.sfx('bowstring') },
      { at: I.sign - fieldStart, run: say('l2_sign') },
      { at: I.jonArrow - fieldStart, run: say('l2_arrow', true) },
      { at: I.thanks - fieldStart, run: say('l2_thanks') },
      { at: I.peace - fieldStart, run: say('l2_peace') },
      { at: I.soldiersHeard - fieldStart, run: (a) => a.sfx('soldiers') },
    ],
  };
  return { ...sequence('l2-intro', [feast, field], ['l2_feast', 'l2_saulFetch', 'l2_jonathanWhy', 'l2_javelin', 'l2_morning', 'l2_sign', 'l2_arrow', 'l2_thanks', 'l2_peace']), runsIn: true };
}

// ─────────────────────────────────────────────── Nob

const TEMPLE = { priest: 30, table: 58, lamp: -44, ephod: 84, davidAt: -6 };
/** The sanctuary's high windows; Doeg watches from the right-most (21:7). */
const WINDOWS = [-70, -20, 30, 80];
const PEEK_X = 88;

/**
 * Nob. Ahimelech always gives David Goliath's sword; the holy bread only when at least three of
 * the five questions on the road to Nob were answered right (otherwise the narrator says so).
 */
export function nobScene(bread: boolean, from: Handover): Cutscene {
  const gifts = true;
  const L = L2.length;
  const v = L2.speed;
  const SANCT = L + 70;
  const door = SANCT + 22;

  // 1. David turns in at the sanctuary door (at its left end). The soldiers
  //    pull up right outside it, look at each other, shrug, scratch their
  //    heads, then run on across the front of the house and off to the right.
  const s0 = L - from.lead;
  const stopFront = door - 6;
  const tRun = Math.max(0.2, (stopFront - s0 - 20) / v);
  const tStop = tRun + 0.27;
  const tGo = tStop + 3.4;
  const outside: Part = {
    duration: tGo + 2.4,
    frame(t, view) {
      const dStop = door - L;
      const dx = dStop * (1 - Math.pow(1 - Math.min(1, (t * v) / (2 * dStop)), 2));
      const tIn = (2 * dStop) / v;
      const gone = seg(t, tIn - 0.1, tIn + 0.35);
      // Front soldier: runs, pulls up at the door, then runs on.
      let xF: number;
      if (t < tRun) xF = s0 + v * t;
      else if (t < tStop) xF = stopFront - 20 * Math.pow(1 - (t - tRun) / 0.27, 2);
      else xF = stopFront + launch(seg(t, tGo, tGo + 2.4), 320, 2.4, v);
      const actors: SceneActor[] = [];
      for (let i = 2; i >= 0; i--) {
        const x = xF - i * 20;
        const c = t - tStop;
        let pose: FigureSpec['pose'] = 'run';
        let facing: 1 | -1 = 1;
        if (t >= tStop && t < tGo) {
          // Confusion, each in his own way
          if (i === 0) {
            pose = c < 1.1 ? 'look' : c < 2.3 ? 'shrug' : 'scratch';
            facing = c < 2.3 ? -1 : 1;
          } else if (i === 1) {
            pose = c < 0.8 ? 'look' : c < 2.2 ? 'scratch' : 'shrug';
            facing = c < 0.8 ? 1 : -1;
          } else {
            pose = c < 1.4 ? 'shrug' : c < 2.6 ? 'look' : 'point';
            facing = 1;
          }
        }
        actors.push({
          x,
          spec: { kind: 'soldier', pose, t, phase: from.runPhase * 1.02 + 1.3 + (x - s0) * 0.075 + i * 1.7, facing, held: 'javelin', alpha: i ? 0.9 : 1 },
        });
      }
      actors.push({ x: L + dx, spec: { kind: 'david', pose: dx < dStop - 1 ? 'run' : 'stand', phase: from.runPhase + dx * 0.075, alpha: 1 - gone } });
      const target = SANCT + 95 - view.span * 0.5;
      const tau = Math.max(0.5, Math.abs(target - from.camX) / v);
      return {
        camX: from.camX + (target - from.camX) * (1 - Math.exp(-t / tau)),
        backdrop: { kind: 'theme', theme: 'nob-morning', town: true },
        props: [
          { type: 'sanctuary', x: SANCT },
          { type: 'altar', x: SANCT + 240 },
        ],
        actors,
        letterbox: 1 - Math.exp(-t / 0.6),
        fade: 0,
      };
    },
    cues: [
      { at: 0.6, run: (a) => a.sfx('arrival') },
      { at: tGo + 0.2, run: (a) => a.sfx('soldiers') },
    ],
  };

  // 2. Inside: Ahimelech, the showbread and the sword. Doeg peers in at the
  //    right-most window a little after David arrives, and slips away left,
  //    passing behind the other windows, before the talk is done.
  const T = { enter: [0.4, 2.0], ahim: 2.2, face: [5.0, 5.8], bread: [6.2, 7.0], give: [7.2, 8.4], life: 8.0, narrBread: 8.6, noBread: 6.0, toEphod: [11.6, 12.4], back: [12.8, 13.6], swordLine: 13.0, leave: [18.6, 22.6], davidLine: 20.4, takes: 22.8, exit: [24.0, 25.4], end: 26.4 } as const;
  const inside: Part = {
    duration: T.end,
    xfade: 1.0,
    frame(t, view) {
      const enter = walk(t, T.enter[0], T.enter[1], -130, TEMPLE.davidAt);
      const exit = walk(t, T.exit[0], T.exit[1], TEMPLE.davidAt, 170);
      const davidX = t < T.exit[0] ? enter.x : exit.x;
      const moving = enter.moving || exit.moving;
      let held: FigureSpec['held'] = null;
      if (gifts && T.takes !== undefined && t >= T.takes) held = 'sword';
      else if (bread && t >= T.give[1] - 0.3) held = 'bread';
      const david: FigureSpec = { kind: 'david', pose: moving ? 'run' : 'stand', phase: davidX * 0.075, facing: 1, held };

      // Ahimelech trembles (21:1), fetches the bread, then the sword from behind the ephod.
      let ax = TEMPLE.priest;
      let aSpec: FigureSpec = { kind: 'priest', pose: 'stand', facing: -1 };
      const tremble = t > T.ahim - 0.3 && t < T.ahim + 3.4 ? Math.sin(t * 40) * 0.5 : 0;
      ax += tremble;
      if (gifts && T.bread && T.give && T.toEphod && T.back) {
        const toBread = walk(t, T.bread[0], T.bread[1], TEMPLE.priest, TEMPLE.table - 10);
        const backBread = walk(t, T.give[0], T.give[0] + 0.5, TEMPLE.table - 10, TEMPLE.priest - 8);
        const toEphod = walk(t, T.toEphod[0], T.toEphod[1], bread ? TEMPLE.priest - 8 : TEMPLE.priest, TEMPLE.ephod - 8);
        const back = walk(t, T.back[0], T.back[1], TEMPLE.ephod - 8, TEMPLE.priest - 6);
        if (!bread && t < T.toEphod[0]) {
          // No bread this time: he stays where he is until he goes for the sword
          ax = TEMPLE.priest;
        } else if (t >= T.bread[0] && t < T.give[0]) {
          ax = toBread.x;
          aSpec = { kind: 'priest', pose: toBread.moving ? 'run' : 'stand', phase: toBread.phase, facing: 1, held: t > T.bread[1] ? 'bread' : null };
        } else if (t >= T.give[0] && t < T.give[1]) {
          ax = backBread.x;
          aSpec = { kind: 'priest', pose: 'give', facing: -1, held: t < T.give[1] - 0.3 ? 'bread' : null };
        } else if (t >= T.give[1] && t < T.toEphod[0]) {
          ax = TEMPLE.priest - 8;
        } else if (t >= T.toEphod[0] && t < T.back[0]) {
          ax = toEphod.x;
          aSpec = { kind: 'priest', pose: toEphod.moving ? 'run' : 'stand', phase: toEphod.phase, facing: 1, held: t > T.toEphod[1] ? 'bundle' : null };
        } else if (t >= T.back[0]) {
          ax = back.x;
          const giving = t < T.takes!;
          aSpec = { kind: 'priest', pose: back.moving ? 'run' : giving ? 'give' : 'stand', phase: back.phase, facing: -1, held: giving ? 'bundle' : null };
        }
      }
      // Doeg: slides into view at the edge of the right-most window, watches, then goes left.
      const faceIn = smooth(seg(t, T.face[0], T.face[1]));
      const goU = seg(t, T.leave[0], T.leave[1]);
      const doegX = goU > 0 ? lerp(PEEK_X, WINDOWS[0] - 40, goU) : lerp(PEEK_X + 14, PEEK_X, faceIn);
      const props: Prop[] = [
        { type: 'windows', xs: WINDOWS, doeg: { x: doegX, alpha: faceIn * (goU >= 1 ? 0 : 1), label: faceIn * (1 - seg(t, T.leave[1] - 0.6, T.leave[1])) } },
        { type: 'lampstand', x: TEMPLE.lamp },
        { type: 'incense', x: 106 },
        { type: 'ephod', x: TEMPLE.ephod, sword: !(gifts && T.toEphod && t > T.toEphod[1]) },
        { type: 'showbread', x: TEMPLE.table, loaves: bread && t > T.bread[1] ? 7 : 12 },
      ];
      return {
        camX: 20 - view.span * 0.5,
        backdrop: { kind: 'temple' },
        props,
        actors: [
          { x: ax, spec: aSpec, label: 'Ahimelech' },
          { x: davidX, spec: david },
        ],
        letterbox: 1,
        fade: smooth(seg(t, T.end - 1.0, T.end)),
      };
    },
    cues: [
      { at: T.ahim, run: say('l2_ahimelech', true) },
      // Doeg at the window: an uneasy sound as he is seen watching
      { at: T.face[0], run: (a: CueApi) => a.sfx('spy') },
      ...(bread
        ? [
            { at: T.life, run: (a: CueApi) => a.sfx('giftBread') },
            { at: T.narrBread, run: say('l2_bread') },
          ]
        : [{ at: T.noBread, run: say('l2_noBread') }]),
      { at: T.swordLine, run: say('l2_sword') },
      { at: T.davidLine, run: say('l2_davidSword') },
      { at: T.takes, run: (a: CueApi) => a.sfx('giftSword') },
    ],
  };

  // 3. Meanwhile.
  const meanwhile: Part = {
    duration: 2.8,
    frame: () => ({ ...blank(), title: 'Meanwhile', fade: 0 }),
    cues: [{ at: 0.3, run: say('l2_meanwhile', true) }],
  };

  // 4. At Gibeah, under the tamarisk before Saul's house, Doeg tells Saul
  //    (22:6–9); Saul gives the order (22:17–18). They stand well apart.
  const COURT = { saul: -70, tree: -76, doeg: 70 };
  const court: Part = {
    duration: 12.0,
    xfade: 1.0,
    frame(t, view) {
      const zoom = 0.8;
      const arrive = walk(t, 0.6, 2.6, 220, COURT.doeg);
      const leave = walk(t, 10.2, 11.8, COURT.doeg, 260);
      const dx = t < 10.2 ? arrive.x : leave.x;
      const doeg: FigureSpec =
        t >= 10.2
          ? { kind: 'doeg', pose: 'run', phase: leave.phase, facing: 1 }
          : t >= 2.6 && t < 3.6
            ? { kind: 'doeg', pose: 'bow', amount: 0.6, facing: -1 }
            : t >= 8.6 && t < 9.8
              ? { kind: 'doeg', pose: 'bow', amount: 0.8, facing: -1 }
              : { kind: 'doeg', pose: arrive.moving ? 'run' : 'point', phase: arrive.phase, facing: -1 };
      const saul: FigureSpec =
        t >= 6.4
          ? { kind: 'saul', pose: t >= 6.8 && t < 10.2 ? 'point' : 'stand', held: t >= 6.8 && t < 10.2 ? null : 'javelin', glow: 0.8 }
          : { kind: 'saul', pose: 'sit', held: 'javelin', glow: 0.3 };
      return {
        camX: 0 - view.span / zoom / 2,
        zoom,
        backdrop: { kind: 'theme', theme: 'gibeah-day', town: true },
        props: [
          { type: 'palace', x: -150, w: 300, style: 'saul' },
          { type: 'tree', x: COURT.tree },
        ],
        actors: [
          { x: COURT.saul - 50, spec: { kind: 'soldier', pose: 'stand', held: 'javelin', alpha: 0.85 } },
          { x: COURT.saul - 32, spec: { kind: 'soldier', pose: 'stand', held: 'javelin', alpha: 0.92 } },
          { x: COURT.saul, spec: saul },
          { x: dx, spec: doeg, label: 'Doeg' },
        ],
        letterbox: 1,
        fade: 0,
      };
    },
    cues: [
      { at: 3.0, run: say('l2_doegReport', true) },
      { at: 6.8, run: say('l2_saulOrder') },
    ],
  };

  // 5. Doeg returns to Nob. David is gone. The deed itself is not shown (22:18–20).
  const priests: Part = {
    duration: 14.6,
    xfade: 1.0,
    frame(t, view) {
      const enter = walk(t, 0.4, 1.8, -130, -18);
      const raise = smooth(seg(t, 2.2, 2.8));
      const doeg: FigureSpec = t < 2.2 ? { kind: 'doeg', pose: enter.moving ? 'run' : 'stand', phase: enter.phase, facing: 1, held: 'sword' } : { kind: 'doeg', pose: 'swing', amount: 0.05 * (1 - raise), facing: 1, held: 'sword', glow: 0.6 };
      const back = smooth(seg(t, 1.8, 2.8)) * 8;
      const dark = t >= 3.1;
      return {
        ...(dark ? blank() : {}),
        camX: 20 - view.span * 0.5,
        backdrop: dark ? { kind: 'black' } : { kind: 'temple' },
        props: dark
          ? []
          : [
              { type: 'windows', xs: WINDOWS },
              { type: 'lampstand', x: TEMPLE.lamp },
              { type: 'incense', x: 106 },
              { type: 'ephod', x: TEMPLE.ephod, sword: false },
              { type: 'showbread', x: TEMPLE.table, loaves: bread ? 7 : 12 },
            ],
        actors: dark
          ? []
          : [
              { x: TEMPLE.priest + back, spec: { kind: 'priest', pose: 'look', facing: -1 }, label: 'Ahimelech' },
              { x: TEMPLE.priest + 18 + back, spec: { kind: 'priest', pose: 'stand', facing: -1, alpha: 0.9 } },
              { x: TEMPLE.priest + 34 + back, spec: { kind: 'priest', pose: 'stand', facing: -1, alpha: 0.8 } },
              { x: enter.x, spec: doeg, label: 'Doeg' },
            ],
        letterbox: 1,
        tint: { color: '#3a0606', amount: 0.25 * seg(t, 1.6, 2.8) },
        // A quick fade to black as he raises the sword
        fade: dark ? 0 : smooth(seg(t, 2.7, 3.1)),
      };
    },
    cues: [
      { at: 2.4, run: (a) => a.sfx('unsheathe') },
      { at: 3.6, run: say('l2_priests', true) },
      { at: 8.0, run: say('l2_abiathar') },
    ],
  };

  // 6. Back to David.
  // He is already on the road to Gath, running, where the chase picks him up.
  const GATH_RUN = 7.6;
  const toGath: Part = {
    duration: GATH_RUN,
    frame: (t, view) => {
      const x = -LEAD_X + (t - GATH_RUN) * SEGMENTS[1].tuning.baseSpeed;
      return {
        camX: chaseCamX(view, x, x - SEGMENTS[1].tuning.startLead),
        backdrop: { kind: 'theme', theme: SEGMENTS[1].tuning.theme, road: SEGMENTS[1] },
        props: [],
        actors: [{ x, spec: { kind: 'david', pose: 'run', phase: x * 0.075, facing: 1, held: gifts ? 'sword' : null } }],
        letterbox: 1,
        title: t < GATH_RUN - 1.4 ? 'Meanwhile, David…' : undefined,
        note: t < GATH_RUN - 1.4 ? '1 Samuel 21:10' : undefined,
        fade: Math.max(1 - smooth(seg(t, 0, 0.8)), 0.55 * (1 - smooth(seg(t, 0.8, 2.6)))),
      };
    },
    cues: [{ at: 0.8, run: say('l2_toGath', true) }],
  };

  return { ...sequence('l2-nob', [outside, inside, meanwhile, court, priests, toGath], [
    'l2_ahimelech',
    'l2_bread',
    'l2_noBread',
    'l2_sword',
    'l2_davidSword',
    'l2_meanwhile',
    'l2_doegReport',
    'l2_saulOrder',
    'l2_priests',
    'l2_abiathar',
    'l2_toGath',
  ]), runsIn: true };
}

// ─────────────────────────────────────────────── Gath

/**
 * Gath: David runs into the busy city, past King Achish and his servant
 * before the palace, and reaches the gate (it faces into the scene, so it is
 * not drawn). The servant knows him (21:11); he is afraid (21:12). Guards come
 * to take him and stop short as he feigns madness: pacing, scratching at the
 * gate, falling to his knees and striking his head with his hands, spittle in his
 * beard (21:13). Achish waves him off (21:14–15).
 */
export function gathScene(from: Handover, sword: boolean): Cutscene {
  const L = L2.length;
  const v = L2.speed;
  const G = L + 405; // the gate
  const ACHISH = L + 282;
  const SERVANT = L + 258;
  const CRAZE = 9.0;
  /**
   * Twice he drops to his knees and beats his head with his hands, each time twice, and between
   * them he paces and scrabbles at the gate again.
   */
  const FITS = [
    { knees: 11.0, bangs: [11.9, 12.7], rise: 13.2, facing: 1 as const },
    { knees: 16.0, bangs: [16.9, 17.7], rise: 18.2, facing: -1 as const },
  ];
  const BANGS = FITS.flatMap((f) => f.bangs);
  const ACHISH_LINE = 19.6;
  const OFF = 23.2;
  /** The pacing clock: how long he has been on his feet in his madness (it stops while he kneels). */
  const paced = (t: number) => {
    let c = Math.max(0, t - CRAZE);
    for (const f of FITS) c -= Math.max(0, Math.min(t, f.rise) - f.knees);
    return c;
  };
  const crowd = [
    { x: L + 36, i: 1, moving: true },
    { x: L + 72, i: 2 },
    { x: L + 110, i: 3, moving: true },
    { x: L + 150, i: 4 },
    { x: L + 188, i: 5, moving: true },
    { x: L + 226, i: 6 },
    { x: L + 330, i: 7, moving: true },
    { x: L + 360, i: 8 },
    { x: L + 452, i: 9, moving: true },
  ];
  const part: Part = {
    duration: 26.8,
    frame(t, view) {
      const zoom = 0.86;
      // David slows from a run to a jog through the crowd, then stops at the gate.
      const slow = 72;
      const decel = 1.4;
      const d1 = decel * (v + slow) * 0.5;
      const xRun = t < decel ? v * t - ((v - slow) * t * t) / (2 * decel) : d1 + slow * (t - decel);
      const tStop = decel + (G - L - d1) / slow;
      let davidX = Math.min(L + xRun, G);
      let david: FigureSpec = { kind: 'david', pose: 'run', phase: from.runPhase + (davidX - L) * 0.075, facing: 1, held: sword ? 'sword' : null };
      const props: Prop[] = [
        { type: 'palace', x: L + 190, w: 240, style: 'achish' },
        { type: 'market', x0: L + 20, x1: L + 186 },
      ];
      if (t >= tStop && t < CRAZE) {
        // He hears the servant's words and looks back, afraid.
        david = { kind: 'david', pose: 'look', facing: -1, held: sword ? 'sword' : null };
      } else if (t >= CRAZE && t < OFF) {
        const pace = (c: number) => Math.sin(c * 3.1) * 13;
        const vel = (c: number) => Math.cos(c * 3.1);
        const c = paced(t);
        davidX = G + pace(c);
        const fit = FITS.find((f) => t >= f.knees && t < f.rise);
        if (!fit) {
          david = { kind: 'david', pose: 'mad', t, facing: vel(c) >= 0 ? 1 : -1 };
        } else if (t < fit.knees + 0.5) {
          david = { kind: 'david', pose: 'kneel', facing: fit.facing };
        } else {
          // On his knees: hands drawn back, then brought down hard on his own head.
          const b = fit.bangs.find((x) => t < x + 0.35) ?? fit.bangs[fit.bangs.length - 1];
          const u = t - (b - 0.55);
          const amount = u < 0 ? 0 : u < 0.55 ? Math.pow(u / 0.55, 3) : Math.max(0, 1 - (u - 0.55) / 0.25);
          david = { kind: 'david', pose: 'headbang', amount, facing: fit.facing };
        }
        if (t > CRAZE + 1) props.push({ type: 'drops', x: davidX + 3, h: 36, t, color: 'rgba(236, 236, 226, 0.8)' });
        for (const b of BANGS) if (t >= b && t < b + 0.5) props.push({ type: 'impact', x: davidX + 2, h: 30, t: t - b, size: 0.5 });
      } else if (t >= OFF) {
        // From where the pacing left him
        const x0 = G + Math.sin(paced(OFF) * 3.1) * 13;
        davidX = x0 + launch(seg(t, OFF, OFF + 2), 300, 2, v);
        david = { kind: 'david', pose: 'run', phase: davidX * 0.075, facing: 1 };
      }

      // Doeg gives up at the edge of Philistine land and turns back.
      const dStart = L - from.lead;
      const dx = dStart + 70 * (1 - Math.exp(-t / 0.6));
      const doegBack = walk(t, 1.4, 3.6, dx, dx - 240);
      const doeg: FigureSpec = t < 1.4 ? { kind: 'doeg', pose: t < 1.0 ? 'run' : 'stand', phase: from.runPhase + (dx - dStart) * 0.075, facing: 1 } : { kind: 'doeg', pose: 'run', phase: doegBack.phase, facing: -1 };

      // Achish and his servant before the palace
      const achish: FigureSpec =
        t >= ACHISH_LINE + 1.6 && t < OFF + 1.2
          ? { kind: 'achish', pose: 'wave', t, facing: 1 }
          : t >= ACHISH_LINE && t < ACHISH_LINE + 1.6
            ? { kind: 'achish', pose: 'point', facing: 1 }
            : { kind: 'achish', pose: 'stand', facing: davidX > ACHISH ? 1 : -1 };
      const servant: FigureSpec = { kind: 'servant', pose: t > 2.4 && t < 5.2 ? 'point' : 'stand', facing: davidX > SERVANT ? 1 : -1 };

      // Guards come to take him, and stop short at his madness.
      const guards: SceneActor[] = [];
      for (let i = 0; i < 2; i++) {
        const stopAt = G - 58 - i * 20;
        const g = walk(t, 6.2 + i * 0.3, 9.4, L + 170 - i * 20, stopAt);
        const aside = walk(t, OFF - 0.8, OFF + 0.4, stopAt, stopAt - 16);
        const x = t < OFF - 0.8 ? g.x : aside.x;
        let pose: FigureSpec['pose'] = g.moving ? 'run' : 'stand';
        const c = t - 9.4;
        if (t >= 9.4 && t < OFF - 0.8) pose = i === 0 ? (c % 4 < 2.6 ? 'scratch' : 'look') : c % 3.4 < 1.4 ? 'look' : c % 3.4 < 2.6 ? 'scratch' : 'shrug';
        if (aside.moving) pose = 'run';
        if (t >= 6.2) guards.push({ x, spec: { kind: 'sentry', pose, t: t + i, phase: g.phase * 0.7, facing: aside.moving ? -1 : 1, held: 'javelin' } });
      }

      // The crowd: going about their business, then stopping to stare.
      const staring = t >= CRAZE;
      props.push({
        type: 'crowd',
        people: crowd.map((c) => ({
          x: c.x + (c.moving && !staring ? Math.sin(t * 0.4 + c.i) * 16 : 0),
          i: c.i,
          moving: c.moving && !staring,
          dir: staring ? (c.x < davidX ? 1 : -1) : Math.cos(t * 0.4 + c.i) >= 0 ? 1 : -1,
          arm: staring && c.i % 3 === 0 ? 1.6 : 0.3,
        })),
      });

      const target = (ACHISH + G) * 0.5 + 8 - view.span / zoom / 2;
      const tau = Math.max(0.6, Math.abs(target - from.camX) / v);
      return {
        camX: from.camX + (target - from.camX) * (1 - Math.exp(-t / tau)),
        zoom: 1 + (zoom - 1) * smooth(seg(t, 0, 2.5)),
        backdrop: { kind: 'theme', theme: 'lowland-day', town: true },
        props,
        actors: [
          { x: t < 1.4 ? dx : doegBack.x, spec: doeg },
          { x: SERVANT, spec: servant },
          { x: ACHISH, spec: achish },
          ...guards,
          { x: davidX, spec: david },
        ],
        letterbox: 1 - Math.exp(-t / 0.6),
        fade: smooth(seg(t, 25.4, 26.8)),
      };
    },
    cues: [
      { at: 2.6, run: say('l2_servants', true) },
      { at: 5.4, run: say('l2_afraid') },
      { at: 9.6, run: say('l2_feign') },
      ...BANGS.map((b) => ({
        at: b,
        run: (a: CueApi) => {
          a.sfx('thud');
          a.shake(2);
        },
      })),
      { at: ACHISH_LINE, run: say('l2_achish') },
    ],
  };
  return sequence('l2-gath', [part], ['l2_servants', 'l2_afraid', 'l2_feign', 'l2_achish']);
}
