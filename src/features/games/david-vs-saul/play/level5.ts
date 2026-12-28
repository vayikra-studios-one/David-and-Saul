/**
 * Level 5: the wilderness of Ziph to Maon (1 Samuel 23:14–28).
 *
 *   Opening   David in the strongholds of the wilderness of Ziph; Saul seeks
 *             him every day (23:14). At Horesh, in the woods, Jonathan finds
 *             him and strengthens his hand in God (23:16–17): courage, one
 *             life more for the chase. They make a covenant and part (23:18).
 *             Meanwhile the Ziphites go up to Saul at Gibeah and offer to
 *             deliver David into his hand (23:19–21).
 *   Search    Through the ridges of Ziph with Saul behind, and his search
 *             parties, led by Ziphite guides, coming up the road (23:14, 23).
 *             At each stronghold a right answer and David's band slips in
 *             and the searchers pass them by; a wrong one and they are seen.
 *   Maon      David goes down to the rock in the wilderness of Maon (23:24–25);
 *             Saul pursues, one side of the mountain, David the other (23:26).
 *   Hold out  Round the mountain: Saul throws from behind, and his men come
 *             round the mountain ahead. Hold out until word comes.
 *   Ending    A messenger reaches Saul: the Philistines have invaded the land
 *             (23:27). Saul turns back; the place is called the Rock of Escape
 *             (23:28).
 */
import type { ChaseTuning } from '../../../../content/schema';
import type { FigureSpec } from './characters';
import { FOLLOWER_GAP, FOLLOWER_START } from './chase';
import { say, seg, sequence, smooth, walk, type Handover, type Part, type Segment } from './level2';
import { cliffHeight, type CueApi, type Cutscene, type SceneActor } from './scene';

export const L5 = {
  speed: 150,
  startLead: 160,
  length: 6400,
  zoom: 0.8,
};

const tuning = (t: Partial<ChaseTuning> & Pick<ChaseTuning, 'theme' | 'seed'>): ChaseTuning => ({
  length: L5.length,
  baseSpeed: L5.speed,
  startLead: L5.startLead,
  strikes: 3,
  ...t,
});

/** Where the stretch through Ziph ends and the hold-out at Maon begins, as a share of the route. */
export const MAON_AT = 0.55;

export const SEGMENTS5: Segment[] = [
  {
    tuning: tuning({ theme: 'ziph-ridges', seed: 2501, pursuer: 'saul', escort: 3 }),
    count: 5,
    kinds: ['hide', 'spear', 'hide', 'spear', 'hide'],
    townEnd: -1e9,
    secondTown: [0, 0],
    routeFrom: 0,
    routeTo: MAON_AT,
    brief: 'brief_l5a',
    sky: { from: 'gibeah-day', to: 'maon-mountain' },
    options: { archer: true },
    zoom: L5.zoom,
  },
  {
    tuning: tuning({ theme: 'maon-mountain', seed: 2502, pursuer: 'saul', escort: 4 }),
    count: 5,
    kinds: ['ring', 'spear', 'ring', 'spear', 'ring'],
    townEnd: -1e9,
    secondTown: [0, 0],
    routeFrom: MAON_AT,
    routeTo: 1,
    brief: 'brief_l5b',
    sky: { from: 'maon-mountain', to: 'maon-mountain' },
    options: { archer: true },
    zoom: L5.zoom,
  },
];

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

