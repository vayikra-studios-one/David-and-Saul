/**
 * The prologue: who David and Saul are, and how the game is played. Shown
 * the first time the game is opened (and on "Watch the story").
 *
 *   The king   Israel asks for a king; Saul, taller than any (1 Samuel 10:23).
 *   Rejected   Saul does not keep the LORD's command; Samuel: "The LORD has
 *              sought for Himself a man after His own heart" (13:13–14).
 *   Bethlehem  Samuel anoints David among Jesse's sons (16:13).
 *   Elah       David and Goliath: a sling and a stone (17:49).
 *   The song   "Saul has slain his thousands…"; Saul eyes David (18:7–9).
 *   The road   Seven levels, Gibeah to Ziklag: the landscapes of the game.
 *   How        A demonstration on the road: a waystone, a question (a right
 *              answer and David leaps the spear), another (a wrong one and it
 *              strikes him, and Saul closes in).
 *
 * The narrator's lines are in the voice file (pro_*); Scripture in the NKJV.
 */
import { SLING_SPIN, slingPouch, type FigureSpec } from './characters';
import { clamp, lerp, say, seg, sequence, smooth, walk, type Part } from './level2';
import type { Cutscene, Prop, SceneActor, SceneFrame } from './scene';

const fig = (x: number, spec: Partial<FigureSpec> & Pick<FigureSpec, 'kind'>, h = 0, label?: string): SceneActor => ({
  x,
  h,
  spec: { pose: 'stand', facing: 1, ...spec } as FigureSpec,
  label,
});

/**
 * Frame the world from x0 to x1: the zoom that fits it (never closer than `max`) and the camera
 * that centres it. Everyone in that stretch is on screen, on a phone or a wide screen.
 */
export const fit = (view: { span: number }, x0: number, x1: number, max = 1.45) => {
  const zoom = Math.min(max, view.span / (x1 - x0));
  return { zoom, camX: (x0 + x1) / 2 - view.span / zoom / 2 };
};

/** A fixed shot, letterboxed, fading in and out at its ends. */
const shot = (t: number, dur: number, fadeIn = 0.8, fadeOut = 0.8) => ({
  letterbox: 1,
  fade: Math.max(1 - seg(t, 0, fadeIn), seg(t, dur - fadeOut, dur)),
});

/** A smooth arc from a to b, peaking `peak` above the straight line, with the angle along it (for a spear's tilt). */
export const arc = (u: number, x0: number, h0: number, x1: number, h1: number, peak: number) => {
  const x = lerp(x0, x1, u);
  const h = lerp(h0, h1, u) + Math.sin(u * Math.PI) * peak;
  const dh = h1 - h0 + Math.cos(u * Math.PI) * Math.PI * peak;
  return { x, h, rot: -Math.atan2(dh, x1 - x0) };
};

// ─────────────────────────────── Gibeah: a king for Israel

const KING = 13;
const STAGE = { x: -132, w: 56, h: 13 };
const SAUL_AT = 56;
/** Saul's servant, who went with him to look for the donkeys (9:3), beside him in the crowd. */
const SERVANT_AT = SAUL_AT + 10;
/** The crowd before Samuel, people of ordinary height, with room for Saul and his servant among them. */
const CROWD_KINDS = ['guest', 'follower', 'woman', 'brother', 'guest', 'woman', 'follower'] as const;
const CROWD = Array.from({ length: 20 }, (_, i) => -86 + i * 10.5)
  .filter((x) => Math.abs(x - SAUL_AT) > 8 && Math.abs(x - SERVANT_AT) > 6)
  .map((x, i) => ({ x: x + ((i * 37) % 5) - 2, kind: CROWD_KINDS[i % CROWD_KINDS.length], i }));

