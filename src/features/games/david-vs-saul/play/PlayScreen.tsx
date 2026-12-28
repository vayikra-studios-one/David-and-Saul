import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { toneOf, type Kind } from './characters';
import { drawQuestions, getEscapeLevel, getEscapeLevels, getPlace } from '../../../../content/repository';
import {
  LEVEL_COMPLETE_AGAIN,
  LEVEL_COMPLETE_LINE,
  LEVEL_COMPLETE_REF,
  OPENING_LINE,
  OPENING_NOTE,
  LEVEL_RECAP,
  SCRIPTURE_NOTICE,
  SOUND_CREDITS,
  VOICE_LINES,
  voiceLine,
} from '../../../../content/games/davidVsSaul';
import type { EscapeLevel, QuizQuestion } from '../../../../content/schema';
import { Icon } from '../../../../design/components/Icon';
import { FitLine } from '../../../../design/components/ui';
import { navigate } from '../../../../lib/router';
import { useReducedMotion } from '../../../../lib/useReducedMotion';
import { GameLoop } from '../../engine/loop';
import { DifficultyBadge, DifficultyPicker } from '../difficulty/DifficultyPicker';
import { VolumeSliders } from '../../shared/VolumeSliders';
import { getDifficulty } from '../difficulty/difficulty';
import { BAND_MAX, ChaseSim, FOLLOWER_START, QUESTION_SECONDS, type Waystone, type WaystoneKind } from './chase';
import { PROGRAMS as LEVEL_PROGRAMS, type NextSegment } from './programs';
import { DEMO_QUESTIONS } from './prologue';
import { DVS_LEVEL_SHAPE, irisGo } from '../../shared/iris';
import { askedQuestions, canPlayLevel, carryInto, clearSeenQuestions, getProgress, markQuestionsSeen, recordCarry, recordLevel, seenQuestions } from '../../../../lib/store';
import { drawScene, GHOST_SECONDS, LEAD_X, runOff, runOn, skyTheme, type Choice, type CueApi, type Cutscene } from './scene';
import { creditsScene } from './credits';
import { useAuth } from '../../../../lib/auth';
import { INTRO, INTRO_DURATION, introFrame, introSpearHit } from './intro';
import { GameAudio, lineAudioSeconds, questionAudioSeconds, type Line } from './audio';
import { NAIOTH_SAMUEL, Renderer, THEMES } from './render';
import s from './Play.module.css';
import e from './LevelEnd.module.css';
import { useSyncHold } from '../../../../lib/sync/engine';
import { track, useLevelRun } from '../../../../lib/analytics';

type SceneName = 'intro' | 'between' | 'ending' | 'credits';
type Stage = 'intro' | 'scene' | 'play' | 'paused' | 'capture' | 'caught' | 'ending' | 'wisely' | 'complete';

/** What the end cards report: one chase, or several joined. */
interface RunSummary {
  correct: number;
  answered: number;
  hits: number;
  progress: number;
  waystones: Waystone[];
}


/** Level 6's choice in the cave (the default when a scene does not give its own). */
const ROBE_CHOICE: Choice = {
  ref: '1 Samuel 24:4',
  text: 'Saul is crouched in the cave with his back to David. What will David do?',
  strike: 'Strike Saul',
  spare: 'Cut off the corner of his robe',
};

interface Hud {
  progress: number;
  lead: number;
  maxLead: number;
  question: Waystone | null;
  /** 0–1 time left to answer. */
  questionTime: number;
  feedback: { correct: boolean; timedOut: boolean; answer: string; kind: WaystoneKind; archer?: boolean; shield?: boolean; recruit?: boolean } | null;
  strikesLeft: number;
  toast: string | null;
  introLine: 'title' | 'song1' | 'song2' | 'angry' | null;
  hudIn: number;
  /** 1 → 0 while the chase runs in from the scene before it (HUD hidden). */
  runIn: number;
  endingCaption: boolean;
  /** The line being spoken, shown as a caption. */
  speech: Line | null;
  captureCaption: boolean;
  /** Large words over a cutscene, with a note under them. */
  sceneTitle: string | null;
  sceneNote: string | null;
  /** The scene playing asks questions (a cave, a camp, the ephod): its lives and men are shown. */
  sceneQs: boolean;
  /** A gift just received in a cutscene. */
  gift: 'bread' | 'sword' | 'courage' | 'mercy' | 'water' | null;
  /** Level 6: the choice in the cave is open. */
  decision: Choice | null;
  /** Numbering of the open question across the whole level. */
  questionOffset: number;
  pursuer: keyof typeof PURSUER_NAME;
  sword: boolean;
  /** Level 3: men running with David, and whether right answers recruit. */
  followers: number;
  recruits: boolean;
  /** Level 4: the band's size and the companies ready to send off. */
  band: number | null;
  companies: number;
  /** Questions in the whole level as it stands (level 4's escape shortens with a head start). */
  questionTotal: number;
  /** The showbread is carried, not yet eaten. */
  bread: boolean;
}

const PURSUER_NAME = { saul: 'Saul', soldier: 'Saul’s soldiers', doeg: 'Doeg', scouts: 'Saul’s scouts', none: 'The Philistines', army: 'Saul’s army' } as const;
/** Pursuers named in the plural take "have" and "their". */
const plural = (p: keyof typeof PURSUER_NAME) => p === 'soldier' || p === 'scouts' || p === 'none';

const EXIT = '/games/david-vs-saul';

/**
 * The closing sequence. The Naioth caption stays up while the narrator reads
 * it; then the caption clears, the scene fades to black and holds in silence
 * before "And David behaved wisely" rises out of the dark.
 */
const ENDING_FADE = 2.2;
const ENDING = (() => {
  const caption = 5.9;
  const captionEnd = caption + 0.2 + Math.max(3, lineAudioSeconds('narratorNaioth')) + 0.9;
  const fade = captionEnd + 0.3; // fade to black over FADE seconds
  const wisely = fade + ENDING_FADE + 1.6; // then a held silence in the dark
  return {
    samuel: 2.0,
    saulKneel: 5.4,
    caption,
    captionEnd,
    fade,
    wisely,
    wiselyVoice: wisely + 1.2,
    card: wisely + 1.2 + Math.max(3, lineAudioSeconds('narratorWisely') + 2.2),
  };
})();
/** The capture: Saul seizes David, David falls, Saul stands over him. */
const CAPTURE = { grab: 0.9, fall: 1.1, raise: 1.7, caption: 2.1, card: 5.4 };

/** Briefings already heard this session (each is spoken once, not on every retry). */
const heardBriefs = new Set<string>();

export const SPEAKER: Record<Line['who'], string> = {
  narrator: 'Narrator',
  women: 'The women',
  saul: 'Saul',
  david: 'David',
  samuel: 'Samuel',
  jonathan: 'Jonathan',
  priest: 'Ahimelech',
  doeg: 'Doeg',
  achish: 'Achish',
  servant: 'A servant of Achish',
  gad: 'Gad the prophet',
  man: 'David’s men',
  ziphite: 'The Ziphites',
  messenger: 'A messenger',
  abishai: 'Abishai',
  abner: 'Abner',
  michal: 'Michal',
  goliath: 'Goliath',
  nathan: 'Nathan',
  queen: 'The Queen of Sheba',
  barzillai: 'Barzillai',
};
/** The figure each speaker is drawn as: their words are shown in its colour. */
export const SPEAKER_KIND: Record<Exclude<Line['who'], 'narrator'>, Kind> = {
  women: 'woman',
  saul: 'saul',
  david: 'david',
  samuel: 'samuel',
  jonathan: 'jonathan',
  priest: 'priest',
  doeg: 'doeg',
  achish: 'achish',
  servant: 'servant',
  gad: 'prophet',
  man: 'follower',
  ziphite: 'ziphite',
  messenger: 'soldier',
  abishai: 'follower',
  abner: 'abner',
  michal: 'woman',
  goliath: 'goliath',
  nathan: 'prophet',
  queen: 'woman',
  barzillai: 'jesse',
};
/** After "And David behaved wisely" rises, when the end card follows. */
const WISELY = { voice: 1.2, card: 1.2 + Math.max(3, lineAudioSeconds('narratorWiselyAgain') + 2.2) };

function routeMarks(level: EscapeLevel) {
  return level.route.map((id, i) => ({
    id,
    name: getPlace(id)?.name.replace(/^(Wilderness of |Cave of |Forest of )/, '') ?? id,
    at: level.routeProgress?.[i] ?? i / Math.max(1, level.route.length - 1),
  }));
}

/**
 * Keep the spoken-line caption off the figures. Each frame the renderer reports
 * the screen box of every figure it drew. The caption stays where it is while it
 * covers none of them; otherwise it moves to the free band of the screen (between
 * the top bar and anything anchored at the bottom, such as the question) that
 * no figure under it reaches into: the first band its text fits in, or else the
 * tallest, with the text made smaller until the box fits.
 */
const SPEECH_MIN_FONT = 10;
export function fitSpeech(el: HTMLDivElement | null, canvas: HTMLCanvasElement, figs: [number, number, number, number][]) {
  if (!el || !el.offsetParent) return;
  const host = el.offsetParent as HTMLElement;
  const hr = host.getBoundingClientRect();
  const cr = canvas.getBoundingClientRect();
  const ox = cr.left - hr.left;
  const oy = cr.top - hr.top;
  const topMin = Number(el.dataset.top ?? 118);
  let bottomMax = hr.height - 18;
  host.querySelectorAll<HTMLElement>('[data-hud="bottom"]').forEach((b) => {
    const r = b.getBoundingClientRect();
    if (r.height > 0) bottomMax = Math.min(bottomMax, r.top - hr.top - 8);
  });
  const er = el.getBoundingClientRect();
  const left = er.left - hr.left - 6;
  const right = er.right - hr.left + 6;
  // Rows taken by figures under the caption's width, and by a scene title on screen, merged
  const taken = figs
    .filter(([l, r]) => r + ox > left && l + ox < right)
    .map(([, , tp, bt]) => [tp + oy - 8, bt + oy + 8] as [number, number]);
  host.querySelectorAll<HTMLElement>('[data-hud="title"] > *').forEach((b) => {
    const r = b.getBoundingClientRect();
    if (r.height > 0 && r.right - hr.left > left && r.left - hr.left < right) taken.push([r.top - hr.top - 10, r.bottom - hr.top + 10]);
  });
  taken.sort((p, q) => p[0] - q[0]);
  const gaps: [number, number][] = [];
  let from = topMin;
  for (const [tp, bt] of taken) {
    if (tp > from) gaps.push([from, Math.min(tp, bottomMax)]);
    from = Math.max(from, bt);
    if (from >= bottomMax) break;
  }
  if (from < bottomMax) gaps.push([from, bottomMax]);
  const usable = gaps.filter(([g0, g1]) => g1 - g0 > 0);
  const text = el.querySelector('p');
  if (!text || !usable.length) return;

  const curTop = el.dataset.at !== undefined ? Number(el.dataset.at) : NaN;
  const h = el.offsetHeight;
  const stillClear = !Number.isNaN(curTop) && usable.some(([g0, g1]) => curTop >= g0 - 0.5 && curTop + h <= g1 + 0.5);
  if (!stillClear) {
    text.style.fontSize = '';
    const natural = el.offsetHeight;
    const fits = usable.find(([g0, g1]) => g1 - g0 >= natural);
    const gap = fits ?? usable.reduce((best, g) => (g[1] - g[0] > best[1] - best[0] ? g : best));
    const room = gap[1] - gap[0];
    if (!fits) {
      // Largest size that fits, by halving the range
      const base = parseFloat(getComputedStyle(text).fontSize) || 20;
      let lo = SPEECH_MIN_FONT;
      let hi = base;
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2;
        text.style.fontSize = `${mid}px`;
        if (el.offsetHeight > room) hi = mid;
        else lo = mid;
      }
      text.style.fontSize = `${lo}px`;
    }
    const top = Math.round(gap[0]);
    el.dataset.at = String(top);
    el.style.top = `${top}px`;
    el.style.bottom = 'auto';
  }
  // Automated playtests read where the caption and the figures under it are.
  const tw = window as unknown as { __VAYIKRA_TEST__?: boolean; __speechFit?: number[][] };
  if (tw.__VAYIKRA_TEST__) {
    const at = Number(el.dataset.at);
    tw.__speechFit = [[at, at + el.offsetHeight], ...taken];
  }
}

