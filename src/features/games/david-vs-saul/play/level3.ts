/**
 * Level 3: Adullam to Moab (1 Samuel 22:1–4).
 *
 *   Opening   David reaches the cave of Adullam at dusk; his brothers and his
 *             father's house come down to him (22:1). Inside, by lamplight,
 *             the distressed, the indebted and the discontented gather until
 *             he is captain of about four hundred (22:2). At dawn Saul's scouts
 *             are seen; David sends his men scattering into the hills to meet
 *             on the road east, and sets off with his father and mother on
 *             donkeys. (The scouts are dramatised.)
 *   Chase 1   Through the wilderness of Judah down to En-gedi. David guards
 *             the donkeys with his bow; each right answer brings one of his
 *             men back to the road, and each man takes a spear meant for him.
 *   The ford  At dawn by the Dead Sea, David holds the shore with his bow while
 *             the donkeys and his men wade the Lisan ford, then follows
 *             (22:3: "Then David went from there to Mizpah of Moab"). The
 *             route is one possibility; Scripture names only the destination.
 *   Chase 2   Across the Lisan and up into Moab.
 *   Moab      Before the king of Moab David asks shelter for his parents
 *             (22:3); they stay while he is in the stronghold (22:4).
 */
import type { ChaseTuning } from '../../../../content/schema';
import type { FigureSpec, Kind } from './characters';
import { chaseCamX, DONKEY_BACK } from './render';
import { launch, lerp, say, seg, sequence, smooth, walk, type Handover, type Part, type Segment } from './level2';
import { arc, fit } from './prologue';
import { LEAD_X, type CueApi, type Cutscene, type Prop, type SceneActor } from './scene';
import { FOLLOWER_GAP, FOLLOWER_START } from './chase';

export const L3 = {
  speed: 150,
  // Farther back than level 2: room for the line of men between David and the scouts.
  startLead: 200,
  length: 6000,
  zoom: 0.74,
  /** Donkeys ahead of David (mother, then Jesse). */
  donkeys: [36, 64] as const,
};

const tuning = (t: Partial<ChaseTuning> & Pick<ChaseTuning, 'theme' | 'seed'>): ChaseTuning => ({
  length: L3.length,
  baseSpeed: L3.speed,
  startLead: L3.startLead,
  strikes: 3,
  ...t,
});

const OPTIONS = { archer: true, recruits: true, donkeys: true };

export const SEGMENTS3: Segment[] = [
  {
    tuning: tuning({ theme: 'judah-day', seed: 2301, pursuer: 'scouts', escort: 2 }),
    count: 5,
    kinds: ['spear', 'spear', 'spear', 'spear', 'spear'],
    townEnd: -1e9,
    secondTown: [4400, 5650], // En-gedi, then the open shore down to the ford
    routeFrom: 0,
    routeTo: 0.5,
    brief: 'brief_l3a',
    sky: { from: 0.3, to: 'deadsea-dawn' },
    options: OPTIONS,
    zoom: L3.zoom,
  },
  {
    tuning: tuning({ theme: 'lisan-day', seed: 2302, pursuer: 'scouts', escort: 2 }),
    count: 5,
    kinds: ['spear', 'spear', 'spear', 'spear', 'spear'],
    townEnd: -1e9,
    secondTown: [5000, 7000], // the approach to Kir-hareseth
    routeFrom: 0.5,
    routeTo: 1,
    brief: 'brief_l3b',
    sky: { from: 'lisan-day', to: 'moab-dusk' },
    options: OPTIONS,
    zoom: L3.zoom,
  },
];

const rider = (kind: Kind, x: number, phase: number, moving: boolean, facing: 1 | -1 = 1, alpha = 1): SceneActor => ({
  x,
  mount: 'donkey',
  spec: { kind, pose: moving ? 'ride' : 'stand', phase, facing, alpha },
});

/** Deceleration from `v` to a stop at `stop`, starting at `from`, over the distance. */
function glide(t: number, from: number, stop: number, v: number) {
  const d = Math.max(1, stop - from);
  const T = (2 * d) / v;
  const u = Math.min(1, t / T);
  return { x: from + d * (1 - (1 - u) * (1 - u)), moving: u < 1, T };
}