const king: Part = {
  duration: KING,
  frame(t, view) {
    const f = fit(view, -162, 100, 1.3);
    // Samuel speaks to them, now lifting his hand, now pointing.
    const gesture = Math.sin(t * 1.3) > 0.2 ? 'point' : 'bless';
    return {
      ...f,
      backdrop: { kind: 'theme', theme: 'gibeah-day', town: true },
      props: [{ type: 'stage', ...STAGE }],
      actors: [
        fig(STAGE.x, { kind: 'samuel', pose: t > 1 ? gesture : 'stand', facing: 1, t }, STAGE.h, 'Samuel'),
        // The people, facing Samuel; now and then one lifts a hand
        ...CROWD.map((c) => fig(c.x, { kind: c.kind, variant: c.i, pose: t > 4 && (c.i + Math.floor(t * 1.2)) % 6 === 0 ? 'wave' : 'stand', facing: -1, t: t + c.i * 0.37 })),
        fig(SERVANT_AT, { kind: 'servant', pose: 'stand', facing: -1, t: t + 0.6 }),
        // Taller than any of the people from his shoulders upward (10:23)
        fig(SAUL_AT, { kind: 'saul', pose: 'stand', facing: -1, glow: 0.25 + 0.5 * smooth(seg(t, 3, 6)), t }, 0, t > 2 ? 'Saul' : undefined),
      ],
      ...shot(t, KING, 0.9, 0.6),
      title: t > 0.4 && t < 2.8 ? 'Gibeah' : undefined,
      note: t > 0.4 && t < 2.8 ? 'A king for Israel' : undefined,
    };
  },
  cues: [{ at: 1.0, run: say('pro_king', true) }],
};

// ─────────────────────────────── Rejected

const REJECT = 13.6;
const reject: Part = {
  duration: REJECT,
  xfade: 0.6,
  frame(t, view) {
    const speaks = t > 7.6;
    return {
      ...fit(view, -100, 100, 1.5),
      backdrop: { kind: 'sky', phase: 0.74 },
      props: [],
      actors: [
        fig(-36, { kind: 'samuel', pose: speaks ? 'point' : 'stand', facing: 1, t }, 0, 'Samuel'),
        fig(34, { kind: 'saul', pose: t > 11 ? 'look' : 'stand', facing: t > 11 ? 1 : -1, glow: 0.3, t }, 0, 'Saul'),
      ],
      ...shot(t, REJECT, 0.1, 0.6),
    };
  },
  cues: [
    { at: 0.5, run: say('pro_reject', true) },
    { at: 7.6, run: say('pro_samuel', true) },
  ],
};

// ─────────────────────────────── Bethlehem: the anointing

const ANOINT = 14;
/** David's brothers, in a row by their father. */
const BROTHERS = [-124, -102, -80];
/** As the oil is poured they look at one another, puzzled; then turn to their father; then back. */
const A = { puzzled: 7.0, toFather: 9.4, back: 11.8 };
function brother(t: number, i: number): FigureSpec {
  const tt = t + i * 0.45;
  if (t < A.puzzled) return { kind: 'brother', pose: i === 2 ? 'look' : 'stand', facing: 1, t: tt };
  if (t < A.toFather) {
    // Each to the next: the first and second face each other, the third leans in to them
    const c = t - A.puzzled + i * 0.3;
    const facing: 1 | -1 = i === 0 ? 1 : -1;
    const pose: FigureSpec['pose'] = c < 0.9 ? 'look' : i === 1 ? (c < 1.8 ? 'shrug' : 'scratch') : c < 1.7 ? 'scratch' : 'shrug';
    return { kind: 'brother', pose, facing, t: tt };
  }
  if (t < A.back) return { kind: 'brother', pose: t - A.toFather < 0.8 + i * 0.2 ? 'look' : 'stand', facing: -1, t: tt };
  return { kind: 'brother', pose: 'look', facing: 1, t: tt };
}
const anoint: Part = {
  duration: ANOINT,
  xfade: 0.6,
  frame(t, view) {
    const david = walk(t, 1.2, 4, 170, 30);
    const kneel = t > 4.6;
    const pour = seg(t, 5.2, 7);
    // His father, asked by his sons what this means, can only shrug
    const jesse: FigureSpec['pose'] = t > A.toFather + 0.5 && t < A.back ? 'shrug' : 'stand';
    return {
      ...fit(view, -168, 160, 1.3),
      backdrop: { kind: 'sky', phase: 0.33 },
      props: [{ type: 'beam', x: 30, amount: smooth(seg(t, 7, 9)) * (1 - seg(t, 12.6, ANOINT) * 0.6) }],
      actors: [
        fig(-150, { kind: 'jesse', pose: jesse, facing: 1, t }, 0, 'Jesse'),
        ...BROTHERS.map((b, i) => fig(b, brother(t, i), 0)),
        fig(-6, { kind: 'samuel', pose: pour > 0 ? 'bless' : 'stand', facing: 1, amount: pour, t }, 0, t < 4 ? 'Samuel' : undefined),
        fig(david.x, { kind: 'david', pose: david.moving ? 'walk' : kneel ? 'kneel' : 'stand', phase: david.phase, facing: -1, held: kneel ? null : 'staff', glow: smooth(seg(t, 7, 9)) * 0.8, t }, 0, t > 4 ? 'David' : undefined),
      ],
      ...shot(t, ANOINT, 0.1, 0.6),
      title: t < 2.6 ? 'Bethlehem' : undefined,
      note: t < 2.6 ? 'The house of Jesse' : undefined,
    };
  },
  cues: [{ at: 0.6, run: say('pro_anoint', true) }],
};