export function intro5(): Cutscene {
  // 1. The strongholds of the wilderness of Ziph: Saul seeks him every day.
  const strongholds: Part = {
    duration: 12,
    frame(t, view) {
      const actors: SceneActor[] = [];
      [-90, -72, -54, 40, 58, 76].forEach((x, i) =>
        actors.push(man(x, i, { pose: i % 3 === 0 ? 'sit' : 'look', facing: x < 0 ? 1 : -1, t: t + i })),
      );
      actors.push({ x: -10, spec: { kind: 'david', pose: t > 2 && t < 9 ? 'look' : 'stand', facing: 1, held: 'bow', t } });
      return {
        camX: 0 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'ziph-ridges' },
        // The band's camp in the strongholds: a cave in the rock, tents, kit and weapons laid by
        props: [
          { type: 'cliff', x0: -280, x1: -130, mouth: -200 },
          { type: 'tent', x: 118, w: 52 },
          { type: 'tent', x: 176 },
          { type: 'spearStack', x: -116 },
          { type: 'shields', x: 96, n: 3 },
          { type: 'bedroll', x: -66 },
          { type: 'bedroll', x: 140 },
          { type: 'gear', x: -104, seed: 0 },
          { type: 'gear', x: -40, seed: 2 },
          { type: 'gear', x: 30, seed: 3 },
          { type: 'gear', x: 88, seed: 4 },
          { type: 'campfire', x: 14 },
          { type: 'pot', x: 16 },
        ],
        actors,
        letterbox: 1,
        fade: 1 - seg(t, 0, 1.2) + smooth(seg(t, 11.2, 12)),
        title: t > 0.4 && t < 3 ? 'The wilderness of Ziph' : undefined,
      };
    },
    cues: [{ at: 1.2, run: say('l5_strongholds', true) }],
  };

  // 2. Horesh, in the woods: Jonathan strengthens his hand in God. Courage: one life more.
  const horesh: Part = {
    duration: 28,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      [-104, -88, 58, 74].forEach((x, i) => actors.push(man(x, i, { facing: x < 0 ? 1 : -1, pose: 'stand', alpha: 0.85 })));
      // Jonathan comes through the trees, and goes home again at the end
      const inn = walk(t, 0.8, 4.2, 260, 26);
      const out = walk(t, 23.5, 27.5, 26, 280);
      const jx = t < 23.5 ? inn.x : out.x;
      const jMoving = inn.moving || out.moving;
      const embrace = t > 4.4 && t < 7.6;
      const covenant = t > 16.6 && t < 22;
      actors.push({
        x: jx,
        spec: {
          kind: 'jonathan',
          pose: jMoving ? 'run' : embrace ? 'embrace' : covenant ? 'give' : t > 8 && t < 16 ? 'point' : 'stand',
          phase: jx * 0.07,
          facing: t < 23.5 ? -1 : 1,
          held: jMoving ? null : null,
          glow: 0.4,
        },
        label: 'Jonathan',
      });
      actors.push({
        x: -6,
        spec: {
          kind: 'david',
          pose: embrace ? 'embrace' : covenant ? 'give' : t > 23.5 ? 'wave' : t < 4.4 ? 'look' : 'stand',
          facing: 1,
          t,
        },
      });
      return {
        camX: 10 - view.span * 0.5,
        backdrop: { kind: 'forest' },
        // Where David is camped in the woods of Horesh: a tent or two, a small fire, kit, fireflies
        props: [
          { type: 'tent', x: -170, w: 50 },
          { type: 'tent', x: 190 },
          { type: 'spearStack', x: -136 },
          { type: 'bedroll', x: -60 },
          { type: 'gear', x: -120, seed: 1 },
          { type: 'gear', x: 40, seed: 3 },
          { type: 'gear', x: 110, seed: 2 },
          { type: 'campfire', x: 100 },
          { type: 'fireflies', x0: -260, x1: 260, seed: 5 },
          { type: 'beam', x: 10, amount: smooth(seg(t, 16.6, 18)) * (1 - smooth(seg(t, 21.2, 22.4))) * 0.7 },
        ],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, 27, 28)),
        title: t > 0.3 && t < 2.8 ? 'Horesh, in the woods' : undefined,
      };
    },
    cues: [
      { at: 4.6, run: say('l5_strengthened', true) },
      { at: 10.2, run: say('l5_jonathan') },
      { at: 17.0, run: say('l5_covenant') },
      // Courage: Jonathan "strengthened his hand in God" (23:16): one life more for the chase.
      { at: 18.4, run: (a: CueApi) => a.grant('courage'), keep: true },
    ],
  };

  // 3. Meanwhile at Gibeah: the Ziphites come up to Saul.
  const gibeah: Part = {
    duration: 17,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      for (let i = 0; i < 3; i++) {
        const z = walk(t, 0.6 + i * 0.3, 3.4 + i * 0.3, 280 + i * 22, 70 + i * 22);
        actors.push({
          x: z.x,
          spec: { kind: 'ziphite', pose: z.moving ? 'run' : t > 3.6 && t < 5 ? 'bow' : i === 0 && t > 5 && t < 10 ? 'point' : 'stand', phase: z.phase, facing: -1, t: t + i },
          label: i === 0 ? 'The Ziphites' : undefined,
        });
      }
      for (let i = 0; i < 4; i++) actors.push({ x: -120 - i * 20, spec: { kind: 'soldier', pose: 'stand', held: 'javelin', facing: 1, alpha: 0.88 } });
      actors.push({
        x: 0,
        spec: { kind: 'saul', pose: t > 10.4 && t < 13.5 ? 'point' : t > 5 && t < 10.4 ? 'look' : 'stand', held: 'javelin', facing: 1, glow: 0.6 },
      });
      return {
        camX: 40 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'gibeah-day', town: true },
        props: [{ type: 'palace', x: -60, w: 240, style: 'saul' }],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, 16, 17)),
        title: t > 0.2 && t < 2.8 ? 'Meanwhile, at Gibeah' : undefined,
      };
    },
    cues: [
      { at: 4.0, run: say('l5_ziphites', true) },
      { at: 10.6, run: say('l5_saulblessed') },
    ],
  };
  return {
    ...sequence('l5-intro', [strongholds, horesh, gibeah], ['l5_strongholds', 'l5_strengthened', 'l5_jonathan', 'l5_covenant', 'l5_ziphites', 'l5_saulblessed']),
    endsDark: true,
  };
}

