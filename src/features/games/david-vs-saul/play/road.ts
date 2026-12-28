/**
 * The last shot of a scene that leads into a chase, as level 1 has it: David on the chase's own
 * road, under the chase's sky, with the men who run with him; he sets off, and his pursuers come
 * up behind him, everyone running into exactly the places the chase begins with (David at
 * `-LEAD_X`, his men in line behind, the pursuer at the chase's distance with his escort). The
 * chase then simply carries on: nothing changes as play begins.
 */
import type { Kind } from './characters';
import { FOLLOWER_GAP, FOLLOWER_START, MAX_FOLLOWERS } from './chase';
import { launch, seg, smooth, type Part, type Segment } from './level2';
import { chaseCamX } from './render';
import { LEAD_X, type Cutscene, type SceneActor } from './scene';

export interface RoadOptions {
  /** Men running with David (the chase's followers). */
  men: number;
  /** How far behind David the pursuer runs in the chase. */
  lead: number;
  /** David's bow or sword, as the chase draws him. */
  held?: 'bow' | 'sword' | null;
  /**
   * The road is seen empty first, and David and his men run in from the left into their places
   * (level 4, after the camps), rather than standing there as the shot opens.
   */
  runIn?: boolean;
}

const STAND = 1.4;
const DUR = 5.2;
/** With `runIn`: the shot is longer, the empty road held a moment before anyone comes. */
const RUN_IN_DUR = 7.2;
const RUN_IN_EMPTY = 1.6;

export function roadPart(segm: Segment, o: RoadOptions, xfade = 1.0): Part {
  if (o.runIn) return runInPart(segm, o, xfade);
  const v = segm.tuning.baseSpeed;
  const runFor = DUR - STAND;
  const back = v * runFor * 0.5;
  const x0 = -LEAD_X - back;
  const pk = segm.tuning.pursuer ?? 'saul';
  const none = pk === 'none';
  const kind: Kind = pk === 'scouts' || pk === 'none' ? 'soldier' : pk;
  const escortKind: Kind = kind === 'saul' ? 'soldier' : kind;
  const men = Math.min(MAX_FOLLOWERS, o.men);
  return {
    duration: DUR,
    xfade,
    frame(t, view) {
      const u = seg(t, STAND, DUR);
      const x = x0 + launch(u, back, runFor, v);
      const running = t >= STAND;
      const ph = x * 0.075;
      const actors: SceneActor[] = [];
      for (let i = 0; i < men; i++) {
        const seed = i * 7 + 3;
        const fx = x - FOLLOWER_START - i * FOLLOWER_GAP;
        actors.push({
          x: fx,
          spec: running
            ? { kind: 'follower', pose: 'run', phase: ph * 0.98 + seed, held: seed % 3 === 0 ? 'staff' : null, alpha: 0.95 }
            : { kind: 'follower', pose: 'look', facing: 1, held: seed % 3 === 0 ? 'staff' : null, alpha: 0.95, t: t + i },
        });
      }
      if (!none) {
        // The pursuer comes up the road from behind, closing to the chase's distance as David sets off
        const sx = x - o.lead - 260 * (1 - smooth(u));
        for (let i = segm.tuning.escort ?? 0; i >= 1; i--) {
          actors.push({ x: sx - i * 20, spec: { kind: escortKind, pose: 'run', phase: ph * 1.02 + 1.3 + i * 1.7, held: 'javelin', alpha: 0.85, glow: 0.15 } });
        }
        actors.push({ x: sx, spec: { kind, pose: 'run', phase: ph * 1.02 + 1.3, held: 'javelin', glow: 0.3 } });
      }
      actors.push({
        x,
        spec: running ? { kind: 'david', pose: 'run', phase: ph, held: o.held ?? null } : { kind: 'david', pose: 'look', facing: -1, held: o.held ?? null, t },
      });
      return {
        camX: chaseCamX(view, x, x - o.lead, 0.72, men > 0),
        backdrop: { kind: 'theme', theme: segm.tuning.theme, road: segm, sky: segm.sky?.from },
        props: [],
        actors,
        letterbox: 1,
        fade: 0,
      };
    },
  };
}