// ─────────────────────────────── The Valley of Elah

const ELAH = 15;
/**
 * David runs at Goliath whirling the sling over his head (17:48) and, still running, lets the
 * stone go at the top of a turn, with his arm and the sling up; it flies on an arc to the
 * forehead (17:49). His arm follows through, and he slows to a stand as Goliath falls.
 */
const RUN_IN = [1.4, 7.4] as const;
/** The moment of letting go: the first time after 6 s the pouch comes round to the front. */
const LET_FLY = (Math.ceil((6.0 * SLING_SPIN) / (Math.PI * 2)) * Math.PI * 2) / SLING_SPIN;
const STONE_FLIGHT = 0.62;
const HIT = LET_FLY + STONE_FLIGHT;
const FALL = HIT + 0.95;
const G_X = 92;
/** Goliath's forehead (his head is 42 units up, times his size, 1.8). */
const BROW = { x: G_X - 3, h: 79 };
const D_X = -50;

const elah: Part = {
  duration: ELAH,
  xfade: 0.6,
  frame(t, view) {
    const run = walk(t, RUN_IN[0], RUN_IN[1], -250, D_X);
    const props: Prop[] = [];
    const released = t >= LET_FLY;
    if (released && t < HIT) {
      // From the pouch, where it was at the moment of letting go
      const r = walk(LET_FLY, RUN_IN[0], RUN_IN[1], -250, D_X);
      const at = slingPouch({ kind: 'david', pose: 'whirl', phase: r.phase, facing: 1, t: LET_FLY });
      const u = (t - LET_FLY) / STONE_FLIGHT;
      const a = arc(u, r.x + at[0], -at[1], BROW.x, BROW.h, 12);
      props.push({ type: 'pebble', x: a.x, h: a.h });
    }
    if (t >= HIT && t < HIT + 0.7) props.push({ type: 'impact', x: BROW.x, h: BROW.h, t: t - HIT, size: 2.4 });
    const down = t > FALL;
    if (t > HIT) {
      // Struck, he lets the spear go: it drops from his hand and lies on the ground
      const u = seg(t, HIT, HIT + 0.55);
      props.push({ type: 'javelin', x: G_X + 6, h: lerp(34, 3, u * u), stuck: false, rot: lerp(-0.3, 0.02, u) });
    }
    if (down && t < FALL + 0.6) props.push({ type: 'impact', x: G_X - 40, h: 2, t: t - FALL, size: 2.2 });
    const goliath: FigureSpec = down
      ? // He fell on his face to the earth, toward David (17:49).
        { kind: 'goliath', pose: 'prone', facing: -1, t }
      : t > HIT
        ? { kind: 'goliath', pose: 'stumble', facing: -1, t }
        : { kind: 'goliath', pose: 'stand', facing: -1, held: 'javelin', glow: 0.2, t };
    // Whirling as he runs; after letting go the arm follows through, then he runs on and stops
    const follow = smooth(seg(t, LET_FLY, LET_FLY + 0.35));
    const david: FigureSpec =
      !released || t < LET_FLY + 0.9
        ? { kind: 'david', pose: 'whirl', amount: released ? Math.max(0.02, follow) : 0, phase: run.moving ? run.phase : undefined, facing: 1, held: 'sling', t }
        : { kind: 'david', pose: run.moving ? 'run' : 'stand', phase: run.phase, facing: 1, held: 'sling', t };
    return {
      ...fit(view, -150, 160, 1.3),
      backdrop: { kind: 'theme', theme: 'shephelah-dusk' },
      props,
      actors: [fig(G_X, goliath, 0, t < HIT ? 'Goliath' : undefined), fig(run.x, david, 0, t > 2.6 && t < HIT ? 'David' : undefined)],
      ...shot(t, ELAH, 0.1, 0.6),
      title: t < 2.4 ? 'The Valley of Elah' : undefined,
    };
  },
  cues: [
    { at: 0.6, run: say('pro_goliath', true) },
    { at: LET_FLY, run: (a) => a.sfx('throw') },
    { at: HIT, run: (a) => (a.sfx('thud'), a.shake(5)) },
    { at: FALL, run: (a) => (a.sfx('fall'), a.shake(9)) },
  ],
};