// ─────────────────────────────────────────────── Maon: down to the rock

export function maonScene(from: Handover, men: number): Cutscene {
  const L = L5.length;
  const v = L5.speed;
  const stop = L + 140;

  // 1. Out of Ziph into the wilderness of Maon, the plain south of Jeshimon.
  const plain: Part = {
    duration: 9,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const g = glide(t, L, stop, v);
      for (let i = 0; i < Math.max(4, men); i++) {
        const mg = glide(t, L - FOLLOWER_START - i * FOLLOWER_GAP, stop - 30 - i * 16, v);
        actors.push(man(mg.x, i, { pose: mg.moving ? 'run' : 'stand' }));
      }
      actors.push({ x: g.x, spec: { kind: 'david', pose: g.moving ? 'run' : 'look', phase: from.runPhase + (g.x - L) * 0.075, held: 'bow', t } });
      const target = stop - 40 - view.span * 0.5;
      return {
        camX: from.camX + (target - from.camX) * (1 - Math.exp(-t / 1.2)),
        // The chase's own land and sky, exactly as play left them (no jump at the handover); the
        // next shot dissolves into the wilderness of Maon
        backdrop: { kind: 'theme', theme: SEGMENTS5[0].tuning.theme, road: SEGMENTS5[0], sky: SEGMENTS5[0].sky?.to },
        props: [],
        actors,
        letterbox: 1 - Math.exp(-t / 0.6),
        fade: 0,
      };
    },
    cues: [{ at: 1.6, run: say('l5_maon', true) }],
  };

  // 2. They tell David Saul is coming: down to the rock.
  const rock: Part = {
    duration: 10,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const lookout = walk(t, 0.4, 2.6, -260, -40);
      actors.push(man(lookout.x, 9, { pose: lookout.moving ? 'run' : 'point', facing: lookout.moving ? 1 : -1, phase: lookout.phase }));
      const go = seg(t, 6.2, 10);
      for (let i = 0; i < 6; i++) {
        const x = 20 + i * 16 + go * (180 + i * 6);
        actors.push(man(x, i, { pose: go > 0 ? 'run' : 'look', facing: go > 0 ? 1 : -1, alpha: 0.9 }));
      }
      actors.push({ x: 0 + go * 190, spec: { kind: 'david', pose: go > 0 ? 'run' : t > 3 ? 'point' : 'look', facing: go > 0 || t > 3 ? 1 : -1, phase: go * 14, held: 'bow', t } });
      return {
        camX: 30 - view.span * 0.5 + smooth(go) * 120,
        backdrop: { kind: 'theme', theme: 'maon-mountain' },
        props: [{ type: 'cliff', x0: 300, x1: 520 }],
        actors,
        letterbox: 1,
        fade: 0,
        title: t > 0.6 && t < 3.6 ? 'The wilderness of Maon' : undefined,
      };
    },
    cues: [{ at: 1.2, run: say('l5_rock', true) }],
  };

  // 3. One side of the mountain, the other side: Saul's men begin to encircle.
  const mountain: Part = {
    duration: 15,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      // Saul and his army on the near side, heading round to the right
      const sweep = seg(t, 0.6, 14);
      for (let i = 0; i < 8; i++) {
        const x = -230 - i * 20 + sweep * 250;
        actors.push({ x, spec: { kind: 'soldier', pose: 'run', phase: x * 0.075 + i, held: 'javelin', alpha: 0.9 } });
      }
      const sx = -200 + sweep * 250;
      actors.push({ x: sx, spec: { kind: 'saul', pose: 'run', phase: sx * 0.075, held: 'javelin', glow: 0.6 } });
      // David's band up on the far shoulder of the mountain, hurrying away round it
      for (let i = 0; i < 6; i++) {
        const x = 150 - i * 14 + sweep * 170;
        actors.push({ x, h: cliffTop(x, 60, 520), spec: { kind: 'follower', pose: 'run', phase: x * 0.08 + i, alpha: 0.85 } });
      }
      const dx = 166 + sweep * 170;
      actors.push({ x: dx, h: cliffTop(dx, 60, 520), spec: { kind: 'david', pose: 'run', phase: dx * 0.08, held: 'bow' }, label: 'David' });
      return {
        camX: 40 - view.span * 0.5 + sweep * 60,
        backdrop: { kind: 'theme', theme: 'maon-mountain' },
        props: [{ type: 'cliff', x0: 60, x1: 520 }],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, 14, 15)),
        title: t > 0.4 && t < 3 ? 'The mountain' : undefined,
        note: t > 10 && t < 14 ? 'Hold out until word comes' : undefined,
      };
    },
    cues: [{ at: 1.0, run: say('l5_mountain', true) }],
  };
  return { ...sequence('l5-maon', [plain, rock, mountain], ['l5_maon', 'l5_rock', 'l5_mountain']), endsDark: true };
}