// ─────────────────────────────────────────────── opening: the cave of Adullam

// Well back from the start of the chase road, so David runs on from the cave into the chase
const MOUTH = -840;
const MEN = 12;

export function intro3(): Cutscene {
  // 1. Dusk: David reaches the cave; his family follows.
  const arrive: Part = {
    duration: 11.0,
    frame(t, view) {
      const d = walk(t, 0.6, 3.8, MOUTH - 280, MOUTH);
      const actors: SceneActor[] = [];
      const inside = (x: number) => 1 - seg(x, MOUTH - 14, MOUTH + 2);
      // His brothers, then his father and mother on donkeys, led in
      for (let i = 0; i < 3; i++) {
        const b = walk(t, 4.8 + i * 0.3, 9.0 + i * 0.3, MOUTH - 300 - i * 20, MOUTH);
        actors.push({ x: b.x, spec: { kind: 'brother', pose: b.moving ? 'run' : 'stand', phase: b.phase * 0.7, alpha: inside(b.x) } });
      }
      const f = walk(t, 5.4, 10.4, MOUTH - 380, MOUTH);
      const m = walk(t, 5.2, 10.0, MOUTH - 350, MOUTH);
      actors.push(rider('jesse', f.x, f.phase * 0.6, f.moving, 1, inside(f.x)), rider('mother', m.x, m.phase * 0.6, m.moving, 1, inside(m.x)));
      actors.push({ x: d.x, spec: { kind: 'david', pose: d.moving ? 'run' : 'stand', phase: d.phase, alpha: inside(d.x) } });
      return {
        camX: MOUTH - 70 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'shephelah-dusk' },
        props: [{ type: 'cliff', x0: MOUTH - 140, x1: MOUTH + 200, mouth: MOUTH }],
        actors,
        letterbox: 1,
        fade: 1 - seg(t, 0, 1.2),
        title: t > 0.4 && t < 3.0 ? 'The cave of Adullam' : undefined,
      };
    },
    cues: [
      { at: 1.0, run: say('l3_adullam', true) },
      { at: 5.8, run: say('l3_family') },
    ],
  };

  // 2. Inside, by lamplight: the men come in until he is their captain.
  const inside: Part = {
    duration: 17.0,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [
        { x: -86, spec: { kind: 'jesse', pose: 'sit', facing: 1 } },
        { x: -68, spec: { kind: 'mother', pose: 'sit', facing: 1 } },
        { x: -118, spec: { kind: 'brother', pose: 'stand', facing: 1, alpha: 0.9 } },
        { x: -104, spec: { kind: 'brother', pose: 'stand', facing: 1, alpha: 0.9 } },
        { x: -40, spec: { kind: 'brother', pose: 'stand', facing: 1 } },
      ];
      const captain = t >= 9.2;
      for (let i = 0; i < MEN; i++) {
        const target = 34 + (i % 6) * 22 + (i >= 6 ? 11 : 0);
        const w = walk(t, 0.6 + i * 0.62, 2.4 + i * 0.62, 260 + i * 6, target);
        const cheer = captain && t > 10 + (i % 4) * 0.15;
        actors.push({
          x: w.x,
          spec: {
            kind: 'follower',
            pose: w.moving ? 'run' : cheer ? 'wave' : i >= 6 ? 'sit' : 'stand',
            phase: w.phase * 0.7,
            t: t + i,
            facing: -1,
            alpha: i >= 6 ? 0.8 : 0.95,
          },
        });
      }
      actors.push({ x: 0, spec: { kind: 'david', pose: captain ? 'bless' : 'stand', t, facing: 1 } });
      return {
        camX: 20 - view.span * 0.5,
        backdrop: { kind: 'cave' },
        props: [
          { type: 'lamp', x: -78, h: 12 },
          { type: 'lamp', x: 96, h: 18 },
        ],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, 15.8, 17.0)),
        title: t > 10.6 && t < 14.4 ? 'About four hundred men' : undefined,
        note: t > 10.6 && t < 14.4 ? '1 Samuel 22:2' : undefined,
      };
    },
    cues: [
      { at: 0.8, run: say('l3_gathered', true) },
      { at: 8.8, run: say('l3_captain') },
    ],
  };

  // 3. Dawn: out of the cave; scouts on the road. David and his men loose fire arrows at them and
  //    the scouts are thrown down; the men scatter into the hills, and David sets off east while
  //    the scouts pick themselves up and come after him.
  const VOLLEY = [4.5, 4.9, 5.3];
  const DOWN = 5.5;
  const RUN = 8.4;
  const END = 12.4;
  const SCOUT_STOP = -970;
  const SHOOTERS = 6;
  const dawn: Part = {
    duration: END,
    frame(t, view) {
      const runU = seg(t, RUN, END);
      const secs = END - RUN;
      // David: out of the cave, turns to face the scouts, shoots with his men, then runs.
      const out = walk(t, 0.8, 2.0, MOUTH, MOUTH + 40);
      const dStand = MOUTH + 40;
      const davidX = t < RUN ? out.x : dStand + launch(runU, -LEAD_X - dStand, secs, L3.speed);
      const drawing = t >= 3.9 && t < 5.6;
      const david: FigureSpec =
        t >= RUN
          ? { kind: 'david', pose: 'run', phase: davidX * 0.075, held: 'bow' }
          : drawing
            ? { kind: 'david', pose: 'shoot', amount: t < VOLLEY[0] ? seg(t, 3.9, 4.45) : 0, facing: -1, held: 'bow' }
            : { kind: 'david', pose: out.moving ? 'run' : t > 3.2 && t < RUN ? 'look' : 'stand', phase: out.phase, facing: t > 3.2 && t < 7.4 ? -1 : 1, held: 'bow' };
      // The donkeys come out first and wait, then set off ahead of him.
      const dk = L3.donkeys.map((gap, i) => {
        const o = walk(t, 0.4 + i * 0.3, 1.8 + i * 0.3, MOUTH, MOUTH + 40 + gap);
        const start = MOUTH + 40 + gap;
        return t < RUN ? { x: o.x, moving: o.moving } : { x: start + launch(runU, -LEAD_X + gap - start, secs, L3.speed), moving: true };
      });
      const actors: SceneActor[] = [];
      // The men: out after him; the first of them shoot with him; then they scatter into the hills.
      const menX: number[] = [];
      for (let i = 0; i < MEN; i++) {
        const o = walk(t, 1.0 + i * 0.12, 2.4 + i * 0.12, MOUTH, MOUTH + 70 + (i % 6) * 16 - (i >= 6 ? 60 : 0));
        const dir = i % 2 ? 1 : -1;
        const sc = seg(t, 6.4 + (i % 5) * 0.12, 8.2 + (i % 5) * 0.12);
        const x = o.x + dir * sc * (90 + (i % 3) * 30);
        menX.push(o.x);
        const shooter = i < SHOOTERS;
        const vol = VOLLEY[i % VOLLEY.length];
        const aiming = shooter && t >= 3.6 && t < 6.0 && sc === 0;
        actors.push({
          x,
          spec: aiming
            ? { kind: 'follower', pose: 'shoot', amount: t < vol ? seg(t, vol - 0.7, vol - 0.05) : 0, facing: -1, held: 'bow', alpha: 0.95 }
            : { kind: 'follower', pose: o.moving || (sc > 0 && sc < 1) ? 'run' : 'stand', phase: x * 0.075 + i, facing: sc > 0 ? (dir as 1 | -1) : -1, held: shooter ? 'bow' : null, alpha: (1 - sc) * 0.95 },
        });
      }
      // Saul's scouts on the road from the west, struck down by the volley; they lie where they fell.
      const sArr = walk(t, 3.2, 5.0, SCOUT_STOP - 200, SCOUT_STOP);
      if (t >= 3.2) {
        for (let i = 2; i >= 0; i--) {
          const x = sArr.x - i * 20;
          const down = t >= DOWN + i * 0.12;
          const pose: FigureSpec['pose'] = down ? 'fallen' : t < 5.0 ? 'run' : i === 0 ? 'point' : 'look';
          actors.push({ x, spec: { kind: 'soldier', pose, phase: x * 0.075 * 1.02 + i * 1.7, held: down ? null : 'javelin', facing: down ? -1 : 1, alpha: i ? 0.88 : 1 } });
        }
      }
      // A fresh party of scouts comes up the road from the left, past the fallen, and takes up the chase.
      const FRESH = 6.6;
      const freshFrom = SCOUT_STOP - 330;
      const sx = freshFrom + launch(seg(t, FRESH, END), -LEAD_X - L3.startLead - freshFrom, END - FRESH, L3.speed);
      if (t >= FRESH) {
        for (let i = 2; i >= 0; i--) {
          const x = sx - i * 20;
          actors.push({ x, spec: { kind: 'soldier', pose: 'run', phase: x * 0.075 * 1.02 + i * 1.7, held: 'javelin', alpha: i ? 0.88 : 1 } });
        }
      }
      actors.push(rider('mother', dk[0].x, dk[0].x * 0.07, dk[0].moving), rider('jesse', dk[1].x, dk[1].x * 0.07 + 1.2, dk[1].moving));
      actors.push({ x: davidX, spec: david });
      const props: Prop[] = [{ type: 'cliff', x0: MOUTH - 140, x1: MOUTH + 200, mouth: MOUTH }];
      // The fire arrows: from David and each bowman, arcing into the scouts
      const bows = [dStand, ...menX.slice(0, SHOOTERS)];
      bows.forEach((bx, i) => {
        const vol = i === 0 ? VOLLEY[0] : VOLLEY[(i - 1) % VOLLEY.length] + 0.05 * i;
        const target = SCOUT_STOP + 6 - (i % 3) * 20;
        if (t >= vol && t < vol + 0.55) {
          const u = seg(t, vol, vol + 0.5);
          const a = arc(u, bx - 6, 34, target, 18, 16);
          props.push({ type: 'arrow', x: a.x, h: a.h, rot: a.rot, fire: true });
        }
        if (t >= vol + 0.5 && t < vol + 1.1) props.push({ type: 'impact', x: target, h: 16, t: t - vol - 0.5, size: 0.7 });
      });
      // Spent arrows burning in the road where the scouts fell
      if (t >= DOWN && t < RUN + 1.5) for (let i = 0; i < 3; i++) props.push({ type: 'arrow', x: SCOUT_STOP + 10 - i * 20, h: 5, rot: Math.PI + 0.5, fire: true });
      // Frame the cave mouth and the scouts together, on a phone too; then onto the chase's framing
      // (the view is already the chase's, zoomed out for the donkeys; never closer than that)
      const f0 = fit(view, SCOUT_STOP - 60, MOUTH + 180, 1);
      const camPlay = chaseCamX(view, davidX, sx, DONKEY_BACK);
      const k = smooth(runU);
      const zoom = f0.zoom + (1 - f0.zoom) * k;
      return {
        zoom,
        // Ease the centre of the shot from the fitted framing to the chase's, at the zoom of the moment
        camX: lerp(f0.camX + view.span / f0.zoom / 2, camPlay + view.span / 2, k) - view.span / zoom / 2,
        backdrop: { kind: 'sky', phase: 0.3, land: SEGMENTS3[0].tuning.theme, road: SEGMENTS3[0] },
        props,
        actors,
        letterbox: 1,
        fade: 1 - smooth(seg(t, 0, 1.2)),
      };
    },
    cues: [
      { at: 3.2, run: (a) => a.sfx('soldiers') },
      { at: 6.8, run: (a) => a.sfx('soldiers') },
      { at: VOLLEY[0], run: (a) => a.sfx('arrows') },
      { at: VOLLEY[1], run: (a) => a.sfx('arrows') },
      { at: VOLLEY[2], run: (a) => a.sfx('arrows') },
      { at: DOWN, run: (a) => (a.sfx('fall'), a.shake(4)) },
      { at: 5.6, run: say('l3_scatter', true) },
    ],
  };
  return { ...sequence('l3-intro', [arrive, inside, dawn], ['l3_adullam', 'l3_family', 'l3_gathered', 'l3_captain', 'l3_scatter']), runsIn: true };
}