// ─────────────────────────────── The song, and Saul's anger

const SONG = 13;
const song: Part = {
  duration: SONG,
  xfade: 0.6,
  frame(t, view) {
    const women = [-40, -14, 12, 38];
    const zoomIn = smooth(seg(t, 5, 8));
    // From the whole street to Saul, watching
    const wide = fit(view, -160, 120, 1.3);
    const close = fit(view, -190, -50, 2.2);
    return {
      zoom: lerp(wide.zoom, close.zoom, zoomIn),
      camX: lerp(wide.camX, close.camX, zoomIn),
      backdrop: { kind: 'theme', theme: 'gibeah-day', town: true },
      props: [],
      actors: [
        fig(-130, { kind: 'saul', pose: 'stand', facing: 1, glow: 0.3 + zoomIn * 0.9, t }, 0, 'Saul'),
        ...women.map((x, i) =>
          fig(x, { kind: 'woman', variant: i, pose: t < 6 ? 'sway' : 'stand', t: t + i * 0.7, facing: i % 2 ? 1 : -1, held: i % 2 ? 'tambourine' : null }),
        ),
        fig(90, { kind: 'david', pose: 'stand', facing: -1, held: 'harp', t }, 0, 'David'),
      ],
      ...shot(t, SONG, 0.1, 0.6),
    };
  },
  cues: [
    { at: 0.6, run: say('song', true) },
    { at: 5.3, run: say('pro_eyed', true) },
  ],
};

// ─────────────────────────────── The road: seven levels

const ROAD: { theme: string; title: string; note: string }[] = [
  { theme: 'gibeah-night', title: 'Gibeah to Naioth', note: '01' },
  { theme: 'lowland-day', title: 'Nob to Gath', note: '02' },
  { theme: 'deadsea-dawn', title: 'Adullam to Moab', note: '03' },
  { theme: 'keilah-harvest', title: 'Hereth to Keilah', note: '04' },
  { theme: 'ziph-ridges', title: 'Ziph to Maon', note: '05' },
  { theme: 'engedi-cliffs', title: 'En-gedi', note: '06' },
  { theme: 'philistia-dawn', title: 'Ziph to Ziklag', note: '07' },
];
const STEP = 1.75;
const roadPart = (i: number): Part => ({
  duration: STEP + (i === 0 ? 0.6 : 0.5),
  xfade: 0.5,
  frame(t, view) {
    const x = (i * STEP + t) * 150;
    return {
      camX: x - view.span * 0.55,
      backdrop: { kind: 'theme', theme: ROAD[i].theme },
      props: [],
      actors: [fig(x, { kind: 'david', pose: 'run', phase: x * 0.075 })],
      letterbox: 1,
      fade: i === 0 ? 1 - seg(t, 0, 0.5) : i === ROAD.length - 1 ? seg(t, STEP - 0.2, STEP + 0.5) : 0,
      title: ROAD[i].title,
      note: ROAD[i].note,
    };
  },
  cues: i === 0 ? [{ at: 0.4, run: say('pro_escape', true) }] : [],
});

