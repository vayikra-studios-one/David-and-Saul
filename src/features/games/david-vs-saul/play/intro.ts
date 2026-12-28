/**
 * Opening cinematic: the women's song, Saul's anger, the spear, the flight.
 *
 * 1 Samuel 18:6–11 and 19:9–10: the women sing, Saul is angry, and while
 * David plays the lyre Saul throws his spear; David slips aside, the spear
 * strikes the wall, and David flees.
 *
 * A pure timeline: given a time, return where everyone is. The renderer
 * draws it with the same world, figures and camera as gameplay, and the last
 * frame lines up exactly with the first frame of play (David at x = 0,
 * Saul `startLead` behind, both at running speed).
 */
import type { FigureSpec } from './characters';
import { chaseCamX, type View } from './render';

export const INTRO_DURATION = 15.5;

/** Beats (seconds). */
export const INTRO = {
  angry: 6.0,
  /** Saul: "I will pin David to the wall!" (1 Samuel 18:11, NKJV). */
  saulSpeaks: 7.8,
  /** He draws back while he speaks… */
  windup: [7.8, 9.3] as const,
  /** …and lets the spear go on the last word. */
  release: 9.7,
  followThrough: 0.45,
  saulRun: 11.5,
  davidRun: 12.0,
};
/** Spear speed in the opening (world units per second). */
const SPEAR_SPEED = 430;
/** Height of the spear's flight: David's head as he stands playing. */
const SPEAR_H = 38;