export function PlayScreen({ levelNumber }: { levelNumber: number }) {
  useSyncHold(); // nothing from the account is applied mid-level
  const level = getEscapeLevel(levelNumber);
  if (!level || !level.playable) {
    return (
      <div className={s.blocked}>
        <p className="eyebrow">Level {levelNumber}</p>
        <h1>This level is still being built.</h1>
        <button className={s.btnGhost} onClick={() => navigate(EXIT)}>
          Return to David and Saul
        </button>
      </div>
    );
  }
  if (!canPlayLevel(level.number)) {
    return (
      <div className={s.blocked}>
        <p className="eyebrow">Level {levelNumber}</p>
        <h1>Finish level {levelNumber - 1} first.</h1>
        <p>David carries what he has left, his lives, the showbread and his men, from one level into the next.</p>
        <button className={s.btnGhost} onClick={() => navigate(`/games/david-vs-saul/play/${levelNumber - 1}`)}>
          Play level {levelNumber - 1}
        </button>
        <button className={s.btnGhost} onClick={() => navigate(EXIT)}>
          Return to David and Saul
        </button>
      </div>
    );
  }
  return <Game key={level.id} level={level} />;
}

function Game({ level }: { level: EscapeLevel }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const withIntro = level.number === 1;
  const prog = LEVEL_PROGRAMS[level.number];
  const program = !!prog;
  // Administrators can watch any scene of the level from the pause menu.
  const { isAdmin } = useAuth();
  const jumpRef = useRef<((name: SceneName) => void) | null>(null);
  const scenes: [SceneName, string][] = [
    ...(prog ? ([['intro', 'Opening scene']] as [SceneName, string][]) : []),
    ...(prog?.between ? ([['between', 'Scene between the roads']] as [SceneName, string][]) : []),
    ...(prog ? ([['ending', 'Closing scene']] as [SceneName, string][]) : []),
    ...(level.number === 7 ? ([['credits', 'Thank you for playing']] as [SceneName, string][]) : []),
  ];

  const [stage, setStageState] = useState<Stage>(withIntro ? 'intro' : program ? 'scene' : 'play');
  // The game loop reads the stage from the ref, so keep it current at once.
  const setStage = useCallback((next: Stage) => {
    stageRef.current = next;
    setStageState(next);
  }, []);
  const stageRef = useRef<Stage>(stage);
  stageRef.current = stage;
  const [runId, setRunId] = useState(0);
  const [hud, setHud] = useState<Hud>({
    progress: 0,
    lead: level.tuning.startLead,
    maxLead: level.tuning.startLead,
    question: null,
    questionTime: 1,
    feedback: null,
    strikesLeft: level.tuning.strikes,
    toast: null,
    introLine: withIntro ? 'title' : null,
    hudIn: withIntro ? 0 : 1,
    runIn: 0,
    endingCaption: false,
    speech: null,
    captureCaption: false,
    sceneTitle: null,
    sceneNote: null,
    sceneQs: false,
    gift: null,
    decision: null,
    questionOffset: 0,
    pursuer: (program ? prog.segments[0].tuning.pursuer : level.tuning.pursuer) ?? 'saul',
    followers: 0,
    recruits: false,
    band: null,
    companies: 0,
    questionTotal: level.questionCount,
    sword: false,
    bread: false,
  });
  const [result, setResult] = useState<RunSummary | null>(null);

  const simRef = useRef<ChaseSim | null>(null);
  const answerRef = useRef<(i: number) => void>(() => {});
  const skipRef = useRef<() => void>(() => {});
  const decideRef = useRef<(strike: boolean) => void>(() => {});
  const speechRef = useRef<HTMLDivElement | null>(null);
  const breadRef = useRef<() => void>(() => {});
  const decoyRef = useRef<() => void>(() => {});
  const audioRef = useRef<GameAudio | null>(null);
  const [soundOn, setSoundOn] = useState(true);

  // One audio engine for the whole visit to the stage.
  useEffect(() => {
    const audio = new GameAudio();
    audioRef.current = audio;
    setSoundOn(audio.on);
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // Sound pauses with the game.
  useEffect(() => {
    audioRef.current?.pause(stage === 'paused');
  }, [stage]);

  // The level's tune (music.ts): through the opening and the road; the scene tune for the closing
  // scenes and the level's end; none while David is caught. (Cutscenes set it as they start.)
  // Level 1's opening has the women's song, so the tune waits for the road. Level 7 changes its
  // music after its middle scene (`lateMusic`).
  const lateMusic = useRef(false);
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const late = lateMusic.current;
    if (stage === 'intro') a.setMusic(level.number, 'off');
    else if (stage === 'play') a.setMusic(level.number, 'level', false, late);
    else if (stage === 'capture' || stage === 'caught') a.setMusic(level.number, 'off');
    else if (stage === 'ending' || stage === 'wisely' || stage === 'complete') a.setMusic(level.number, 'scene', false, late);
  }, [stage, level.number]);

  const toggleSound = () => {
    const a = audioRef.current;
    if (!a) return;
    a.setOn(!a.on);
    setSoundOn(a.on);
  };
  const marks = routeMarks(level);

  // ── Main loop: set up once per run
  useEffect(() => {
    const canvas = canvasRef.current!;
    const renderer = new Renderer(canvas, level.tuning.theme, level.tuning.length * 0.36, [
      level.tuning.length * 0.7,
      level.tuning.length * 0.96,
    ]);
    // No question is asked twice in a playthrough: level 1 starts one afresh, and every level
    // draws from the questions not yet asked (at most 70 of a bank of 120 or more).
    const difficulty = getDifficulty();
    if (level.number === 1) {
      clearSeenQuestions();
      // The two Easy questions the prologue shows as examples are not asked again either
      markQuestionsSeen('easy', DEMO_QUESTIONS);
    }
    const questions = drawQuestions(difficulty, level.questionCount, Math.random, seenQuestions(difficulty), askedQuestions(difficulty));
    markQuestionsSeen(difficulty, questions.map((q) => q.id));
    // What David brings from the stage before: lives, the showbread, his men.
    const carry = carryInto(level.number);
    // Level 2 and on: chase segments with cutscenes between them.
    let segIndex = 0;
    const SEGS = prog?.segments ?? [];
    /** Questions asked inside the scene between the segments (level 4: the ephod). */
    const sceneQs = prog?.sceneQuestions ?? 0;
    let secondCount = SEGS[1]?.count ?? 0;
    const segStart = (i: number) => (i === 0 ? 0 : SEGS[0].count + sceneQs);
    const segCount = (i: number) => (i === 0 ? SEGS[0].count : secondCount);
    const makeSegment = (i: number, next?: NextSegment) => {
      const sg = SEGS[i];
      renderer.theme = THEMES[sg.tuning.theme] ?? renderer.theme;
      renderer.townEnd = sg.townEnd;
      renderer.secondTown = sg.secondTown;
      // The time of day runs from the scene before into the scene after (the sun moves all the way)
      const skyOf = (r?: string | number) => (r === undefined ? null : typeof r === 'number' ? skyTheme(r) : (THEMES[r] ?? null));
      renderer.skyFrom = skyOf(sg.sky?.from);
      renderer.skyTo = skyOf(sg.sky?.to);
      if ((sg.zoom ?? 1) !== renderer.zoom) {
        renderer.zoom = sg.zoom ?? 1;
        renderer.resize();
      }
      if (next?.count !== undefined) secondCount = next.count;
      const n = segCount(i);
      // Fewer waystones than the road was laid out for (level 4: a head start from the ephod):
      // the road is shortened to keep them as far apart as usual, rather than leaving long
      // empty stretches between them.
      // Open country (no town to arrive at along it) is also kept short enough that no more than
      // about six seconds of running pass between one answer and the next question.
      const open = sg.secondTown[1] <= sg.secondTown[0];
      let len = n > 0 && n < sg.count ? shortRoad(sg.tuning.length, sg.count, n) : sg.tuning.length;
      if (open && n > 0) len = Math.min(len, 1080 + WAYSTONE_GAP * Math.max(1, n - 1));
      const tuningI = len !== sg.tuning.length ? { ...sg.tuning, length: len } : sg.tuning;
      return new ChaseSim(tuningI, questions.slice(segStart(i), segStart(i) + n), {
        ...sg.options,
        lives: next?.lives,
        kinds: sg.kinds.slice(0, n),
        sword: next?.sword,
        followers: next?.followers,
        companies: next?.companies,
        ...(next?.band !== undefined ? { band: next.band } : {}),
      });
    };
    let sim = program
      ? makeSegment(0, { lives: carry.lives, sword: carry.sword, followers: carry.followers, companies: carry.companies })
      : new ChaseSim(level.tuning, questions, { lives: carry.lives });
    /** What David takes on to the next level. */
    const leaving = () =>
      recordCarry(level.number, { lives: sim.strikesLeft, bread: breadHeld, sword: sim.sword, followers: sim.joined, companies: sim.companies });
    const finished: ChaseSim[] = [];
    /** The whole run so far, for the end cards. */
    const summary = (): RunSummary => {
      const all = [...finished, ...(finished.includes(sim) ? [] : [sim])];
      return {
        correct: all.reduce((n, x) => n + x.correct, 0) + sceneResults.filter((w) => w.state === 'right').length,
        answered: all.reduce((n, x) => n + x.answered, 0) + sceneResults.length,
        hits: all.reduce((n, x) => n + x.hits, 0),
        progress: overall(),
        waystones: [...(all[0]?.waystones ?? []), ...sceneResults, ...all.slice(1).flatMap((x) => x.waystones)],
      };
    };
    const overall = () => (program ? SEGS[segIndex].routeFrom + (SEGS[segIndex].routeTo - SEGS[segIndex].routeFrom) * sim.progress : sim.progress);
    const publish = () => {
      simRef.current = sim;
      // Automated playtests set this flag before load to read the simulation.
      const w = window as unknown as { __VAYIKRA_TEST__?: boolean; __dvsSim?: ChaseSim; __dvsSeg?: number };
      if (w.__VAYIKRA_TEST__) {
        w.__dvsSim = sim;
        w.__dvsSeg = segIndex;
      }
    };
    publish();
    renderer.resize();

    // Cutscenes (level 2 and on)
    let scene: Cutscene | null = null;
    let sceneT = 0;
    let sceneFired = new Set<number>();
    let afterScene = () => setStage('play');
    let wiselyT = 0;
    let creditsOn = false;
    let giftT = 0;
    // A scene that runs straight on into the chase does not end in black: its closing fade and
    // letterbox are let go in its last moments and it dissolves into play (Renderer.snapshot).
    let ghost: { scene: Cutscene; t: number; left: number; secs: number } | null = null;
    let leadShown = 0;
    /** A footfall each time a foot comes down (the run cycle plants one every half turn). */
    const stepper = (heavy: boolean) => {
      let last = NaN;
      return (phase: number, loud: number) => {
        const n = Math.floor(phase / Math.PI);
        if (n !== last && !Number.isNaN(last) && Math.abs(n - last) < 3) audioRef.current?.footstep(loud, heavy);
        last = n;
      };
    };
    const stepDavid = stepper(false);
    const stepPursuer = stepper(true);
    // The level's opening scene has the level's tune; every later scene its scene tune.
    let openingScene = program && runId === 0;
    lateMusic.current = false;
    const startScene = (c: Cutscene, then: () => void, intoPlay = false) => {
      // Every scene after the opening is the level's second half (level 7's music changes there)
      if (!openingScene) lateMusic.current = true;
      // Level 7's middle scene is where its epic music begins (the level tune, not a quiet one)
      const epic = !openingScene && level.number === 7;
      audioRef.current?.setMusic(level.number, openingScene || epic ? 'level' : 'scene', openingScene || epic, lateMusic.current);
      openingScene = false;
      // A scene that asks questions (or a choice) keeps the lives and men on screen: a wrong
      // answer there costs a life or a man
      const asks = c.cues.some((cue) => cue.ask);
      // (After this setup has run: the opening scene starts before the HUD helpers exist)
      queueMicrotask(() => pushHud({ sceneQs: asks, strikesLeft: sim.strikesLeft, followers: sim.joined }));
      if (intoPlay) {
        // A scene that ends on the chase's own road hands over as it is (play picks David up where
        // it leaves him); any other runs on into the chase. Either way it goes on being drawn over
        // the start of play for a moment, fading, everything still moving, under the letterbox.
        const onRoad = !!c.runsIn;
        const tail = onRoad ? runOn(c, () => sim.tuning.baseSpeed) : runOff(c, () => sim.tuning.baseSpeed);
        const done = then;
        then = () => {
          ghost = { scene: tail, t: sceneT, left: 1, secs: onRoad ? 0.35 : GHOST_SECONDS };
          done();
        };
        c = tail;
      }
      scene = c;
      sceneT = 0;
      sceneFired = new Set();
      afterScene = then;
      audioRef.current?.preload([], c.lines);
      setStage('scene');
    };
    // Any scene of this level, directly: for administrators (the pause menu) and automated playtests.
    {
      const tw = window as unknown as { __VAYIKRA_TEST__?: boolean; __dvsScene?: (name: SceneName) => void };
      const jump = (name: SceneName, after?: () => void) => {
        // As if the last road had just been run (the camera where play would have left it)
        const endL = prog?.segments[prog.segments.length - 1]?.tuning.length ?? 0;
        const h = { lead: sim.lead, runPhase: 0, camX: endL - renderer.view.span * 0.4 };
        const c =
          name === 'intro' ? prog?.intro(sim) : name === 'credits' ? creditsScene() : name === 'between' && prog?.between ? prog.between(sim, h).scene : name === 'ending' ? prog?.ending(sim, h) : undefined;
        if (c) startScene(c, after ?? (() => setStage('complete')));
      };
      jumpRef.current = (name) => jump(name, () => setStage('paused'));
      if (tw.__VAYIKRA_TEST__) tw.__dvsScene = (name) => jump(name);
      // ...or jump to near the end of the scene that is playing (to see how it hands over to play)
      (window as unknown as { __dvsSceneEnd?: (left: number, at?: number) => void }).__dvsSceneEnd = (left, at) => {
        if (!tw.__VAYIKRA_TEST__ || !scene || sceneAsk || sceneDecide) return;
        sceneT = at !== undefined ? at : Math.max(0, scene.duration - left);
        scene.cues.forEach((c, i) => {
          if (c.at < sceneT && !sceneFired.has(i)) {
            sceneFired.add(i);
            if (c.keep) c.run(api);
          }
        });
      };
    }
    if (program && runId === 0) {
      const opening = prog.intro(sim);
      startScene(
        opening,
        () => {
          sim.leadIn(LEAD_X);
          setStage('play');
        },
        true,
      );
    }

    let introT = runId === 0 && withIntro ? 0 : INTRO_DURATION;
    let endT = 0;
    let endCam = 0;
    let capT = 0;
    let capCam = 0;
    let speechT = 0;
    const audio = () => audioRef.current;
    /** Speak a line and caption it for about as long as it takes to say. */
    const speak = (line: Line, interrupt = false, keep = false) => {
      audio()?.say(line, interrupt, keep);
      pushHud({ speech: line });
      // As long as the recording lasts (estimated from the words if it has none).
      const secs = line.key ? lineAudioSeconds(line.key) : 0;
      speechT = Math.max(2.4, secs > 0 ? secs + 1.2 : line.text.split(' ').length * 0.42 + 1);
    };
    /** Fire `fn` once when `clock` passes `at`. */
    const fired = new Set<string>();
    const cue = (key: string, clock: number, at: number, fn: () => void) => {
      if (clock >= at && !fired.has(key)) {
        fired.add(key);
        fn();
      }
    };
    let feedbackT = 0;
    let briefT = 0;
    /** Seconds the chase stays held while the narrator speaks to the player. */
    let holdT = 0;
    let toastT = 0;
    let hudTick = 0;
    let t = 0;
    let lastDraw = performance.now();
    const passedMarks = new Set<string>([marks[0].id]);
    let local: Partial<Hud> = {};
    const pushHud = (patch: Partial<Hud>) => {
      local = { ...local, ...patch };
    };

    answerRef.current = (i: number) => (sceneAsk ? answerScene(i) : sim.answer(i));
    // The showbread, carried from Nob until the player chooses to eat it.
    let breadHeld = carry.bread;
    pushHud({ bread: breadHeld });
    // The power-ups can be used at any time in play, even while a question is open.
    decoyRef.current = () => {
      if (stageRef.current !== 'play') return;
      const asking = !!sim.activeWaystone;
      if (sim.decoy()) {
        if (asking) {
          // That question is skipped: the card goes and its reading stops
          audio()?.stopSpeech();
          pushHud({ question: null, feedback: null, speech: null });
        }
        pushHud({ toast: null, companies: sim.companies });
        audio()?.soldiers();
      }
    };
    breadRef.current = () => {
      if (!breadHeld || stageRef.current !== 'play') return;
      breadHeld = false;
      sim.addLife();
      renderer.sparks(sim.x, 30, '#f2c46b');
      renderer.bless();
      audio()?.arrival();
      audio()?.chime();
      // A life at once; David's cry only when it would not talk over a question being read
      if (!sim.activeWaystone) speak(voiceLine('l2_showbread')!, true, true);
      pushHud({ bread: false, strikesLeft: sim.strikesLeft });
    };
    skipRef.current = () => {
      if (!scene || sceneAsk || sceneDecide) return;
      audioRef.current?.stopSpeech();
      // Skip ahead, but never past a question the scene asks.
      const nextAsk = scene.cues.findIndex((c, i) => c.ask && !sceneFired.has(i));
      // Cues that change play (a gift) still happen when skipped past.
      const pass = (c: Cutscene['cues'][number], i: number) => {
        if (sceneFired.has(i)) return;
        sceneFired.add(i);
        if (c.keep) c.run(api);
      };
      if (nextAsk >= 0) {
        scene.cues.forEach((c, i) => {
          if (c.at < scene!.cues[nextAsk].at) pass(c, i);
        });
        sceneT = scene.cues[nextAsk].at;
        return;
      }
      scene.cues.forEach((c, i) => pass(c, i));
      sceneT = scene.duration;
    };
    // A question asked inside a scene (the ephod): the scene waits for the answer.
    let sceneAsk: { w: Waystone; left: number; total: number; done: (correct: boolean) => void } | null = null;
    let sceneAsked = 0;
    // A choice inside a scene (level 6: strike Saul, or cut his robe): the scene waits, with no clock.
    let sceneDecide: ((strike: boolean) => void) | null = null;
    decideRef.current = (strike: boolean) => {
      if (!sceneDecide) return;
      const done = sceneDecide;
      sceneDecide = null;
      pushHud({ decision: null });
      audio()?.stopSpeech();
      done(strike);
    };
    const askInScene = (done: (correct: boolean) => void, kind: 'ephod' | 'cave' | 'camp' = 'ephod') => {
      const q = questions[SEGS[0].count + sceneAsked];
      const index = SEGS[0].count + sceneAsked;
      sceneAsked++;
      if (!q) return done(false);
      const w: Waystone = { index, x: 0, question: q, state: 'active', picked: null, kind };
      const total = QUESTION_SECONDS + questionAudioSeconds(q.id);
      sceneAsk = { w, left: total, total, done };
      const tw = window as unknown as { __VAYIKRA_TEST__?: boolean; __dvsSceneAnswer?: number };
      if (tw.__VAYIKRA_TEST__) tw.__dvsSceneAnswer = q.answer;
      pushHud({ question: w, feedback: null, speech: null, questionOffset: 0 });
      audio()?.readQuestion(q);
    };
    const answerScene = (picked: number | null) => {
      if (!sceneAsk) return;
      const a = sceneAsk;
      sceneAsk = null;
      const correct = picked !== null && picked === a.w.question.answer;
      a.w.state = correct ? 'right' : 'wrong';
      a.w.picked = picked;
      sceneResults.push(a.w);
      audio()?.stopSpeech();
      const q = a.w.question;
      track('QUESTION_ANSWERED', {
        game_id: 'david-vs-saul',
        level: level.number,
        content_type: 'question',
        content_id: q.id,
        metadata: { correct, timed_out: picked === null, difficulty: q.difficulty, in_scene: true },
      });
      // In the cave (level 6) a wrong answer is a sound in the dark: one life lost, never the last.
      if (!correct && (a.w.kind === 'cave' || a.w.kind === 'camp')) sim.loseLife(1);
      pushHud({ question: null, strikesLeft: sim.strikesLeft, feedback: { correct, timedOut: picked === null, answer: q.options[q.answer] ?? '', kind: a.w.kind } });
      feedbackT = 3.6;
      a.done(correct);
    };
    const sceneResults: Waystone[] = [];
    const api: CueApi = {
      say: (key, interrupt) => {
        const l = voiceLine(key);
        if (l) speak(l, interrupt);
      },
      sfx: (name) => {
        const a = audio();
        if (!a) return;
        if (name === 'windup') a.saulWindup();
        else if (name === 'throw') a.saulThrow();
        else if (name === 'spearMiss') a.spearMiss();
        else if (name === 'soldiers') a.soldiers();
        else if (name === 'bowstring') a.bowstring();
        else if (name === 'arrival') a.arrival();
        else if (name === 'fall' || name === 'thud') a.fall();
        else if (name === 'unsheathe') a.unsheathe();
        else if (name === 'spy') a.spy();
        else if (name === 'arrows') {
          a.bowstring();
          window.setTimeout(() => a.spearMiss(), 450);
        } else if (name === 'chime') a.chime();
        else if (name === 'giftBread' || name === 'giftSword') {
          a.chime();
          pushHud({ gift: name === 'giftBread' ? 'bread' : 'sword' });
          giftT = 3.4;
        }
      },
      shake: (px) => (renderer.shake = px),
      ask: (done, kind) => askInScene(done, kind),
      decide: (done, choice) => {
        sceneDecide = done;
        pushHud({ decision: choice ?? ROBE_CHOICE, speech: null });
        const tw = window as unknown as { __VAYIKRA_TEST__?: boolean; __dvsDecide?: (strike: boolean) => void };
        if (tw.__VAYIKRA_TEST__) tw.__dvsDecide = (strike) => decideRef.current(strike);
      },
      grant: (gift) => {
        // Courage (level 5) and mercy (level 6): one life more. Saul's jug of water (level 7): every life back.
        if (gift === 'water') {
          while (sim.strikesLeft < sim.tuning.strikes) sim.addLife();
        } else sim.addLife();
        audio()?.chime();
        pushHud({ gift, strikesLeft: sim.strikesLeft });
        giftT = 4.2;
      },
    };
    // Fetch this run's voice files while the intro plays.
    const lineKeys = [
      VOICE_LINES.song,
      VOICE_LINES.narratorAngry,
      VOICE_LINES.saulThrow,
      VOICE_LINES.davidCaught,
      VOICE_LINES.samuel,
      VOICE_LINES.narratorNaioth,
      VOICE_LINES.narratorWisely,
      VOICE_LINES.narratorWiselyAgain,
    ].map((l): string => l.key);
    if (program) lineKeys.push(...prog.preload, ...SEGS.map((sg) => sg.brief).filter((b): b is string => !!b));
    else lineKeys.push('brief_l1');
    audioRef.current?.preload(
      sim.waystones.map((w) => w.question.id),
      lineKeys,
    );
    audioRef.current?.preloadSfx();

    // The question clock ticks once the reading is done, faster as the 20 seconds run down.
    let tickIn = 0;
    const clock = (left: number, dt: number) => {
      if (left <= 0 || left > QUESTION_SECONDS) {
        tickIn = 0;
        return;
      }
      const frac = left / QUESTION_SECONDS;
      tickIn -= dt;
      if (tickIn <= 0) {
        audio()?.tick(1 - frac);
        tickIn = 0.18 + 0.82 * frac;
      }
    };

    const update = (dt: number) => {
      t += dt;
      const st = stageRef.current;
      if (st === 'paused') return;

      if (speechT > 0) {
        speechT -= dt;
        if (speechT <= 0) pushHud({ speech: null });
      }
      if (giftT > 0) {
        giftT -= dt;
        if (giftT <= 0) pushHud({ gift: null });
      }

      if (st === 'scene' && scene) {
        if (feedbackT > 0) {
          feedbackT -= dt;
          if (feedbackT <= 0) pushHud({ feedback: null });
        }
        if (sceneDecide) return; // the scene holds while the choice is open
        if (sceneAsk) {
          // The scene holds while the question is open.
          sceneAsk.left -= dt;
          clock(sceneAsk.left, dt);
          pushHud({ questionTime: Math.max(0, Math.min(1, sceneAsk.left / QUESTION_SECONDS)) });
          if (sceneAsk.left <= 0) answerScene(null);
          return;
        }
        sceneT += dt;
        scene.cues.forEach((c, i) => {
          if (!sceneFired.has(i) && sceneT >= c.at) {
            sceneFired.add(i);
            c.run(api);
          }
        });
        if (sceneT >= scene.duration) {
          const next = afterScene;
          scene = null;
          pushHud({ sceneTitle: null, sceneNote: null });
          next();
        }
        return;
      }

      if (program && st === 'wisely') {
        wiselyT += dt;
        cue('narrator-wisely', wiselyT, WISELY.voice, () => audio()?.say(level.number > 1 ? VOICE_LINES.narratorWiselyAgain : VOICE_LINES.narratorWisely, true));
        if (wiselyT >= WISELY.card) {
          // After the last level: "Thank you for playing", then the finale card
          if (!getEscapeLevel(level.number + 1)) {
            if (!creditsOn) {
              creditsOn = true;
              stageRef.current = 'scene';
              startScene(creditsScene(), () => setStage('complete'));
            }
          } else setStage('complete');
        }
        return;
      }

      if (st === 'intro') {
        introT += dt;
        cue('song', introT, 1.6, () => {
          audio()?.timbrels(6.4);
          audio()?.say(VOICE_LINES.song, true);
        });
        // The narrator, then Saul as he draws back the spear (1 Samuel 18:11).
        cue('angry', introT, 6.0, () => audio()?.say(VOICE_LINES.narratorAngry, true));
        cue('saul-speaks', introT, INTRO.saulSpeaks, () => speak(VOICE_LINES.saulThrow));
        cue('intro-windup', introT, INTRO.windup[0] + 0.6, () => audio()?.saulWindup());
        cue('intro-throw', introT, INTRO.release, () => audio()?.saulThrow());
        cue('intro-hit', introT, introSpearHit(renderer.view), () => {
          audio()?.spearMiss();
          renderer.shake = 6;
        });
        if (introT >= INTRO_DURATION) setStage('play');
        return;
      }

      if (st === 'capture') {
        capT += dt;
        cue('grab', capT, 0.25, () => audio()?.saulCaptures());
        cue('fall', capT, CAPTURE.fall, () => {
          renderer.shake = 14;
          renderer.dust(sim.x + 30, 10);
        });
        cue('david-cry', capT, 0.35, () => audio()?.davidCaught());
        cue('david-line', capT, 2.6, () => speak(VOICE_LINES.davidCaught));
        if (capT >= CAPTURE.card) setStage('caught');
        return;
      }

      if (st === 'play') {
        // The narrator tells the player what is happening as each chase begins; the first question waits for it.
        // While it is said, everyone keeps running but the road ahead moves on with David: the route bar
        // stops and no question comes until a few seconds after the narrator has finished.
        const brief = program ? SEGS[segIndex].brief : 'brief_l1';
        if (brief && !heardBriefs.has(brief)) {
          briefT += dt;
          holdT = Math.max(holdT, 0.2);
          if (briefT > 0.7) {
            heardBriefs.add(brief);
            const l = voiceLine(brief);
            if (l) speak(l, false, true);
            // The questions wait a moment after the narrator has finished (with the run to the
            // first waystone, about five seconds in all)
            holdT = Math.max(holdT, (l?.key ? lineAudioSeconds(l.key) : 3) + 1.6);
          }
        }
        if (holdT > 0) holdT -= dt;
        sim.holding = holdT > 0 && !sim.activeWaystone;
        sim.update(dt);
        clock(sim.activeWaystone ? sim.questionLeft : 0, dt);
        for (const e of sim.drainEvents()) {
          if (e.type === 'jump') {
            renderer.dust(sim.x, 4);
            audio()?.davidJump();
          }
          if (e.type === 'land') renderer.dust(sim.x, 6);
          if (e.type === 'windup') audio()?.saulWindup();
          if (e.type === 'throw') {
            audio()?.saulThrow();
          }
          if (e.type === 'hit') {
            renderer.sparks(sim.x + 6, 28, '#f0a07c');
            renderer.shake = 12;
            audio()?.davidHit();
            // Saul closes in (his steps), unless this was the last miss.
            if (sim.strikesLeft > 0) window.setTimeout(() => audio()?.saulCloser(), 350);
          }
          if (e.type === 'dodge') {
            renderer.sparks(sim.x + 30, 12, '#a8e6f3');
            audio()?.spearMiss();
          }
          if (e.type === 'shoot') audio()?.bowstring();
          if (e.type === 'deflect') {
            // The spear breaks (drawn by the renderer from sim.broken), with a crack
            renderer.shake = 4;
            audio()?.spearMiss();
          }
          if (e.type === 'joined') renderer.dust(sim.x - FOLLOWER_START, 4);
          if (e.type === 'lost') {
            renderer.shake = 6;
            audio()?.fall();
          }
          if (e.type === 'strike') {
            renderer.sparks(sim.x + 18, 26, e.sword ? '#eaf4f8' : '#a8e6f3');
            renderer.shake = e.sword ? 8 : 3;
            if (e.sword) audio()?.spearMiss();
          }
          if (e.type === 'question') {
            // David's cry over the showbread is heard out before the narrator reads.
            const wait = audio()?.busyFor() ?? 0;
            pushHud({ question: e.waystone, feedback: null, ...(wait > 0 ? {} : { speech: null }) });
            if (wait <= 0) speechT = 0;
            audio()?.readQuestion(e.waystone.question);
            // Time spent listening does not count against the player.
            sim.extendQuestion(questionAudioSeconds(e.waystone.question.id) + wait);
          }
          if (e.type === 'answer') {
            audio()?.stopSpeech();
            const q = e.waystone.question;
            track('QUESTION_ANSWERED', {
              game_id: 'david-vs-saul',
              level: level.number,
              content_type: 'question',
              content_id: q.id,
              metadata: { correct: e.correct, timed_out: e.timedOut, difficulty: q.difficulty },
            });
            pushHud({
              question: null,
              feedback: {
                correct: e.correct,
                timedOut: e.timedOut,
                answer: q.options[q.answer] ?? '',
                kind: e.waystone.kind,
                archer: sim.archer,
                // A wrong answer with men in the line: the rearmost takes the spear.
                shield: !e.correct && sim.joined > 0,
                // (a raid's outcome shows the same way)
                recruit: e.correct && sim.recruits,
              },
            });
            feedbackT = 3.6;
            if (e.correct) renderer.sparks(e.waystone.x, 30, '#a8e6f3');
          }
          if (e.type === 'caught') {
            capT = 0;
            capCam = renderer.view.camX;
            pushHud({ question: null, feedback: null, toast: null });
            setResult(summary());
            setStage('capture');
          }
          if (e.type === 'finish' && program) {
            // Scenes take the road's end as `tuning.length`: road run while the narrator spoke is taken off
            // The scenes place David at the end of the road as laid out; the chase may have run on
            // further (while holding for the narrator) or ended sooner (a shortened road)
            const handover = { lead: sim.lead, runPhase: sim.runPhase, camX: renderer.view.camX - (sim.endX - SEGS[segIndex].tuning.length) };
            finished.push(sim);
            pushHud({ question: null, feedback: null, toast: null });
            if (segIndex === 0 && prog.between) {
              const { scene: between, next } = prog.between(sim, handover);
              const done = sim;
              startScene(
                between,
                () => {
                segIndex = 1;
                briefT = 0;
                const n = next();
                sim = makeSegment(1, { sword: done.sword, followers: done.joined, companies: done.companies, band: done.band ?? undefined, ...n });
                breadHeld = breadHeld || !!n.bread;
                pushHud({ bread: breadHeld });
                publish();
                audioRef.current?.preload(sim.waystones.map((w) => w.question.id), []);
                marks.forEach((m) => m.at <= SEGS[1].routeFrom && passedMarks.add(m.id));
                sim.leadIn(LEAD_X);
                setStage('play');
                },
                true,
              );
            } else {
              leaving();
              startScene(prog.ending(sim, handover), () => {
                // What the closing scene gave or took (level 6: the cave, mercy) carries on too.
                leaving();
                setResult(summary());
                wiselyT = 0;
                setStage('wisely');
              });
            }
          } else if (e.type === 'finish') {
            leaving();
            endT = 0;
            endCam = renderer.view.camX;
            setResult(summary());
            setStage('ending');
          }
        }
        if (feedbackT > 0) {
          feedbackT -= dt;
          if (feedbackT <= 0) pushHud({ feedback: null });
        }
        // Place names as David nears them, shown on screen (not read aloud) before the light on
        // the route reaches the place: at a moment when no question or spear is in the way, or
        // else just in time.
        const clear =
          !sim.activeWaystone && !sim.javelins.some((j) => !j.stuck) && feedbackT <= 0.6 && sim.secondsToNextQuestion > 3.4;
        const ov = overall();
        const span = program ? SEGS[segIndex].routeTo - SEGS[segIndex].routeFrom : 1;
        const routeRate = Math.max(1e-6, (span * sim.speed) / sim.tuning.length); // route per second at full pace
        for (const m of marks) {
          if (passedMarks.has(m.id)) continue;
          if (program && m.at > SEGS[segIndex].routeTo + 1e-6) continue; // further on, in a later part of the level
          // The name shows a couple of seconds before the light reaches the place
          const need = 1.5;
          const secsTo = (m.at - ov) / routeRate;
          const early = secsTo <= need + 1.5 && clear;
          const lastMoment = secsTo <= need;
          if (early || lastMoment) {
            passedMarks.add(m.id);
            pushHud({ toast: m.name });
            toastT = 2.8;
            // Shown on screen only; not read aloud.
          }
        }
        if (toastT > 0) {
          toastT -= dt;
          if (toastT <= 0) pushHud({ toast: null });
        }
        return;
      }

      if (st === 'ending' || st === 'wisely') {
        endT += dt;
        cue('arrive', endT, 1.3, () => audio()?.arrival());
        cue('samuel', endT, ENDING.samuel, () => speak(VOICE_LINES.samuel, true));
        cue('saul-falls', endT, ENDING.saulKneel - 0.2, () => audio()?.saulFails());
        // The narrator reads the closing captions.
        cue('narrator-naioth', endT, ENDING.caption + 0.2, () => audio()?.say(VOICE_LINES.narratorNaioth));
        cue('narrator-wisely', endT, ENDING.wiselyVoice, () => audio()?.say(VOICE_LINES.narratorWisely, true));
        if (st === 'ending' && endT >= ENDING.wisely) setStage('wisely');
        if (endT >= ENDING.card) setStage('complete');
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastDraw) / 1000);
      lastDraw = now;
      const st = stageRef.current;
      const time = now / 1000;
      renderer.resetFigures();

      if (st === 'scene' && scene) {
        const f = scene.frame(sceneT, renderer.view);
        drawScene(renderer, f, time, dt);
        // David's footfalls when he runs in a scene
        const runner = f.actors.find((a) => a.spec.kind === 'david' && a.spec.pose === 'run' && !(a.h ?? 0));
        if (runner && !sceneAsk && !sceneDecide) stepDavid(runner.spec.phase ?? 0, 0.55);
        pushHud({ sceneTitle: f.title ?? null, sceneNote: f.note ?? null });
      } else if (program && (st === 'wisely' || st === 'complete' || (st === 'scene' && !scene))) {
        drawScene(renderer, { camX: 0, backdrop: { kind: 'black' }, props: [], actors: [], letterbox: 1, fade: 0 }, time, dt);
      } else if (st === 'intro') {
        const f = introFrame(introT, renderer.view, level.tuning.startLead, level.tuning.baseSpeed);
        renderer.setCamera(f.camX);
        renderer.begin();
        renderer.drawBackground(time);
        renderer.drawGround();
        renderer.drawPalace(f.palace.x, f.palace.w, 'saul', time);
        renderer.drawHouseWall(f.wall.x, f.wall.w, f.wall.top);
        for (const a of f.actors) renderer.figure(a.x, 0, a.spec);
        if (f.harp) renderer.drawHarp(f.harp.x, f.harp.h, f.harp.rot);
        if (f.spear) renderer.drawJavelin(f.spear.x, f.spear.h, f.spear.stuck, { rot: f.spear.rot });
        renderer.drawForeground();
        renderer.vignette();
        renderer.letterbox(f.letterbox);
        renderer.wash('#000', f.fade);
        pushHud({ introLine: f.line, hudIn: f.hudIn });
      } else if (st === 'ending' || st === 'wisely' || (st === 'complete' && endT > 0)) {
        drawEnding(renderer, sim, endT, endCam, time, dt);
        pushHud({ endingCaption: endT > ENDING.caption && endT < ENDING.captionEnd });
      } else if (st === 'capture' || (st === 'caught' && capT > 0)) {
        drawCapture(renderer, sim, capT, capCam, time, dt);
        pushHud({ captureCaption: capT > CAPTURE.caption });
      } else {
        renderer.drawChase(sim, time, st === 'paused' ? 0 : dt * sim.timeScale);
        // Running in from the scene before: still letterboxed, the HUD not yet shown
        const lead = sim.leadLeft(LEAD_X);
        if (lead > 0) renderer.letterbox(lead * lead * (3 - 2 * lead));
        if (Math.abs(lead - leadShown) > 0.04 || (lead === 0 && leadShown !== 0)) {
          leadShown = lead;
          pushHud({ runIn: lead });
        }
        // Footfalls: David's at each plant of a foot, and his pursuer's, louder the closer he is
        if (st === 'play' && sim.onGround && sim.stumble <= 0) {
          stepDavid(sim.runPhase, 0.7);
          const near = Math.max(0, Math.min(1, 1 - (sim.lead - 30) / 260));
          if (sim.tuning.pursuer !== 'none') stepPursuer(sim.runPhase * 1.02 + 1.3, 0.15 + 0.55 * near);
        }
      }

      if (ghost) {
        // The scene that has just ended, still running on, fading out over the chase
        if (st === 'play' || st === 'paused') {
          if (st === 'play') {
            ghost.t += dt;
            ghost.left -= dt / ghost.secs;
          }
          const tw = renderer.twin();
          tw.resetFigures();
          drawScene(tw, ghost.scene.frame(ghost.t, tw.view), time, st === 'play' ? dt : 0);
          const a = Math.max(0, ghost.left);
          renderer.overlay(tw.element, a * a * (3 - 2 * a));
        }
        if (ghost.left <= 0 || (st !== 'play' && st !== 'paused')) ghost = null;
      }
      fitSpeech(speechRef.current, canvas, renderer.figs);
      const ws = sim.activeWaystone;

      hudTick += dt;
      if (hudTick > 0.08) {
        hudTick = 0;
        const snapshot = local;
        local = {};
        setHud((h) => ({
          ...h,
          ...snapshot,
          progress: overall(),
          lead: sim.lead,
          maxLead: sim.maxLead,
          strikesLeft: sim.strikesLeft,
          ...(sceneAsk ? {} : { questionOffset: program ? segStart(segIndex) : 0 }),
          questionTotal: program ? SEGS[0].count + sceneQs + secondCount : level.questionCount,
          band: sim.band,
          companies: sim.companies,
          pursuer: sim.tuning.pursuer ?? 'saul',
          sword: sim.sword,
          followers: sim.joined,
          recruits: sim.recruits,
          ...(sceneAsk ? {} : { questionTime: ws ? Math.max(0, Math.min(1, sim.questionLeft / QUESTION_SECONDS)) : 1 }),
        }));
      }
    };

    const loop = new GameLoop(update, render);
    const onResize = () => renderer.resize();
    const ro = new ResizeObserver(() => onResize());
    ro.observe(canvas);
    loop.start();
    return () => {
      loop.stop();
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId, level]);

  // Answer keys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((stageRef.current === 'play' || stageRef.current === 'scene') && hud.question) {
        const map: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (e.code === 'KeyB') breadRef.current();
        if (e.code in map && map[e.code] < hud.question.question.options.length) answerRef.current(map[e.code]);
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (stageRef.current === 'play') setStage('paused');
        else if (stageRef.current === 'paused') setStage('play');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.question]);

  const restart = useCallback(() => {
    setResult(null);
    audioRef.current?.stopSpeech();
    lateMusic.current = false;
    setHud((h) => ({
      ...h,
      question: null,
      feedback: null,
      toast: null,
      endingCaption: false,
      captureCaption: false,
      speech: null,
      hudIn: 1,
    }));
    setStage('play');
    setRunId((r) => r + 1);
  }, []);

  const skipIntro = () => {
    audioRef.current?.stopSpeech();
    setStage('play');
  };

  // Progress on this device (shown on the profile page)
  useEffect(() => {
    if (stage === 'complete' && result) recordLevel(level.number, result.correct, result.waystones.length);
  }, [stage, result, level.number]);

  // Analytics: each attempt at the level, from start (a retry starts a new one) to escape or capture.
  const levelRun = useLevelRun('david-vs-saul', level.number);
  useEffect(() => {
    levelRun.start({ difficulty: getDifficulty(), retry: runId > 0 });
    if (level.number === 1 && runId === 0) track('GAME_STARTED', { game_id: 'david-vs-saul' });
  }, [runId, levelRun, level.number]);
  useEffect(() => {
    if (stage === 'capture') levelRun.finish(false, { reason: 'caught', score: result?.correct ?? 0, answered: result?.answered ?? 0, difficulty: getDifficulty() });
    if (stage === 'complete' && result) {
      levelRun.finish(true, { score: result.correct, of: result.waystones.length, difficulty: getDifficulty() });
      if (level.number === getEscapeLevels().length) track('GAME_COMPLETED', { game_id: 'david-vs-saul', level: level.number });
    }
  }, [stage, result, levelRun, level.number]);

  // Reduced motion: skip the cinematic
  useEffect(() => {
    if (reduced && stage === 'intro') setStage('play');
  }, [reduced, stage]);

  const leadPct = Math.max(0, Math.min(1, (hud.lead - 14) / (hud.maxLead - 14)));
  // Changing difficulty starts a fresh run with the new questions.
  const changeDifficulty = () => restart();
  const q = hud.question?.question;
  // In play the lives, men and power-ups stay on screen even while a question is open (the
  // power-ups can be used then); in a scene that asks questions, the lives and men are shown
  const playing = stage === 'play' || stage === 'paused';
  const sceneHud = stage === 'scene' && hud.sceneQs;
  const showMen = (playing || sceneHud) && (hud.recruits || hud.followers > 0);
  const sideItems = playing
    ? [showMen, hud.band !== null, hud.bread && stage === 'play', hud.companies > 0 && hud.pursuer !== 'none' && stage === 'play'].filter(Boolean).length
    : sceneHud
      ? [showMen].filter(Boolean).length
      : 0;
  void q;

  return (
    <div className={s.root}>
      <div ref={surfaceRef} className={s.surface}>
        <canvas ref={canvasRef} className={s.canvas} aria-label="David and Saul game view" />
      </div>

      {/* Top HUD */}
      <div
        className={s.top}
        style={{ opacity: stage === 'intro' ? hud.hudIn : ['scene', 'ending', 'wisely', 'complete', 'capture'].includes(stage) ? 0 : 1 - hud.runIn }}
      >
        <button className={s.iconBtn} onClick={() => navigate(EXIT)} aria-label="Exit game">
          <Icon name="close" size={18} />
        </button>
        <div className={s.route} aria-label={`Progress ${Math.round(hud.progress * 100)} percent`}>
          <div className={s.routeLine}>
            <span className={s.routeFill} style={{ width: `${hud.progress * 100}%` }} />
            {marks.map((m) => (
              <span key={m.id} className={s.routeTick} style={{ left: `${m.at * 100}%` }} />
            ))}
            <span className={s.routeDavid} style={{ left: `${hud.progress * 100}%` }} />
          </div>
          <div className={s.routeNames}>
            {marks.map((m) => (
              <span
                key={m.id}
                style={{ left: `${m.at * 100}%` }}
                className={m.at >= 1 ? s.routeEnd : m.at <= 0 ? s.routeStart : s.routeMid}
              >
                {m.name}
              </span>
            ))}
          </div>
        </div>
        <button
          className={s.iconBtn}
          onClick={() => setStage(stage === 'paused' ? 'play' : 'paused')}
          aria-label={stage === 'paused' ? 'Resume' : 'Pause'}
          disabled={stage !== 'play' && stage !== 'paused'}
        >
          {stage === 'paused' ? <Icon name="arrow" size={18} /> : <span className={s.pauseGlyph} />}
        </button>
      </div>

      {/* Sound (not over the end-of-level page) */}
      {stage !== 'complete' && (
        <button
          className={s.soundBtn}
          onClick={toggleSound}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
          aria-pressed={soundOn}
        >
          <SoundIcon on={soundOn} />
        </button>
      )}

      {/* Spoken line, captioned */}
      {hud.speech && !['complete', 'caught', 'paused'].includes(stage) && !sameWords(hud.speech.text, hud.sceneTitle) && (
        <div
          key={hud.speech.text}
          ref={speechRef}
          data-top={sideItems === 1 ? 150 : sideItems > 1 ? 196 : 118}
          className={`${s.speech} ${hud.speech.who === 'narrator' ? '' : s.speechChar}`}
          style={hud.speech.who === 'narrator' ? undefined : ({ '--tone': toneOf(SPEAKER_KIND[hud.speech.who]) } as CSSProperties)}
          aria-live="polite"
        >
          <span className={s.speechWho}>{SPEAKER[hud.speech.who]}</span>
          <p className={s.speechText}>“{hud.speech.text}”</p>
          {hud.speech.ref ? (
            <span className={`${s.subRef} mono`}>{hud.speech.ref}</span>
          ) : (
            <span className={`${s.subRef} mono`}>Dramatised</span>
          )}
        </div>
      )}

      {/* Pursuit meter */}
      {(playing || sceneHud) && (
        <div className={s.pursuit} aria-label={`Distance from ${PURSUER_NAME[hud.pursuer]}`}>
          {/* No one chasing (raids, the border posts, a scene): only the lives */}
          {hud.pursuer !== 'none' && !sceneHud && (
            <>
              <span className="eyebrow">{PURSUER_NAME[hud.pursuer]}</span>
              <div className={s.pursuitTrack}>
                <span className={s.pursuitFill} style={{ width: `${(1 - leadPct) * 100}%` }} />
              </div>
            </>
          )}
          {/* Lives as David's lyre: one for each wrong answer he can still survive */}
          <span className={s.lives} aria-label={`${hud.strikesLeft} ${hud.strikesLeft === 1 ? 'life' : 'lives'} left`}>
            {Array.from({ length: Math.max(level.tuning.strikes, hud.strikesLeft) }, (_, i) => (
              <Lyre key={i} on={i < hud.strikesLeft} />
            ))}
            <span className="mono">{hud.strikesLeft === 1 ? '1 life' : `${hud.strikesLeft} lives`}</span>
          </span>
        </div>
      )}

      {/* Under the misses bar: David's men, his band, and power-ups to use */}
      {sideItems > 0 && (
        <div className={s.side}>
          {showMen && (
            <div className={`${s.men} mono`} aria-label={`${hud.followers} men with David`}>
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className={i < hud.followers ? s.manOn : s.manOff} />
              ))}
              <span>
                {hud.followers} {hud.followers === 1 ? 'man' : 'men'} with David
              </span>
            </div>
          )}
          {hud.band !== null && (
            <div className={`${s.band} mono`}>
              <span className={s.bandTrack}>
                <span style={{ width: `${Math.min(1, (hud.band - 400) / (BAND_MAX - 400)) * 100}%` }} />
              </span>
              <span>Band of {hud.band}</span>
            </div>
          )}
          {hud.bread && stage === 'play' && (
            <button className={s.bread} onClick={() => breadRef.current()} aria-label="Eat the showbread: one more life">
              <BreadIcon />
              <span>
                Eat the showbread
                <span className={s.breadSub}>{hud.strikesLeft > level.tuning.strikes - 1 ? '+1 extra life' : '+1 life'}</span>
              </span>
            </button>
          )}
          {hud.companies > 0 && hud.pursuer !== 'none' && stage === 'play' && (
            <button className={`${s.bread} ${s.company}`} onClick={() => decoyRef.current()} aria-label="Use a ruse: men draw the pursuit off and you skip the next waystone">
              <WaystoneIcon />
              <span>
                Use a ruse · {hud.companies}
                <span className={s.breadSub}>Men draw the pursuit off: skip the next waystone</span>
              </span>
            </button>
          )}
        </div>
      )}

      {/* Cutscene titles (level 2 and on) */}
      {stage === 'scene' && (
        <>
          {hud.sceneTitle && (
            <div className={s.sceneTitle} key={hud.sceneTitle} data-hud="title">
              <span className={s.sceneTitleText}>{hud.sceneTitle}</span>
              {hud.sceneNote && <span className={`${s.sceneNote} mono`}>{hud.sceneNote}</span>}
            </div>
          )}
          {!q && !hud.decision && (
            <button className={s.skip} data-hud="bottom" onClick={() => skipRef.current()}>
              Skip
            </button>
          )}
          {hud.decision && (
            <div className={s.decision} data-hud="bottom" role="dialog" aria-label="David’s choice">
              <span className="eyebrow">David’s choice · {hud.decision.ref}</span>
              <p className={s.decisionText}>{hud.decision.text}</p>
              <div className={s.decisionOptions}>
                <button className={s.answer} onClick={() => decideRef.current(true)}>
                  {hud.decision.strike}
                </button>
                <button className={s.answer} onClick={() => decideRef.current(false)}>
                  {hud.decision.spare}
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {hud.gift && (stage === 'scene' || stage === 'play') && (
        <div className={s.gift} key={hud.gift} role="status">
          <span className="eyebrow">{hud.gift === 'bread' ? 'The showbread' : hud.gift === 'courage' ? 'Courage' : hud.gift === 'mercy' ? 'Mercy' : hud.gift === 'water' ? 'The jug of water' : 'The sword of Goliath'}</span>
          <span className={s.giftText}>
            {hud.gift === 'bread'
              ? 'Eat it during the chase for a life back, or an extra life if none was lost.'
              : hud.gift === 'courage'
                ? 'Jonathan strengthened his hand in God (1 Samuel 23:16): one life more for the chase.'
                : hud.gift === 'water'
                  ? 'Saul’s water refreshes the band (1 Samuel 26:12): every life back for the road ahead.'
                : hud.gift === 'mercy'
                  ? 'David spared the LORD’s anointed (1 Samuel 24:6): one life more, carried into the next level.'
                : 'David will strike the sentries aside with it.'}
          </span>
        </div>
      )}

      {/* Opening subtitles */}
      {stage === 'intro' && (
        <>
          <div className={s.subtitles} aria-live="polite">
            {hud.introLine === 'song1' && (
              <p key="l1" className={s.subtitle}>
                {OPENING_LINE.text[0]}
              </p>
            )}
            {hud.introLine === 'song2' && (
              <p key="l2" className={s.subtitle}>
                {OPENING_LINE.text[0]}
                <br />
                {OPENING_LINE.text[1]}
              </p>
            )}
            {hud.introLine === 'angry' && (
              <p key="l3" className={`${s.subtitle} ${s.subtitleSaul}`}>
                Saul was very angry.
              </p>
            )}
            {(hud.introLine === 'song1' || hud.introLine === 'song2') && <span className={`${s.subRef} mono`}>{OPENING_LINE.ref}</span>}
            {hud.introLine === 'angry' && <span className={`${s.subRef} mono`}>1 Samuel 18:8</span>}
          </div>
          {hud.introLine === 'title' && (
            <div className={s.introTitle}>
              <span className="eyebrow">David and Saul · The Escape</span>
              <span className={s.introPlace}>Gibeah</span>
            </div>
          )}
          <button className={s.skip} data-hud="bottom" onClick={skipIntro}>
            Skip
          </button>
          <p className={s.introNote}>{OPENING_NOTE}</p>
        </>
      )}

      {hud.toast && stage === 'play' && (
        <div className={s.toast} key={hud.toast}>
          <span className="eyebrow">Approaching</span>
          <span className={s.toastName}>{hud.toast}</span>
        </div>
      )}

      {/* Waystone question */}
      {q && (stage === 'play' || stage === 'paused' || stage === 'scene') && (
        <div className={`${s.question} ${s['q_' + q.difficulty]}`} data-hud="bottom" role="dialog" aria-label="Waystone question">
          <div className={s.qHead}>
            <div className={s.qTags}>
              <DifficultyBadge difficulty={q.difficulty} />
              <span className={`${s.qType} mono`}>{TYPE_LABEL[q.type]}</span>
              <span className={`${s.qCount} mono`}>
                {(hud.question?.index ?? 0) + 1 + hud.questionOffset}/{hud.questionTotal}
              </span>
            </div>
            <span className={s.qTimer} data-phase={hud.questionTime > 2 / 3 ? 'green' : hud.questionTime > 1 / 3 ? 'yellow' : 'red'}>
              <span style={{ width: `${hud.questionTime * 100}%` }} />
            </span>
          </div>
          <QuestionText q={q} />
          <div className={`${s.answers} ${q.type === 'true-false' ? s.answersTF : ''}`}>
            {q.options.map((a, i) => (
              <button key={a} className={s.answer} onClick={() => answerRef.current(i)}>
                {a}
              </button>
            ))}
          </div>
          <p className={s.qSaul}>
            {hud.question?.kind === 'ephod'
              ? 'Abiathar holds the ephod. Answer, and the Lord’s reply comes in time to act on it.'
              : hud.question?.kind === 'cave'
                ? 'Saul is in the cave, a few steps away. Answer, and David’s men keep still and silent in the dark.'
                : hud.question?.kind === 'post'
                  ? 'A Philistine border post bars the road to Gath. Answer, and the watchmen let David and his men pass.'
                : hud.question?.kind === 'camp'
                  ? 'The camp is asleep all around. Answer, and David and Abishai step past the sleepers without a sound.'
              : hud.question?.kind === 'hide'
                ? 'A search party is coming up the road. Answer, and David’s band climbs into the rocks above before they are seen.'
                : hud.question?.kind === 'ring'
                  ? 'Saul’s men are coming round the mountain along the road. Answer, and David climbs above the path while they pass below.'
              : hud.question?.kind === 'raid'
                ? 'Philistines are carrying off the grain. Answer and David’s men drive them off.'
                : hud.question?.kind === 'sentry'
              ? hud.sword
                ? 'A Philistine sentry bars the road. Answer and David will strike him aside with the sword.'
                : 'A Philistine sentry bars the road. Answer and David will leap past him.'
                : `${PURSUER_NAME[hud.pursuer]} ${plural(hud.pursuer) ? 'have' : 'has'} a spear raised. ${hud.recruits ? 'Answer and David will shoot it down with his bow.' : 'Answer and David will leap it.'}`}
          </p>
        </div>
      )}

      {hud.feedback && (stage === 'play' || (stage === 'scene' && (hud.feedback.kind === 'ephod' || hud.feedback.kind === 'cave' || hud.feedback.kind === 'camp'))) && !q && (
        <div className={`${s.feedback} ${hud.feedback.correct ? s.fbRight : s.fbWrong}`} data-hud="bottom" role="status">
          <span className={s.fbHead}>
            {feedbackHead(hud.feedback, hud.pursuer, hud.sword)}
          </span>
          {!hud.feedback.correct && (
            <span className={s.fbText}>
              The answer was <strong>{hud.feedback.answer}</strong>.
            </span>
          )}
        </div>
      )}

      {hud.captureCaption && stage === 'capture' && (
        <div className={`${s.endingCaption} ${s.captureCaption}`}>
          <p>{PURSUER_NAME[hud.pursuer]} {plural(hud.pursuer) ? 'have' : 'has'} caught David.</p>
        </div>
      )}

      {/* Ending caption at Naioth */}
      {hud.endingCaption && stage === 'ending' && (
        <div className={s.endingCaption}>
          <p>At Naioth, Saul’s pursuit is stopped. He too is overcome, and lies down before Samuel.</p>
          <span className="mono">1 Samuel 19:22–24</span>
        </div>
      )}

      {stage === 'wisely' && (
        <div className={s.wisely}>
          <FitLine className={s.wiselyText} max={84}>
            {level.number > 1 ? LEVEL_COMPLETE_AGAIN : LEVEL_COMPLETE_LINE}
          </FitLine>
          <span className={`${s.subRef} mono`}>{LEVEL_COMPLETE_REF}</span>
        </div>
      )}

      {stage === 'paused' && (
        <div className={s.modal}>
          <div className={s.card}>
            <span className="eyebrow">Paused</span>
            <h2 className={s.cardTitle}>{level.title}</h2>
            <div className={s.cardSection}>
              <span className="eyebrow">Questions · changing this restarts the level</span>
              <DifficultyPicker compact onChange={changeDifficulty} />
            </div>
            <div className={s.cardSection}>
              <span className="eyebrow">Volume</span>
              <VolumeSliders game="david-vs-saul" />
            </div>
            <div className={s.cardActions}>
              <button className={s.btn} onClick={() => setStage('play')}>
                Resume
              </button>
              <button className={s.btnGhost} onClick={restart}>
                Restart level
              </button>
              <button className={s.btnGhost} onClick={() => navigate(EXIT)}>
                Return to David and Saul
              </button>
            </div>
            {isAdmin && scenes.length > 0 && (
              <div className={s.cardSection}>
                <span className="eyebrow">Administrator · watch a scene</span>
                <div className={s.cardActions}>
                  {scenes.map(([name, label]) => (
                    <button key={name} className={s.btnGhost} onClick={() => jumpRef.current?.(name)}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {stage === 'caught' && result && (
        <div className={s.modal}>
          <div className={`${s.card} ${s.cardCaught}`}>
            <span className="eyebrow" style={{ color: 'var(--ember)' }}>
              Caught · {Math.round(result.progress * 100)}% of the way
            </span>
            <h2 className={s.cardTitle}>
              {PURSUER_NAME[hud.pursuer]} overtook David.
            </h2>
            <p className={s.cardText}>
              {program
                ? 'At every waystone a spear is thrown or a sentry bars the road. A right answer and David gets clear; each wrong one costs him a life.'
                : `Saul throws his spear at every waystone. A right answer and David leaps clear; each wrong one lets Saul close in, and after ${level.tuning.strikes} he has caught him.`}
            </p>
            <dl className={s.stats}>
              <div>
                <dt className="eyebrow">Right answers</dt>
                <dd className="mono">
                  {result.correct}/{result.answered}
                </dd>
              </div>
              <div>
                <dt className="eyebrow">{program ? 'Lives lost' : 'Spears taken'}</dt>
                <dd className="mono">{result.hits}</dd>
              </div>
            </dl>
            <div className={s.cardSection}>
              <span className="eyebrow">Questions for the next run</span>
              <DifficultyPicker compact />
            </div>
            <p className={s.note}>
              To go on to the next level you must finish this one. You start again with what you brought into it:{' '}
              {carryInto(level.number).lives} {carryInto(level.number).lives === 1 ? 'life' : 'lives'}
              {carryInto(level.number).bread ? ', the showbread' : ''}
              {carryInto(level.number).followers ? `, ${carryInto(level.number).followers} men` : ''}.
            </p>
            <div className={s.cardActions}>
              <button className={s.btn} onClick={restart}>
                Run again
              </button>
              <button className={s.btnGhost} onClick={() => navigate(EXIT)}>
                Return to David and Saul
              </button>
            </div>
          </div>
        </div>
      )}

      {stage === 'complete' && result && <CompleteCard level={level} sim={result} onReplay={restart} />}
    </div>
  );
}

/**
 * The arrival at Naioth. Everyone keeps their running speed as the scene
 * takes over, then eases to a stop: David slows to a halt before Samuel,
 * Saul slows behind him and falls to his knees, and the camera drifts to
 * frame them all.
 */
function drawEnding(r: Renderer, sim: ChaseSim, t: number, camStart: number, time: number, dt: number) {
  const L = sim.endX;
  const v = sim.tuning.baseSpeed;
  // Constant deceleration from running speed to a stop over `d`: x = d·(1 − (1 − u)²), u = t·v / 2d.
  const glide = (d: number) => d * (1 - Math.pow(1 - Math.min(1, (t * v) / (2 * d)), 2));
  const davidStop = NAIOTH_SAMUEL - 34;
  const davidX = L + glide(davidStop);
  const davidStopped = t * v >= 2 * davidStop;
  // Saul: an exponential slow-down, from full speed to a stop at his kneeling place.
  const saulStart = L - sim.lead;
  const saulEnd = L + NAIOTH_SAMUEL - 92;
  const tau = Math.max(0.4, (saulEnd - saulStart) / v);
  const saulX = saulStart + (saulEnd - saulStart) * (1 - Math.exp(-t / tau));
  // Camera: leaves at running speed and settles on the scene.
  const camTarget = L + NAIOTH_SAMUEL - 70 - r.view.span * 0.5;
  const camTau = Math.max(0.5, Math.abs(camTarget - camStart) / v);
  r.setCamera(camStart + (camTarget - camStart) * (1 - Math.exp(-t / camTau)));
  r.begin();
  r.drawBackground(time);
  r.drawGround();
  r.drawNaioth(L, time, Math.max(0, Math.min(1, (t - ENDING.samuel + 0.3) / 0.6)));
  r.figure(saulX, 0, {
    kind: 'saul',
    pose: t < ENDING.saulKneel ? 'run' : 'kneel',
    // Legs keep step with the ground covered.
    phase: sim.runPhase * 1.02 + 1.3 + (saulX - saulStart) * 0.075 * 1.02,
    glow: 0.2,
  });
  r.figure(davidX, 0, {
    kind: 'david',
    pose: davidStopped ? 'look' : 'run',
    phase: sim.runPhase + (davidX - L) * 0.075,
    facing: davidStopped && t > 2.6 ? -1 : 1,
  });
  r.drawParticles(dt);
  r.drawForeground();
  r.vignette();
  r.letterbox(1 - Math.exp(-t / 0.6));
  // A slow fade to full black, eased, after the Naioth caption clears.
  const f = Math.max(0, Math.min(1, (t - ENDING.fade) / ENDING_FADE));
  r.wash('#000', f * f * (3 - 2 * f));
}

/** The capture: Saul seizes David, David is thrown down, Saul stands over him with the spear. */
function drawCapture(r: Renderer, sim: ChaseSim, t: number, camStart: number, time: number, dt: number) {
  const ease = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
  const slow = ease(t / CAPTURE.fall);
  const davidX = sim.x + 26 * slow;
  const saulX = sim.x - sim.lead + (sim.lead + 8) * ease(t / CAPTURE.grab);
  const mid = (davidX + saulX) / 2;
  const camTarget = mid - r.view.span * 0.5;
  r.setCamera(camStart + (camTarget - camStart) * ease(t / 1.4));
  r.begin();
  r.drawBackground(time);
  r.drawGround();
  for (const w of sim.waystones) r.drawWaystone(w, time);
  for (const j of sim.javelins) r.drawJavelin(j.x, j.h, j.stuck);
  const raised = ease((t - CAPTURE.raise + 0.5) / 0.8);
  const who = sim.tuning.pursuer === 'scouts' ? 'soldier' : sim.tuning.pursuer === 'none' ? 'sentry' : sim.tuning.pursuer ?? 'saul';
  r.figure(saulX, 0, {
    kind: who,
    pose: t < CAPTURE.grab ? 'run' : 'windup',
    phase: sim.runPhase + t * 9 * (1 - slow),
    held: 'javelin',
    amount: raised,
    glow: who === 'saul' ? 0.6 + raised * 0.6 + Math.sin(time * 5) * 0.1 : 0,
  });
  r.figure(davidX, 0, {
    kind: 'david',
    pose: t < CAPTURE.fall * 0.55 ? 'run' : t < CAPTURE.fall ? 'stumble' : 'prone',
    phase: sim.runPhase + t * 9 * (1 - slow),
  });
  r.drawParticles(dt);
  r.drawForeground();
  r.vignette();
  r.letterbox(ease(t / 1.2));
  r.wash('#2a0804', 0.08 + 0.3 * ease((t - CAPTURE.fall) / 1.6));
}

/** What David takes on into the next level, as a list. */
function carryItems(level: number) {
  const c = carryInto(level + 1);
  return [
    `${c.lives} ${c.lives === 1 ? 'life' : 'lives'}`,
    c.bread && 'the showbread',
    c.sword && 'Goliath’s sword',
    c.followers > 0 && `${c.followers} ${c.followers === 1 ? 'man' : 'men'}`,
    c.companies > 0 && `${c.companies} ${c.companies === 1 ? 'ruse' : 'ruses'}`,
  ].filter((x): x is string => !!x);
}

/** A section of the end screen the player can open to read, or leave closed. */
function Fold({ title, hint, open: openAtFirst = false, children }: { title: string; hint?: string; open?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(openAtFirst);
  return (
    <section className={`${e.fold} ${open ? e.foldOpen : ''}`}>
      <button className={e.foldBtn} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className={e.foldTitle}>{title}</span>
        {hint && <span className={`${e.foldHint} mono`}>{hint}</span>}
        <Icon name="arrow" size={16} />
      </button>
      {open && <div className={e.foldBody}>{children}</div>}
    </section>
  );
}

/**
 * The end of a level, in the style of the game's own page: the level's name large over its
 * landscape, the score, the way on (next level, replay, back), the difficulty for the next run,
 * and the rest folded away in sections to open: the answers, what carries on, the story in
 * Scripture, the places, how the game tells it, and the notices.
 */
function CompleteCard({ level, sim, onReplay }: { level: EscapeLevel; sim: RunSummary; onReplay: () => void }) {
  const next = getEscapeLevel(level.number + 1);
  const last = !next;
  const all = getProgress();
  const levels = Object.entries(all).filter(([, p]) => p.completed);
  const best = levels.reduce((n, [, p]) => n + p.best, 0);
  const of = levels.reduce((n, [, p]) => n + p.of, 0);
  const missed = sim.waystones.filter((w) => w.state !== 'right').length;
  const carry = carryItems(level.number);
  return (
    <div className={e.screen}>
      <div className={e.shade} />
      <div className={e.scroll}>
        <header className={e.hero}>
          <span className="eyebrow">{last ? 'David and Saul · complete' : `Level ${level.number} of 7 · complete`}</span>
          <h1 className={e.title}>
            {last ? 'The escape is over' : level.title}
            <em>{last ? level.title : level.refs.map((r) => r.ref).join(' · ')}</em>
          </h1>
          <div className={e.stats}>
            <span className={e.stat}>
              <strong>
                {sim.correct}/{sim.waystones.length}
              </strong>
              <span>questions right</span>
            </span>
            {sim.waystones[0] && (
              <span className={e.stat}>
                <DifficultyBadge difficulty={sim.waystones[0].question.difficulty} />
                <span>difficulty</span>
              </span>
            )}
            {last && (
              <>
                <span className={e.stat}>
                  <strong>{levels.length}/7</strong>
                  <span>levels</span>
                </span>
                <span className={e.stat}>
                  <strong>
                    {best}/{of}
                  </strong>
                  <span>right, best runs</span>
                </span>
              </>
            )}
          </div>
          <div className={e.actions}>
            {last ? null : next?.playable ? (
              <button className={`${e.btn} ${e.btnMain}`} onClick={() => void irisGo(`/games/david-vs-saul/play/${next.number}`, DVS_LEVEL_SHAPE[level.number] ?? 'lyre', DVS_LEVEL_SHAPE[next.number] ?? 'crown', { color: '#05080b', sound: 'lyre', game: 'david-vs-saul' })}>
                Next Level: {next.title} <Icon name="arrow" size={16} />
              </button>
            ) : (
              <button className={e.btn} disabled>
                Next Level · in development
              </button>
            )}
            <button className={e.btn} onClick={onReplay}>
              Replay Level
            </button>
            <button className={e.btn} onClick={() => navigate(EXIT)}>
              Return to David and Saul
            </button>
          </div>
          <div className={e.choose}>
            <span className="eyebrow">Choose Your Difficulty</span>
            <DifficultyPicker />
          </div>
        </header>

        <div className={e.folds}>
          <Fold title="Your Answers" hint={missed ? `${missed} missed` : 'all right'}>
            <ul className={s.review}>
              {sim.waystones.map((w) => (
                <li key={w.question.id} className={w.state === 'right' ? s.reviewRight : s.reviewWrong}>
                  <span className={s.reviewMark} aria-label={w.state === 'right' ? 'Correct' : 'Missed'}>
                    {w.state === 'right' ? '✓' : '✕'}
                  </span>
                  <span>
                    <span className={s.reviewQ}>
                      <QuestionText q={w.question} inline />
                    </span>
                    <span className={s.reviewA}>{w.question.options[w.question.answer]}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Fold>
          {!last && (
            <Fold title={`Carried Into Level ${level.number + 1}`} hint={carry.join(' · ')}>
              <p className={e.text}>{carry.join(' · ')}</p>
              <p className={e.small}>Lives and power-ups not used are kept for the next level.</p>
            </Fold>
          )}
          {LEVEL_RECAP[level.number] && (
            <Fold title="The Story, and How the Game Tells It">
              <p className={e.text}>{LEVEL_RECAP[level.number].story}</p>
              <p className={e.small}>{LEVEL_RECAP[level.number].game}</p>
            </Fold>
          )}
          <Fold title="Notices">
            <p className={e.small}>{SCRIPTURE_NOTICE}</p>
            {level.number === 2 && <p className={e.small}>Sound: {SOUND_CREDITS}</p>}
          </Fold>
        </div>
      </div>
    </div>
  );
}

/** A life: David's lyre (he played for Saul, 1 Samuel 16:23). Lost lives are faint outlines. */
function Lyre({ on }: { on: boolean }) {
  return (
    <svg className={on ? s.lyreOn : s.lyreOff} viewBox="0 0 16 18" width="13" height="15" aria-hidden="true">
      <path d="M3 2.5c-1.6 3-1.4 8 1.3 13.5h7.4c2.7-5.5 2.9-10.5 1.3-13.5" fill="none" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M2.2 4.2h11.6" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M6 4.6v10.6M8 4.6v10.6M10 4.6v10.6" strokeWidth="0.9" />
    </svg>
  );
}

/** A spoken line that only repeats the words on screen needs no caption. */
function sameWords(a: string, b: string | null) {
  const w = (x: string) => x.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  return !!b && w(a) === w(b);
}

function feedbackHead(
  fb: { correct: boolean; timedOut?: boolean; kind: WaystoneKind; archer?: boolean; shield?: boolean; recruit?: boolean },
  pursuer: Hud['pursuer'],
  sword: boolean,
) {
  const who = PURSUER_NAME[pursuer];
  const closes = plural(pursuer) ? 'close in' : 'closes in';
  const miss = fb.timedOut ? 'Too slow' : 'Wrong';
  if (fb.kind === 'post') {
    return fb.correct
      ? 'Right. The watchmen stand aside and wave the band on toward Gath.'
      : fb.shield
        ? `${miss}. The watchmen bar the way; one of David’s men is struck down.`
        : `${miss}. The watchmen bar the way and strike David; he loses a life.`;
  }
  if (fb.kind === 'camp') {
    return fb.correct
      ? 'Right. Not a sound: the sleepers sleep on.'
      : `${miss}. A spear rattles underfoot and a sleeper stirs; David loses a life.`;
  }
  if (fb.kind === 'cave') {
    return fb.correct
      ? 'Right. Not a sound: Saul does not know they are there.'
      : `${miss}. A stone shifts in the dark. Saul stops and listens, and David loses a life.`;
  }
  if (fb.kind === 'ephod') {
    return fb.correct
      ? 'Right. The Lord’s answer is plain, and David acts on it at once.'
      : `${miss}. The answer comes, but late; there is less time to get away.`;
  }
  if (fb.kind === 'hide') {
    if (fb.correct) return 'Right. David’s band is up on the ledge, and the searchers pass below without looking up.';
    return fb.shield
      ? `${miss}. The searchers see them on the road, run at the line and seize one of David’s men; they hold him on his knees and point after David.`
      : `${miss}. The searchers see David on the road before he can climb, and strike him.`;
  }
  if (fb.kind === 'ring') {
    if (fb.correct) return 'Right. David and his men lie flat on the ledge, and Saul’s men pass below them.';
    return fb.shield ? `${miss}. Saul’s men come on them in the open and seize one of David’s men; they hold him on his knees and point after David.` : `${miss}. Saul’s men come on David in the open and strike him.`;
  }
  if (fb.kind === 'raid') {
    if (fb.correct) return 'Right. David and his men shoot the raiders down; their donkey bolts, and more men rally to David.';
    return fb.shield ? `${miss}. The raiders charge the line, seize one of David’s men and carry him off.` : `${miss}. The raiders strike David and get away with the grain.`;
  }
  if (fb.archer) {
    if (fb.correct) return `Right. David’s fire arrow strikes the spear and breaks it in the air.${fb.recruit ? ' One of his men comes back to the road.' : ''}`;
    if (fb.shield) return `${fb.timedOut ? 'Too slow' : 'Wrong'}. The spear strikes one of David’s men, and he falls behind.`;
    return `${fb.timedOut ? 'Too slow' : 'Wrong'}. The spear strikes David, and ${who} ${closes}.`;
  }
  if (fb.kind === 'sentry') {
    if (fb.correct) return sword ? 'Right. David strikes the sentry aside with the sword.' : 'Right. David leaps past the sentry.';
    return fb.timedOut ? 'Too slow. The sentry strikes David, and he loses a life.' : 'Wrong. The sentry strikes David, and he loses a life.';
  }
  if (fb.correct) return `Right. David leaps the spear, and ${who} ${plural(pursuer) ? 'keep their' : 'keeps his'} distance.`;
  return `${fb.timedOut ? 'Too slow' : 'Wrong'}. The spear strikes, and ${who} ${closes}.`;
}

export const TYPE_LABEL: Record<QuizQuestion['type'], string> = {
  mcq: 'Multiple choice',
  'true-false': 'True or false',
  'fill-blank': 'Fill in the blank',
};

/** The question, with a fill-in blank ("------") drawn as a line. */
export function QuestionText({ q, inline }: { q: QuizQuestion; inline?: boolean }) {
  const parts = q.question.split(/-{3,}/);
  const body = parts.flatMap((p, i) =>
    i === 0 ? [p] : [<span key={i} className={s.blank} aria-label="blank" />, p],
  );
  return inline ? <>{body}</> : <p className={s.qText}>{body}</p>;
}

/** Road between waystones in open country: about six seconds of running past the question's reach. */
const WAYSTONE_GAP = 1110;

/**
 * The length of a road laid out for `count` waystones that has only `n`: the stones keep their
 * usual spacing (ChaseSim spreads them from 700 to 380 short of the end).
 */
function shortRoad(length: number, count: number, n: number) {
  const span = length - 1080;
  const gap = count > 1 ? span / (count - 1) : span;
  return Math.round(1080 + gap * Math.max(1, n - 1));
}

/** A waystone: a standing stone, round-topped, with a mark cut in it. */
function WaystoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7.5 20.5V9.5c0-3 2-5.5 4.5-5.5s4.5 2.5 4.5 5.5v11" />
      <path d="M4.5 20.5h15" />
      <path d="M12 8.5v5M9.8 11h4.4" />
    </svg>
  );
}

function BreadIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 14.5c0-4 3.6-7 8-7s8 3 8 7c0 1.4-1 2.5-2.4 2.5H6.4C5 17 4 15.9 4 14.5z" />
      <path d="M9 10.5l-1 3M12.5 10l-.6 3.4M16 10.5l-.2 3" />
    </svg>
  );
}

export function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      {on ? (
        <>
          <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
          <path d="M18 6.5a7.6 7.6 0 0 1 0 11" />
        </>
      ) : (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      )}
    </svg>
  );
}