// ─────────────────────────────── How it is played: a demonstration on the road

const SPEED = 150;
/** Where the questions open, when the narrator speaks, and when each is answered (part time). */
const D = {
  reachA: 4.2,
  pickA: 8.4,
  reachB: 14.4,
  pickB: 17.2,
  dur: 28.8,
};
/** Time runs slow while a question is open, as in play. */
function pace(t: number) {
  const slowA = seg(t, D.reachA - 0.4, D.reachA) * (1 - seg(t, D.pickA + 0.3, D.pickA + 0.8));
  const slowB = seg(t, D.reachB - 0.4, D.reachB) * (1 - seg(t, D.pickB + 0.3, D.pickB + 0.8));
  return 1 - 0.9 * Math.max(slowA, slowB);
}
/** Distance run by time t (the slow stretches integrated). */
const RUN: number[] = [0];
for (let i = 1; i <= D.dur * 60; i++) RUN.push(RUN[i - 1] + (SPEED * pace(i / 60)) / 60);
const ran = (t: number) => {
  const f = clamp(t, 0, D.dur) * 60;
  const i = Math.floor(f);
  return RUN[i] + (RUN[Math.min(RUN.length - 1, i + 1)] - RUN[i]) * (f - i);
};
const WAY_A = ran(D.reachA) + 34;
const WAY_B = ran(D.reachB) + 34;