// ─────────────────────────────────────────────── the Lisan ford

export function fordScene(from: Handover, men: number): Cutscene {
  const L = L3.length;
  const v = L3.speed;
  // The near bank: level ground to EDGE, then down to the bed of the ford at TOE.
  const EDGE = L + 118;
  const TOE = L + 162;
  const DEPTH = 14;
  const WADE = 56;
  const stopD = L + 100;
  /** One volley, which brings every scout on the shore down at once. */
  const SHOTS = [3.4];
  /** Then straight down into the water, as a fresh party of scouts comes up from the left. */
  const WADE_T = 4.4;
  const FORD = 10.6;
  /** Height of the ground at x: down the bank into the water. */
  const bed = (x: number) => -DEPTH * smooth(seg(x, EDGE, TOE));
  const ford: Part = {
    duration: FORD,
    frame(t, view) {
      const actors: SceneActor[] = [];
      // David pulls up at the water's edge and holds the shore with his bow.
      const g = glide(t, L, stopD, v);
      let davidX = g.x;
      let david: FigureSpec = { kind: 'david', pose: g.moving ? 'run' : 'stand', phase: from.runPhase + (g.x - L) * 0.075, held: 'bow' };
      const shot = SHOTS.find((s) => t >= s - 0.6 && t < s + 0.3);
      if (!g.moving && t < WADE_T) david = { kind: 'david', pose: shot !== undefined ? 'shoot' : 'look', amount: shot !== undefined ? (t < shot ? seg(t, shot - 0.6, shot - 0.1) : 0) : 0, facing: -1, held: 'bow' };
      if (t >= WADE_T) {
        davidX = stopD + WADE * (t - WADE_T);
        david = { kind: 'david', pose: 'run', phase: davidX * 0.05, held: 'bow' };
      }
      // Donkeys ahead, down the bank and into the water first
      L3.donkeys.forEach((gap, i) => {
        const dg = glide(t, L + gap, EDGE + gap * 0.3, v);
        const x = t < 2.2 ? dg.x : EDGE + gap * 0.3 + WADE * (t - 2.2);
        actors.push({ ...rider(i ? 'jesse' : 'mother', x, x * 0.04 + i, true), h: bed(x) });
      });
      // The men stop on the shore and shoot with David, each in his turn; then they wade after him.
      for (let i = 0; i < men; i++) {
        const start = L - FOLLOWER_START - i * FOLLOWER_GAP;
        const standAt = stopD - 10 - i * 9;
        const mg = glide(t, start, standAt, v);
        const goT = WADE_T + 0.3 + i * 0.12;
        const x = t < goT ? mg.x : standAt + WADE * (t - goT);
        const vol = SHOTS.find((s2) => t < s2 + 0.05 && t > s2 - 0.75) ?? -1;
        const aiming = !mg.moving && t < goT && t >= SHOTS[0] - 0.8;
        actors.push({
          x,
          h: bed(x),
          spec: aiming
            ? { kind: 'follower', pose: 'shoot', amount: vol > 0 && t < vol ? seg(t, vol - 0.7, vol - 0.1) : 0, facing: -1, held: 'bow', alpha: 0.95 }
            : { kind: 'follower', pose: mg.moving || t >= goT ? 'run' : 'look', phase: x * 0.06 + i, facing: mg.moving || t >= goT ? 1 : -1, held: 'bow', alpha: 0.95 },
        });
      }
      // Saul's scouts reach the shore behind them: one volley from David and every man with him
      // (alone, David looses three arrows together) brings all three down at once.
      const sStop = L - 60;
      const sg = glide(t, L - from.lead, sStop, v);
      for (let i = 2; i >= 0; i--) {
        const x = sg.x - i * 20;
        const fellAt = SHOTS[0] + 0.45 + i * 0.08;
        const down = t >= fellAt;
        actors.push({
          x,
          spec: { kind: 'soldier', pose: down ? 'fallen' : sg.moving ? 'run' : 'look', facing: down ? -1 : 1, phase: from.runPhase + (x - (L - from.lead)) * 0.075, held: down ? null : 'javelin', alpha: i ? 0.88 : 1 },
        });
      }
      // A fresh party of scouts comes up the road from the left, past the fallen, and on down
      // into the water after David's band
      const FRESH = WADE_T - 0.2;
      if (t >= FRESH) {
        const s0 = L - 470;
        const landT = (EDGE - s0) / v;
        const ft = t - FRESH;
        const lead = ft < landT ? s0 + v * ft : EDGE + WADE * (ft - landT);
        for (let i = 2; i >= 0; i--) {
          const x = lead - i * 20;
          actors.push({ x, h: bed(x), spec: { kind: 'soldier', pose: 'run', phase: x * (x > EDGE ? 0.05 : 0.075) * 1.02 + i * 1.7, held: 'javelin', alpha: i ? 0.88 : 1, glow: 0.2 } });
        }
      }
      actors.push({ x: davidX, h: bed(davidX), spec: david });
      const props: Prop[] = [
        { type: 'bank', edge: EDGE, toe: TOE, depth: DEPTH, far: L + 2400 },
        { type: 'water', x0: EDGE + (TOE - EDGE) * 0.33, x1: L + 2400, level: -3.5, bed: -DEPTH - 2, front: true, bank: { edge: EDGE, toe: TOE, depth: DEPTH } },
      ];
      // Fire arrows: every bow at every volley; the first into the scouts on the shore, the rest
      // at the fresh party coming up behind them
      const bows = [stopD, ...Array.from({ length: men }, (_, i) => stopD - 10 - i * 9)];
      SHOTS.forEach((s2, k) => {
        if (t < s2 || t >= s2 + 0.45) return;
        const u = seg(t, s2, s2 + 0.42);
        // Alone, David looses three arrows together; with men, every bow looses one
        const shooters = men > 0 ? bows : [stopD, stopD, stopD];
        shooters.forEach((bx, b) => {
          void k;
          const target = sStop + 8 - (b % 3) * 20;
          const a2 = arc(u, bx - 8, 34, target, 6, 12);
          props.push({ type: 'arrow', x: a2.x, h: a2.h, rot: a2.rot, fire: true });
        });
      });
      // The camera holds on the ford: they go down into the water and off to the right.
      const target = stopD - view.span * 0.55;
      return {
        camX: from.camX + (target - from.camX) * (1 - Math.exp(-t / 1.2)),
        // The chase's own land and road (En-gedi's houses), under the dawn over the Dead Sea
        backdrop: { kind: 'theme', theme: SEGMENTS3[0].tuning.theme, road: SEGMENTS3[0], sky: 'deadsea-dawn' },
        props,
        actors,
        letterbox: 1 - Math.exp(-t / 0.6),
        fade: smooth(seg(t, FORD - 1.2, FORD)),
        title: t > 5.2 && t < 9.2 ? 'The Lisan ford' : undefined,
        note: t > 5.2 && t < 9.2 ? 'A shallow strait across the Dead Sea, passable at low water in some periods: one possible way to Moab.' : undefined,
      };
    },
    cues: [
      ...SHOTS.map((s) => ({ at: s - 0.1, run: (a: CueApi) => a.sfx(men > 0 ? 'arrows' : 'bowstring') })),
      { at: 5.4, run: say('l3_mizpah', true) },
    ],
  };

  // The far side: up out of the water, the bank sloping up before them, and on toward Moab
  // (where the chase picks them up, at x = 0).
  const SIDE = 5.6;
  const UP_TOE = -864;
  const UP_EDGE = -820;
  const rise = (x: number) => -DEPTH * (1 - smooth(seg(x, UP_TOE, UP_EDGE)));
  const across: Part = {
    duration: SIDE,
    frame(t, view) {
      // Everyone walks out at the chase's pace so the chase takes them up without a jolt
      const travel = (x0: number) => x0 + v * 0.85 * t;
      const dx0 = -LEAD_X - v * 0.85 * SIDE;
      const davidX = travel(dx0);
      const actors: SceneActor[] = [];
      L3.donkeys.forEach((gap, i) => {
        const x = travel(dx0 + gap);
        actors.push({ ...rider(i ? 'jesse' : 'mother', x, x * 0.05 + i, true), h: rise(x) });
      });
      for (let i = 0; i < men; i++) {
        const x = travel(dx0 - FOLLOWER_START - i * FOLLOWER_GAP);
        actors.push({ x, h: rise(x), spec: { kind: 'follower', pose: 'run', phase: x * 0.06 + i, held: i % 3 === 0 ? 'staff' : null, alpha: 0.95 } });
      }
      // The scouts come up out of the water behind them, still chasing, at the chase's distance
      const sx = davidX - from.lead - 60 * (1 - smooth(seg(t, 0, SIDE)));
      for (let i = SEGMENTS3[1].tuning.escort ?? 0; i >= 0; i--) {
        const x = sx - i * 20;
        actors.push({ x, h: rise(x), spec: { kind: 'soldier', pose: 'run', phase: x * 0.075 * 1.02 + 1.3 + i * 1.7, held: 'javelin', alpha: i ? 0.85 : 1, glow: i ? 0.15 : 0.3 } });
      }
      actors.push({ x: davidX, h: rise(davidX), spec: { kind: 'david', pose: 'run', phase: davidX * 0.075, held: 'bow' } });
      return {
        camX: UP_EDGE - view.span * 0.4 + smooth(seg(t, 2.6, SIDE)) * (chaseCamX(view, davidX, davidX - L3.startLead, DONKEY_BACK) - (UP_EDGE - view.span * 0.4)),
        backdrop: { kind: 'theme', theme: SEGMENTS3[1].tuning.theme, road: SEGMENTS3[1] },
        props: [
          { type: 'bank', edge: UP_EDGE, toe: UP_TOE, depth: DEPTH, far: -2400 },
          { type: 'water', x0: -2400, x1: UP_EDGE + (UP_TOE - UP_EDGE) * 0.33, level: -3.5, bed: -DEPTH - 2, front: true, bank: { edge: UP_EDGE, toe: UP_TOE, depth: DEPTH } },
        ],
        actors,
        letterbox: 1,
        fade: 1 - smooth(seg(t, 0, 1.0)),
      };
    },
  };
  return { ...sequence('l3-ford', [ford, across], ['l3_mizpah']), runsIn: true };
}