// ─────────────────────────────────────────────── ending: the messenger, the Rock of Escape

export function escapeScene(from: Handover, men: number): Cutscene {
  const L = L5.length;
  const v = L5.speed;

  // 1. One continuous shot from the chase: David's band runs on up onto the mountain; Saul and his
  //    men come up behind, and more of his men from the right, and they begin to climb both sides
  //    (23:26). David's men look at one another. A messenger runs in and calls up to Saul (23:27);
  //    Saul turns, and all his men, from both sides, come down and run off to the left.
  // A narrow mountain, so on a phone both of Saul's companies are in sight as they come for it
  const X0 = L + 150;
  const X1 = L + 400;
  const TOP = (X0 + X1) / 2;
  const onRock = (x: number) => (x > X0 && x < X1 ? cliffTop(x, X0, X1) : 0);
  const CLIMB = [6.2, 9.4];
  const CALL = 10.4;
  const TURN = 12.2;
  const ENC = 17.0;
  const encircled: Part = {
    duration: ENC,
    frame(t, view) {
      const actors: SceneActor[] = [];
      // Wide enough on a phone for both sides of the mountain and the men coming at them
      const zoom = 1 + ((view.portrait ? 0.6 : 0.74) - 1) * smooth(seg(t, 0.4, 3.4));
      // David and his men up onto the top of the mountain
      const g = glide(t, L, TOP + 10, v);
      const lookAround = t > 4.6 && t < CALL + 1;
      for (let i = 0; i < Math.max(4, men); i++) {
        const mg = glide(t, L - FOLLOWER_START - i * FOLLOWER_GAP, TOP - 4 - i * 11, v);
        const face = lookAround ? (Math.floor(t / 0.9 + i) % 2 ? 1 : -1) : 1;
        actors.push({ x: mg.x, h: onRock(mg.x), spec: { kind: 'follower', pose: mg.moving ? 'run' : lookAround ? 'look' : 'stand', facing: mg.moving ? 1 : face, phase: from.runPhase * 0.98 + i * 7 + 3 + (mg.x - (L - FOLLOWER_START - i * FOLLOWER_GAP)) * 0.075, alpha: 0.92, t: t + i } });
      }
      actors.push({
        x: g.x,
        h: onRock(g.x),
        spec: { kind: 'david', pose: g.moving ? 'run' : 'look', phase: from.runPhase + (g.x - L) * 0.075, held: 'bow', facing: g.moving ? 1 : lookAround ? (Math.floor(t / 1.3) % 2 ? -1 : 1) : 1, t },
      });

      // Saul and his men from the left: up to the foot of the mountain, a little way up, then off
      const leftFoot = X0 - 16;
      const climbL = walk(t, CLIMB[0], CLIMB[1], leftFoot, X0 + 34);
      const offL = (x: number) => x - Math.max(0, t - TURN) * 175;
      const leftX = (k: number) => {
        const lead = glide(t, L - from.lead - k * 20, leftFoot - k * 20, v);
        const x = t < CLIMB[0] ? lead.x : climbL.x - k * 20;
        return t < TURN ? x : offL(x);
      };
      const leftMoving = (k: number) => (t < CLIMB[0] ? glide(t, L - from.lead - k * 20, leftFoot - k * 20, v).moving : t < CLIMB[1] || t >= TURN);
      for (let k = 7; k >= 1; k--) {
        const x = leftX(k);
        // Running on in step from the chase (the same legs as play left them)
        const ph = from.runPhase * 1.02 + 1.3 + k * 1.7 + (x - (L - from.lead - k * 20)) * 0.075;
        actors.push({ x, h: onRock(x), spec: { kind: 'soldier', pose: leftMoving(k) ? 'run' : 'look', phase: ph, held: 'javelin', facing: t >= TURN ? -1 : 1, alpha: 0.85 } });
      }
      const sx = leftX(0);
      actors.push({
        x: sx,
        h: onRock(sx),
        spec: { kind: 'saul', pose: leftMoving(0) ? 'run' : t > CALL + 0.4 ? 'look' : 'point', phase: from.runPhase * 1.02 + 1.3 + (sx - (L - from.lead)) * 0.075, held: 'javelin', facing: t >= TURN || (t > CALL + 0.4 && t < TURN) ? -1 : 1, glow: 0.5 },
        label: t > CLIMB[0] && t < TURN ? 'Saul' : undefined,
      });

      // More of Saul's men from the right, round the other side, and up it; then down and away left
      const rightFoot = X1 + 20;
      for (let k = 0; k < 6; k++) {
        const inR = walk(t, 1.2 + k * 0.15, CLIMB[0], X1 + 260 + k * 20, rightFoot + k * 18);
        const up = walk(t, CLIMB[0] + k * 0.1, CLIMB[1], rightFoot + k * 18, X1 - 40 + k * 12);
        const down = walk(t, TURN + 0.3, TURN + 1.3, X1 - 40 + k * 12, rightFoot + k * 18);
        let x = t < CLIMB[0] ? inR.x : t < TURN + 0.3 ? up.x : down.x;
        let moving = inR.moving || up.moving || down.moving;
        if (t >= TURN + 1.3) {
          x = rightFoot + k * 18 - (t - TURN - 1.3) * 180;
          moving = true;
        }
        const facing = t >= TURN ? -1 : -1;
        // Down at the foot again, they run off along the road in front of the mountain
        actors.push({ x, h: t >= TURN + 1.3 ? 0 : onRock(x), spec: { kind: 'soldier', pose: moving ? 'run' : 'look', phase: x * 0.075 + k, held: 'javelin', facing, alpha: 0.85 } });
      }

      // The messenger: in from the left at a run, calling up to Saul, then away with them
      const m = walk(t, CALL - 2.2, CALL - 0.2, L - from.lead - 320, leftFoot - 160);
      const mx = t < TURN ? m.x : offL(leftFoot - 160);
      actors.push({
        x: mx,
        spec: { kind: 'soldier', pose: m.moving || t >= TURN ? 'run' : 'point', phase: mx * 0.075, facing: t >= TURN ? -1 : 1, t },
        label: t > CALL - 0.4 && t < TURN ? 'A messenger' : undefined,
      });

      const target = TOP - 30 - view.span / zoom / 2;
      return {
        camX: from.camX + (target - from.camX) * (1 - Math.exp(-t / 1.6)),
        zoom,
        // The chase's own land and sky, as play left them
        backdrop: { kind: 'theme', theme: SEGMENTS5[1].tuning.theme, road: SEGMENTS5[1], sky: SEGMENTS5[1].sky?.to },
        props: [{ type: 'cliff', x0: X0, x1: X1 }],
        actors,
        letterbox: 1 - Math.exp(-t / 0.6),
        fade: 0,
      };
    },
    cues: [
      { at: 1.0, run: (a: CueApi) => a.sfx('soldiers') },
      { at: CALL, run: say('l5_messenger', true) },
    ],
  };

  // 3. The Rock of Escape.
  const sela: Part = {
    duration: 12.5,
    xfade: 1.0,
    frame(t, view) {
      const actors: SceneActor[] = [];
      const out = walk(t, 1.2, 5.4, 60, 150);
      for (let i = 0; i < Math.max(5, men); i++) {
        const x = out.x - 30 - i * 15;
        actors.push(man(x, i, { pose: out.moving ? 'run' : t > 5.6 ? 'wave' : 'stand', t: t + i, phase: x * 0.075 }));
      }
      actors.push({ x: out.x, spec: { kind: 'david', pose: out.moving ? 'run' : t > 6 ? 'bless' : 'look', phase: out.x * 0.075, held: 'bow', t } });
      return {
        camX: 40 - view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'judah-dusk' },
        props: [{ type: 'cliff', x0: -60, x1: 110 }],
        actors,
        letterbox: 1,
        fade: smooth(seg(t, 11.6, 12.5)),
        title: t > 6.6 && t < 11.4 ? 'Sela-hammahlekoth' : undefined,
        note: t > 6.6 && t < 11.4 ? 'The Rock of Escape' : undefined,
      };
    },
    cues: [{ at: 1.0, run: say('l5_escape', true) }],
  };
  return sequence('l5-escape', [encircled, sela], ['l5_messenger', 'l5_escape']);
}