const demo: Part = {
  duration: D.dur,
  xfade: 0.5,
  frame(t, view) {
    const x = ran(t);
    // Saul's distance behind: closer after the wrong answer.
    const lead = lerp(118, 78, smooth(seg(t, D.pickB + 1, D.pickB + 3)));
    const sx = x - lead;
    const props: Prop[] = [
      { type: 'waystone', x: WAY_A, index: 3, state: t < D.reachA - 0.4 ? 'waiting' : t < D.pickA ? 'active' : 'right' },
      { type: 'waystone', x: WAY_B, index: 7, state: t < D.reachB - 0.4 ? 'waiting' : t < D.pickB ? 'active' : 'wrong' },
    ];
    // The spears: thrown just after each answer.
    const throwA = D.pickA + 0.35;
    const throwB = D.pickB + 0.35;
    let davidH = 0;
    let davidPose: FigureSpec['pose'] = 'run';
    let saulPose: FigureSpec['pose'] = 'run';
    let saulHeld: FigureSpec['held'] = 'javelin';
    let amount = 0;
    const windA = seg(t, D.reachA - 0.2, D.reachA + 0.8) * (t < throwA ? 1 : 0);
    const windB = seg(t, D.reachB - 0.2, D.reachB + 0.8) * (t < throwB ? 1 : 0);
    if (windA > 0 || windB > 0) {
      saulPose = 'windup';
      amount = Math.max(windA, windB);
    }
    for (const [at, right] of [
      [throwA, true],
      [throwB, false],
    ] as const) {
      const u = (t - at) / 0.55;
      if (u < 0) continue;
      if (u < 0.35) {
        saulPose = 'throw';
        saulHeld = null;
        amount = u / 0.35;
      } else if (u < 2) saulHeld = null;
      // Where the throw starts and ends, fixed in the world (the runners move on beneath it).
      const leadAt = lerp(118, 78, smooth(seg(at, D.pickB + 1, D.pickB + 3)));
      const from = { x: ran(at) - leadAt + 14, h: 46 };
      if (right) {
        // Over the spear: up and down again as it passes under him; it comes down in the road ahead.
        if (u > 0.45 && u < 1.25) {
          const v = (u - 0.45) / 0.8;
          davidH = Math.sin(v * Math.PI) * 30;
          davidPose = 'jump';
        }
        const landX = ran(at + 1.4 * 0.55) + 64;
        if (u < 1.4) {
          const a = arc(u / 1.4, from.x, from.h, landX, 3, 12);
          props.push({ type: 'javelin', x: a.x, h: a.h, stuck: false, rot: a.rot });
        } else if (u < 8) {
          props.push({ type: 'javelin', x: landX, h: 3, stuck: true });
          if (u < 2.5) props.push({ type: 'impact', x: landX + 10, h: 1, t: (u - 1.4) * 0.55, size: 1.3 });
        }
      } else {
        // It strikes him: a flash where it hits, he staggers, and it falls from him into the road.
        const hitX = ran(at + 0.55) - 2;
        if (u < 1) {
          const a = arc(u, from.x, from.h, hitX, 34, 7);
          props.push({ type: 'javelin', x: a.x, h: a.h, stuck: false, rot: a.rot });
        } else if (u < 8) {
          const f = seg(u, 1, 1.7);
          props.push({ type: 'javelin', x: hitX - 8, h: lerp(30, 3, f * f), stuck: false, rot: lerp(0.1, 0.9, f) * (f < 1 ? 1 : 0.02 / 0.9) });
        }
        if (u >= 1 && u < 2.2) props.push({ type: 'impact', x: hitX + 4, h: 34, t: (u - 1) * 0.55, size: 1.4 });
        if (u >= 1 && u < 1.9) davidPose = 'stumble';
      }
    }
    const qA = t > D.reachA && t < D.pickA + 1.4;
    const qB = t > D.reachB && t < D.pickB + 1.4;
    const demoCard: SceneFrame['demo'] = qA
      ? { id: 'E1', picked: t >= D.pickA ? 1 : null, show: smooth(seg(t, D.reachA, D.reachA + 0.4)) * (1 - seg(t, D.pickA + 1, D.pickA + 1.4)), time: 1 - seg(t, D.reachA, D.pickA) * 0.62 }
      : qB
        ? { id: 'E2', picked: t >= D.pickB ? 0 : null, show: smooth(seg(t, D.reachB, D.reachB + 0.4)) * (1 - seg(t, D.pickB + 1, D.pickB + 1.4)), time: 1 - seg(t, D.reachB, D.pickB) * 0.4 }
        : undefined;
    return {
      camX: x - view.span * 0.62,
      backdrop: { kind: 'theme', theme: 'judah-day' },
      props,
      actors: [
        fig(sx, { kind: 'saul', pose: saulPose, amount, held: saulHeld, phase: sx * 0.075, glow: 0.4 + amount * 0.5 }),
        fig(x, { kind: 'david', pose: davidPose, phase: x * 0.075 }, davidH),
      ],
      letterbox: 0.5,
      fade: seg(t, D.dur - 1.6, D.dur),
      demo: demoCard,
      title: t < 2.2 ? 'How to Play' : undefined,
    };
  },
  cues: [
    { at: 0.6, run: say('pro_run', true) },
    { at: D.reachA + 0.6, run: say('pro_know', true) },
    { at: D.pickA + 0.35, run: (a) => a.sfx('throw') },
    { at: D.pickA + 0.6, run: say('pro_right', true) },
    { at: D.pickB + 0.35, run: (a) => a.sfx('throw') },
    { at: D.pickB + 0.9, run: (a) => (a.sfx('thud'), a.shake(5)) },
    { at: D.pickB + 1.0, run: say('pro_wrong', true) },
    { at: D.pickB + 5.2, run: say('pro_end', true) },
  ],
};

export const PROLOGUE_LINES = [
  'pro_king',
  'pro_reject',
  'pro_samuel',
  'pro_anoint',
  'pro_goliath',
  'song',
  'pro_eyed',
  'pro_escape',
  'pro_run',
  'pro_know',
  'pro_right',
  'pro_wrong',
  'pro_end',
];

/** The demonstration's two questions (from the Easy bank): one answered right, one wrong. */
export const DEMO_QUESTIONS = ['E1', 'E2'];

export const prologueScene = (): Cutscene =>
  sequence('prologue', [king, reject, anoint, elah, song, ...ROAD.map((_, i) => roadPart(i)), demo], PROLOGUE_LINES);