export interface IntroFrame {
  camX: number;
  actors: { x: number; spec: FigureSpec }[];
  /** The lyre, falling from David's hands as he ducks. */
  harp?: { x: number; h: number; rot: number };
  /** The wall of Saul's house behind David. */
  wall: { x: number; w: number; top: number };
  /** Saul's house: the palace front behind everyone, hung with purple. */
  palace: { x: number; w: number };
  /** Saul's spear: in flight, then quivering in the wall. */
  spear?: { x: number; h: number; stuck: boolean; rot: number };
  letterbox: number;
  fade: number;
  /** Which caption to show: title card, the song (one or both lines), Saul's anger. */
  line: 'title' | 'song1' | 'song2' | 'angry' | null;
  hudIn: number;
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const smooth = (u: number) => u * u * (3 - 2 * u);

/** When the spear reaches the wall, for a given screen width (the play screen cues the thud). */
export function introSpearHit(view: View) {
  const { saulStart, wallX } = layout(view);
  return INTRO.release + (wallX - (saulStart + 14)) / SPEAR_SPEED;
}

function layout(view: View) {
  const W = view.span;
  const davidStart = -240;
  // Static composition: Saul left, the women centre, David right, the wall behind him.
  const cam0 = davidStart - W * 0.8;
  return {
    W,
    davidStart,
    cam0,
    saulStart: cam0 + W * 0.14,
    womenX: [0.43, 0.5, 0.57, 0.64].map((f) => cam0 + W * f),
    wallX: davidStart + 16,
  };
}

export function introFrame(t: number, view: View, startLead: number, runSpeed: number): IntroFrame {
  const { davidStart, cam0, saulStart, womenX, wallX } = layout(view);

  // Beats
  const angry = seg(t, INTRO.angry, INTRO.angry + 1);
  const windup = smooth(seg(t, INTRO.windup[0], INTRO.windup[1]));
  const thrown = t >= INTRO.release;
  const follow = smooth(seg(t, INTRO.release, INTRO.release + INTRO.followThrough));
  const hitAt = introSpearHit(view);
  const saulRun = seg(t, INTRO.saulRun, INTRO_DURATION);
  const davidRun = seg(t, INTRO.davidRun, INTRO_DURATION);
  // David ducks the moment the spear leaves Saul's hand, rises once it has
  // struck, looks back at Saul, then runs.
  const ducking = t >= INTRO.release + 0.06 && t < hitAt + 0.35;
  const looking = !ducking && t >= hitAt + 0.35 && t < INTRO.davidRun;

  // Both start from standing and reach exactly the running speed of play as
  // the scene hands over: a cubic x(u) = c3·u³ + c2·u² with x(1) = distance
  // and x'(1) = speed × duration.
  const launch = (u: number, dist: number, secs: number) => {
    const v = runSpeed * secs;
    const c3 = v - 2 * dist;
    const c2 = 3 * dist - v;
    return Math.max(0, c3 * u * u * u + c2 * u * u);
  };
  const saulX = saulStart + launch(saulRun, -startLead - saulStart, INTRO_DURATION - INTRO.saulRun);
  const davidX = davidStart + launch(davidRun, 0 - davidStart, INTRO_DURATION - INTRO.davidRun);

  // Camera holds, pushes gently toward Saul's anger, then eases onto the
  // gameplay framing, arriving with the same speed as the runners.
  const push = angry * (1 - davidRun) * 16;
  const camPlay = chaseCamX(view, davidX, saulX);
  const k = smooth(davidRun);
  const camX = cam0 - push + (camPlay - cam0 + push) * k;

  const actors: IntroFrame['actors'] = [];

  // The women: sway while singing, then scatter as Saul passes.
  womenX.forEach((x, i) => {
    const passed = saulX > x - 18;
    const scatter = passed ? clamp((saulX - (x - 18)) / 40) : 0;
    actors.push({
      x: x + (i % 2 ? 1 : -1) * scatter * 14,
      spec: {
        kind: 'woman',
        variant: i,
        pose: t > 1.2 && t < 6.8 ? 'sway' : 'stand',
        t: t + i * 0.7,
        facing: scatter > 0.3 ? (i % 2 ? 1 : -1) : -1,
        held: i === 1 || i === 3 ? 'tambourine' : null,
      },
    });
  });

  // Saul: stands, draws back slowly, lets fly, follows through, then gives chase.
  let saul: FigureSpec;
  if (saulRun > 0) {
    saul = {
      kind: 'saul',
      pose: 'run',
      // Legs keep step with the ground covered, matching play's first frame.
      phase: 1.3 + (saulX + startLead) * 0.075 * 1.02,
      held: 'javelin',
      glow: 0.9 - saulRun * 0.6,
    };
  } else if (thrown) {
    saul = { kind: 'saul', pose: 'throw', amount: follow, held: null, glow: 1.1 - follow * 0.2 };
  } else {
    saul = {
      kind: 'saul',
      pose: windup > 0 ? 'windup' : 'stand',
      amount: windup,
      held: 'javelin',
      glow: 0.2 + angry * 0.5 + windup * 0.5,
    };
  }
  actors.push({ x: saulX, spec: saul });

  actors.push({
    x: davidX,
    spec: {
      kind: 'david',
      pose: davidRun > 0 ? 'run' : ducking ? 'duck' : looking ? 'look' : 'stand',
      phase: davidX * 0.075,
      facing: looking ? -1 : 1,
      held: thrown ? null : 'harp',
    },
  });

  // The lyre drops from his hands as he ducks.
  const harpFall = seg(t, INTRO.release + 0.06, INTRO.release + 0.7);
  const harp = thrown
    ? { x: davidStart + 4 + harpFall * 7, h: 24 * (1 - harpFall * harpFall) + 1.5, rot: -0.25 + harpFall * 1.55 }
    : undefined;

  // The spear: from Saul's hand to the wall behind David, where it sticks and quivers.
  let spear: IntroFrame['spear'];
  if (thrown && saulRun <= 0.02) {
    const x0 = saulStart + 14;
    if (t < hitAt) {
      const u = (t - INTRO.release) / (hitAt - INTRO.release);
      // A low arc into the wall (a flat throw, but not a straight line), tilted along its path
      const dh = 6 * Math.PI * Math.cos(u * Math.PI) - 2;
      spear = { x: x0 + (wallX - x0) * u, h: SPEAR_H + 6 * Math.sin(u * Math.PI) - 2 * u, stuck: false, rot: -Math.atan2(dh, Math.abs(wallX - x0)) };
    } else {
      const q = t - hitAt;
      spear = { x: wallX + 6, h: SPEAR_H - 2, stuck: true, rot: Math.sin(q * 38) * 0.09 * Math.exp(-q * 3.5) };
    }
  } else if (thrown) {
    spear = { x: wallX + 6, h: SPEAR_H - 2, stuck: true, rot: 0 };
  }

  return {
    camX,
    actors,
    harp,
    wall: { x: wallX, w: 16, top: 62 },
    palace: { x: cam0 - 40, w: wallX + 16 - (cam0 - 40) },
    spear,
    letterbox: 1 - seg(t, INTRO_DURATION - 1.2, INTRO_DURATION),
    fade: 1 - seg(t, 0, 1.2),
    line: t < 1.6 ? 'title' : t < 3.6 ? 'song1' : t < 6.0 ? 'song2' : t < 7.6 ? 'angry' : null,
    hudIn: seg(t, INTRO_DURATION - 1, INTRO_DURATION),
  };
}
