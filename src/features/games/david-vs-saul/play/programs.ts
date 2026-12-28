/**
 * Levels built as a program: an opening, two chase segments with a scene
 * between them, and a closing scene. The play screen runs any of them.
 */
import type { ChaseSim } from './chase';
import type { Cutscene } from './scene';
import { withRoad } from './road';
import { gathScene, intro2, nobScene, SEGMENTS, type Handover, type Segment } from './level2';
import { fordScene, intro3, moabScene, SEGMENTS3 } from './level3';
import { hillsScene, intro4, keilahScene, SEGMENTS4 } from './level4';
import { escapeScene, intro5, maonScene, SEGMENTS5 } from './level5';
import { CAVE_QUESTIONS, caveScene, intro6, SEGMENTS6 } from './level6';
import { CAMP_QUESTIONS, campScene, gathScene7, intro7, SEGMENTS7 } from './level7';

/** How the next segment starts. */
export interface NextSegment {
  lives: number;
  sword?: boolean;
  /** The showbread, carried to be eaten (level 2). */
  bread?: boolean;
  /** Men still with David (level 3). */
  followers?: number;
  companies?: number;
  /** The band's size (level 4). */
  band?: number;
  /** Waystones in the next segment, if not the usual number (level 4: a head start shortens the escape). */
  count?: number;
}

export interface LevelProgram {
  segments: Segment[];
  /** The opening; `sim` is the first chase, waiting (its men, its pursuer's distance). */
  intro(sim: ChaseSim): Cutscene;
  /** The scene after the first segment, and how the second begins (levels with one segment have none). */
  between?(done: ChaseSim, h: Handover): { scene: Cutscene; next: () => NextSegment };
  /** Questions asked inside a scene (between the segments, or in the ending of a one-segment level). */
  sceneQuestions?: number;
  ending(done: ChaseSim, h: Handover): Cutscene;
  /** Voice lines spoken during play, fetched ahead. */
  preload: string[];
}

export const PROGRAMS: Record<number, LevelProgram> = {
  2: {
    segments: SEGMENTS,
    intro: intro2,
    between(done, h) {
      // Goliath's sword always; the showbread for three or more of the five on the road to Nob right.
      const bread = done.correct >= 3;
      return { scene: nobScene(bread, h), next: () => ({ lives: done.strikesLeft, sword: true, bread }) };
    },
    ending: (done, h) => gathScene(h, done.sword),
    preload: ['l2_ahimelech', 'l2_bread', 'l2_noBread', 'l2_sword', 'l2_davidSword', 'l2_showbread'],
  },
  3: {
    segments: SEGMENTS3,
    intro: intro3,
    between: (done, h) => ({ scene: fordScene(h, done.joined), next: () => ({ lives: done.strikesLeft, followers: done.joined }) }),
    ending: (done, h) => moabScene(h, done.joined),
    preload: [],
  },
  4: {
    segments: SEGMENTS4,
    intro: (sim) => withRoad(intro4(), SEGMENTS4[0], { men: sim.joined, lead: sim.lead, held: 'bow', runIn: true }),
    between(done, h) {
      // Each ephod question answered right is a ruse for the escape: men draw the pursuit off
      // and David passes a waystone without a question.
      const state = { right: 0 };
      return {
        scene: withRoad(keilahScene(h, done.joined, state), SEGMENTS4[1], { men: done.joined, lead: h.lead, held: 'bow' }),
        next: () => ({
          lives: done.strikesLeft,
          followers: done.joined,
          companies: done.companies + state.right,
          band: done.band ?? undefined,
        }),
      };
    },
    sceneQuestions: 2,
    ending: (done, h) => hillsScene(h, done.joined),
    preload: [],
  },
  5: {
    segments: SEGMENTS5,
    intro: (sim) => withRoad(intro5(), SEGMENTS5[0], { men: sim.joined, lead: sim.lead, held: 'bow', runIn: true }),
    between: (done, h) => ({
      scene: withRoad(maonScene(h, done.joined), SEGMENTS5[1], { men: done.joined, lead: h.lead, held: 'bow', runIn: true }),
      next: () => ({ lives: done.strikesLeft, followers: done.joined, companies: done.companies }),
    }),
    ending: (done, h) => escapeScene(h, done.joined),
    preload: [],
  },
  6: {
    // One chase, then the cave, the choice and the reconciliation as the closing scene.
    segments: SEGMENTS6,
    intro: (sim) => withRoad(intro6(), SEGMENTS6[0], { men: sim.joined, lead: sim.lead, held: 'bow', runIn: true }),
    sceneQuestions: CAVE_QUESTIONS,
    ending: (done, h) => caveScene(h, done.joined),
    preload: [],
  },
  7: {
    segments: SEGMENTS7,
    intro: (sim) => withRoad(intro7(), SEGMENTS7[0], { men: sim.joined, lead: sim.lead, held: 'bow', runIn: true }),
    between: (done, h) => ({
      scene: withRoad(campScene(h, done.joined), SEGMENTS7[1], { men: done.joined, lead: h.lead, held: 'bow', runIn: true }),
      next: () => ({ lives: done.strikesLeft, followers: done.joined, companies: done.companies }),
    }),
    sceneQuestions: CAMP_QUESTIONS,
    ending: (done, h) => gathScene7(h, done.joined),
    preload: [],
  },
};