/**
 * The road shot with nobody on it at first: the camera starts down the road (slowly, then at the
 * chase's pace), and David and his men run in from behind, overtaking it, to come to their
 * places in the chase just as it begins.
 */
function runInPart(segm: Segment, o: RoadOptions, xfade: number): Part {
  const v = segm.tuning.baseSpeed;
  const D = RUN_IN_DUR;
  const runFor = D - RUN_IN_EMPTY * 0.5;
  const back = v * runFor * 0.5;
  const x0 = -LEAD_X - back;
  const men = Math.min(MAX_FOLLOWERS, o.men);
  const pk = segm.tuning.pursuer ?? 'saul';
  const none = pk === 'none';
  const kind: Kind = pk === 'scouts' || pk === 'none' ? 'soldier' : pk;
  const escortKind: Kind = kind === 'saul' ? 'soldier' : kind;
  return {
    duration: D,
    xfade,
    frame(t, view) {
      // Where David will be in the chase, and the camera with it
      const p = x0 + launch(seg(t, RUN_IN_EMPTY * 0.5, D), back, runFor, v);
      // How far behind that the runners still are: off screen at first, closing smoothly to nothing
      const behind = (view.span * 0.9 + 60) * (1 - smooth(seg(t, RUN_IN_EMPTY, D)));
      const actors: SceneActor[] = [];
      for (let i = 0; i < men; i++) {
        const seed = i * 7 + 3;
        const fx = p - FOLLOWER_START - i * FOLLOWER_GAP - behind * (1 + i * 0.04);
        actors.push({ x: fx, spec: { kind: 'follower', pose: 'run', phase: fx * 0.075 + seed, held: seed % 3 === 0 ? 'staff' : null, alpha: 0.95 } });
      }
      // The pursuer (and his escort) come in behind them, to the chase's distance
      if (!none) {
        const sx = p - o.lead - behind * 1.15 - 40 * (1 - smooth(seg(t, RUN_IN_EMPTY, D)));
        for (let i = segm.tuning.escort ?? 0; i >= 1; i--) {
          actors.push({ x: sx - i * 20, spec: { kind: escortKind, pose: 'run', phase: (sx - i * 20) * 0.075 * 1.02 + 1.3 + i * 1.7, held: 'javelin', alpha: 0.85, glow: 0.15 } });
        }
        actors.push({ x: sx, spec: { kind, pose: 'run', phase: sx * 0.075 * 1.02 + 1.3, held: 'javelin', glow: 0.3 } });
      }
      const x = p - behind;
      actors.push({ x, spec: { kind: 'david', pose: 'run', phase: x * 0.075, held: o.held ?? null } });
      return {
        camX: chaseCamX(view, p, p - o.lead, 0.72, men > 0),
        backdrop: { kind: 'theme', theme: segm.tuning.theme, road: segm, sky: segm.sky?.from },
        props: [],
        actors,
        letterbox: 1,
        fade: 0,
      };
    },
  };
}

/** A scene with the road shot after it: it dissolves from its last moment (no fade to black) into David on the road. */
export function withRoad(c: Cutscene, segm: Segment, o: RoadOptions): Cutscene {
  const part = roadPart(segm, o);
  const xf = part.xfade ?? 1;
  const start = c.duration - xf;
  return {
    ...c,
    duration: start + part.duration,
    endsDark: false,
    runsIn: true,
    frame(t, view) {
      if (t < start) {
        const f = c.frame(t, view);
        // Its closing fade to black is let go: it dissolves into the road instead
        const calm = Math.min(1, Math.max(0, (c.duration - 2.2 - t) / 0.6));
        return t > c.duration - 2.8 ? { ...f, fade: f.fade * calm } : f;
      }
      const local = t - start;
      const f = part.frame(local, view);
      if (local < xf) {
        const prev = c.frame(Math.min(t, c.duration), view);
        return { ...f, cross: { frame: { ...prev, fade: 0 }, mix: local / xf } };
      }
      return f;
    },
  };
}
