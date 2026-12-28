/**
 * After the last level: the cast walk past together, waving, under "Thank you for playing ·
 * David and Saul", and the narrator says so (cr_thanks in davidVsSaulVoice.json).
 */
import type { FigureSpec, Kind } from './characters';
import { say, seg, sequence, smooth, type Part } from './level2';
import type { Cutscene, SceneActor } from './scene';

const fig = (x: number, spec: Partial<FigureSpec> & { kind: Kind }, label?: string, h = 0): SceneActor => ({
  x,
  h,
  spec: { pose: 'stand', facing: 1, ...spec } as FigureSpec,
  label,
});

/** The closing parade: everyone at once, waving. */
const PARADE: [Kind, string][] = [
  ['david', 'David'],
  ['saul', 'Saul'],
  ['jonathan', 'Jonathan'],
  ['woman', 'Michal'],
  ['samuel', 'Samuel'],
  ['priest', 'Ahimelech'],
  ['doeg', 'Doeg'],
  ['achish', 'Achish'],
  ['goliath', 'Goliath'],
  ['ziphite', 'a Ziphite'],
  ['follower', 'Abishai'],
  ['abner', 'Abner'],
];

export function creditsScene(): Cutscene {
  const PAR = 9;
  const parade: Part = {
    duration: PAR,
    frame(t, view) {
      const actors = PARADE.map(([kind, label], i) => {
        const x = -330 + i * 34 + smooth(seg(t, 0, 3.2)) * 200 + Math.max(0, t - 6.4) * 70;
        return fig(x, { kind, pose: t < 3.2 || t > 6.4 ? 'walk' : 'wave', phase: x * 0.08 + i, t: t + i * 0.3 }, t > 3.4 && t < 6.4 && i % 2 === 0 ? label : undefined);
      });
      return {
        camX: -view.span * 0.5,
        backdrop: { kind: 'theme', theme: 'philistia-dawn' },
        props: [],
        actors,
        letterbox: 1,
        // Out of the dark at the start, back into it at the end.
        fade: Math.max(1 - smooth(seg(t, 0, 0.8)), smooth(seg(t, PAR - 1, PAR))),
        title: t > 0.4 ? 'Thank you for playing' : undefined,
        note: t > 0.4 ? 'David and Saul · VAYIKRa MEDIA' : undefined,
      };
    },
    cues: [{ at: 0.6, run: say('cr_thanks', true) }],
  };
  return { ...sequence('credits', [parade], ['cr_thanks']), endsDark: true };
}