// ─────────────────────────────────────────────── Moab

export function moabScene(from: Handover, men: number): Cutscene {
  const L = L3.length;
  const v = L3.speed;
  const KING = L + 300;
  const stopD = L + 196;
  const part: Part = {
    duration: 22.6,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const props: Prop[] = [
        { type: 'palace', x: L + 170, w: 260, style: 'moab' },
        {
          type: 'crowd',
          people: [
            { x: L + 40, i: 11 },
            { x: L + 90, i: 12, moving: true },
            { x: L + 140, i: 13 },
            { x: L + 380, i: 14 },
            { x: L + 440, i: 15, moving: true },
          ].map((c) => ({ ...c, x: c.x + (c.moving ? Math.sin(t * 0.4 + c.i) * 14 : 0), dir: (c.x < KING ? 1 : -1) as 1 | -1 })),
        },
      ];
      // David pulls up before the king, bows and asks; then embraces his parents and turns back.
      const g = glide(t, L, stopD, v);
      let davidX = g.x;
      let david: FigureSpec = { kind: 'david', pose: g.moving ? 'run' : 'stand', phase: from.runPhase + (g.x - L) * 0.075, held: 'bow' };
      if (!g.moving && t < 10.8) david = { kind: 'david', pose: t > 3.2 && t < 4.2 ? 'bow' : 'stand', amount: 0.8, held: 'bow' };
      else if (t >= 10.8 && t < 13.8) david = { kind: 'david', pose: 'embrace', facing: 1 };
      else if (t >= 13.8 && t < 18.6) david = { kind: 'david', pose: 'look', facing: 1 };
      else if (t >= 18.6) {
        const w = walk(t, 19.2, 22.6, stopD, stopD - 220);
        davidX = w.x;
        david = { kind: 'david', pose: w.moving ? 'run' : 'look', phase: w.phase * 0.7, facing: -1, held: 'bow' };
      }
      // The donkeys, then father and mother on foot, into the king's house
      const riders: [Kind, number][] = [
        ['mother', 36],
        ['jesse', 62],
      ];
      riders.forEach(([kind, gap], i) => {
        const dg = glide(t, L + gap, stopD + gap, v);
        if (t < 10.2) actors.push(rider(kind, dg.x, dg.x * 0.07 + i, dg.moving));
        else {
          const donkeyX = stopD + gap + walk(t, 15 + i * 0.4, 18.4 + i * 0.4, 0, KING - stopD - gap).x;
          props.push({ type: 'donkey', x: donkeyX, moving: t > 15 + i * 0.4 && t < 18.4 + i * 0.4, phase: donkeyX * 0.07 });
          // Down from the donkey, to David, then in at the door
          const toDavid = walk(t, 10.2, 10.9, stopD + gap - 6, stopD + 12 + i * 10);
          const inDoor = walk(t, 14.0 + i * 0.3, 17.6 + i * 0.3, stopD + 12 + i * 10, KING + 4);
          const x = t < 14.0 + i * 0.3 ? toDavid.x : inDoor.x;
          const pose: FigureSpec['pose'] = t < 10.9 ? 'run' : t < 13.8 ? (kind === 'mother' ? 'weep' : 'embrace') : inDoor.moving ? 'run' : 'stand';
          actors.push({ x, spec: { kind, pose, phase: x * 0.05, facing: t < 13.8 ? -1 : 1, alpha: 1 - seg(t, 17.0 + i * 0.3, 17.6 + i * 0.3) } });
        }
      });
      // The men halt behind, then follow David back the way they came
      for (let i = 0; i < men; i++) {
        const start = L - FOLLOWER_START - i * FOLLOWER_GAP;
        const mg = glide(t, start, stopD - 36 - i * 18, v);
        const back = walk(t, 19.6 + i * 0.15, 22.6, stopD - 36 - i * 18, stopD - 250 - i * 18);
        const x = t < 19.6 ? mg.x : back.x;
        actors.push({ x, spec: { kind: 'follower', pose: mg.moving || back.moving ? 'run' : 'stand', phase: x * 0.05 + i, facing: t >= 19.6 ? -1 : 1, alpha: 0.95 } });
      }
      // The king of Moab and his servants
      const king: FigureSpec = { kind: 'moabking', pose: t > 8.8 && t < 10.4 ? 'give' : 'stand', facing: -1 };
      actors.push({ x: KING + 22, spec: { kind: 'servant', pose: 'stand', facing: -1, alpha: 0.9 } });
      actors.push({ x: KING, spec: king, label: 'King of Moab' });
      actors.push({ x: davidX, spec: david });
      const target = (stopD + KING) / 2 - 20 - view.span * 0.5;
      const tau = Math.max(0.6, Math.abs(target - from.camX) / v);
      return {
        camX: from.camX + (target - from.camX) * (1 - Math.exp(-t / tau)),
        backdrop: { kind: 'theme', theme: SEGMENTS3[1].tuning.theme, road: SEGMENTS3[1], sky: 'moab-dusk' },
        props,
        actors,
        letterbox: 1 - Math.exp(-t / 0.6),
        fade: smooth(seg(t, 21.2, 22.6)),
      };
    },
    cues: [
      { at: 3.9, run: say('l3_request', true) },
      { at: 11.4, run: say('l3_dwelt') },
    ],
  };
  return sequence('l3-moab', [part], ['l3_request', 'l3_dwelt']);
}
