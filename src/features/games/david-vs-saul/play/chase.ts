/**
 * Chase simulation for David and Saul.
 *
 * Pure logic: no DOM, no canvas. The renderer reads its state; the play
 * screen feeds it answers. There are no running controls: David runs by
 * himself and Saul keeps pace behind him.
 *
 * At each waystone a question opens and time slows while Saul draws back
 * his spear. When the question is answered, Saul throws:
 * - right answer: David leaps by himself, the spear passes under him and
 *   Saul gains nothing;
 * - wrong answer (or time runs out): the spear strikes David and Saul
 *   closes in by one step. After `tuning.strikes` wrong answers Saul
 *   catches him.
 *
 * Units: world units. David stands about 46 units tall. `h` is height above
 * the ground (positive is up). `x` is distance along the track.
 */
import type { ChaseTuning, QuizQuestion } from '../../../../content/schema';

/** Kept for the renderer; this mechanic has no obstacles. */
export interface Obstacle {
  id: number;
  kind: 'wall' | 'tall-wall' | 'beam';
  x: number;
  w: number;
  bottom: number;
  top: number;
  hit: boolean;
  cleared: number;
}

export interface Javelin {
  id: number;
  x: number;
  h: number;
  vx: number;
  /** Upward speed: spears fly in an arc and come down. */
  vy: number;
  /** Tilt along the flight (radians, screen-wise: positive points down); kept when it sticks. */
  rot: number;
  /** Past David (counted once as a dodge). */
  passed?: boolean;
  /** Broken in the air by an arrow: no longer drawn whole. */
  broken?: boolean;
  hit: boolean;
  /** Stuck in the ground. */
  stuck: boolean;
  /** Thrown after a right answer: David will leap it. */
  dodge: boolean;
}

export type WaystoneState = 'waiting' | 'active' | 'right' | 'wrong';

/**
 * What waits at a waystone: the pursuer's spear (answer right and David leaps
 * it), or a sentry standing in the road (answer right and David gets past him,
 * with Goliath's sword if he carries it).
 *
 * Level 5 adds two that come at David from ahead:
 * - `hide`: Saul's search party (in Ziph with a Ziphite guide) coming up the
 *   road beside a rocky ridge (23:14, 23). Answer right and David's band climbs
 *   to the ledge and the searchers pass below; answer wrong and they are seen
 *   on the road and struck.
 * - `ring`: Saul's men coming round the mountain along the road (23:26). The
 *   same: answer right and David climbs above them; wrong, and they strike.
 */
export type WaystoneKind = 'spear' | 'sentry' | 'raid' | 'ephod' | 'hide' | 'ring' | 'cave' | 'camp' | 'post';

/** Waystones that wait in David's road rather than being thrown from behind. */
export const AHEAD: WaystoneKind[] = ['sentry', 'raid', 'hide', 'ring', 'post'];

export interface Waystone {
  index: number;
  x: number;
  question: QuizQuestion;
  state: WaystoneState;
  picked: number | null;
  kind: WaystoneKind;
  /** A sentry's (or a raiding party's) state: in the road, beaten off, or having struck David. */
  sentry?: 'standing' | 'beaten' | 'struck';
  /** Passed without a question: a ruse drew the pursuit off (level 4). */
  skipped?: boolean;
  /** World time the sentry or raid was settled (for the drawing). */
  at?: number;
  /**
   * A raid answered right (level 4): David and every man with him loose an arrow at the three
   * raiders, rightward up the road. When the volley was loosed, and each arrow: from where, to
   * which raider, how long after the volley it was loosed and how long it flies.
   */
  volleyAt?: number;
  volley?: { x0: number; h0: number; raider: number; delay: number; flight: number }[];
  /**
   * A raid answered wrong while men run with David: the raiders and their donkey charge down
   * the road at the line, seize the hindmost man and make off with him to the left.
   */
  chargeAt?: number;
  /** Where the raiders are (their leader), while they charge. */
  raidX?: number;
  /** When and where they seized the man, and his look. */
  grabAt?: number;
  grabX?: number;
  carried?: number;
}

/**
 * One of David's men (level 3). Recruited by a right answer, he waits ahead
 * by the road, falls in behind the donkeys as David passes, and takes a
 * spear meant for David on a wrong answer.
 */
export interface Follower {
  id: number;
  x: number;
  state: 'waiting' | 'joined' | 'fallen' | 'taken';
  /** Drawing his bow (level 4, a volley at raiders): counts down like David's `shootT`. */
  shootT?: number;
  /** Which way the blow that felled him was travelling (he falls that way, on his face). */
  fall?: 1 | -1;
  /** Place in the line behind David (0 = nearest). */
  slot: number;
  /** For variety in the drawing. */
  seed: number;
}

/** An arrow from David's bow, loosed back at a spear in flight. */
export interface Arrow {
  x: number;
  h: number;
  vx: number;
  target: number;
  /** Where it was loosed, and the spear's height then: it flies in a shallow arc to meet it. */
  x0?: number;
  h0?: number;
  dist?: number;
  rot?: number;
}

export interface ChaseOptions {
  /** Lives at the start (default: `tuning.strikes`). Fewer lives start the pursuer closer. */
  lives?: number;
  /** What each waystone holds, in order (default: all spears). */
  kinds?: WaystoneKind[];
  /** David carries Goliath's sword. */
  sword?: boolean;
  /** David carries a bow: a right answer shoots the spear out of the air (level 3). */
  archer?: boolean;
  /** Each right answer recruits a man, who takes a spear for David (level 3). */
  recruits?: boolean;
  /** Men already with David at the start. */
  followers?: number;
  /** David's parents ride ahead of him on donkeys (drawn by the renderer). */
  donkeys?: boolean;
  /** The size of David's band (level 4: it grows toward six hundred). */
  band?: number;
  /** Ruses in hand (level 4, won at the ephod): each draws the pursuit off once. */
  companies?: number;
}

/**
 * Where a search party's leader is on the road (levels 5 and 6): walking slowly toward David,
 * tied to his position so they are right below him as he crosses the ledge.
 */
export const searcherX = (w: { x: number }, davidX: number) => w.x + 200 - (davidX - w.x - 200) * 0.2;

/** How near the raiders are when David's men loose at them (a right answer). */
const RAID_RANGE = 230;
/** How near they are when they charge (a wrong answer), and how fast they run at the line. */
const RAID_CHARGE_RANGE = 170;
const RAID_CHARGE_SPEED = 120;
/** How fast they make off with the man they took, leftward. */
export const RAID_CARRY_SPEED = 115;

/** Men rallying to David for each raiding party driven off. */
export const BAND_GAIN = 50;
export const BAND_MAX = 600;

/** Most men who can run with David at once. */
export const MAX_FOLLOWERS = 5;
/** Spacing of the line of men behind David. */
export const FOLLOWER_GAP = 19;
export const FOLLOWER_START = 30;

export type ChaseEvent =
  | { type: 'jump' }
  | { type: 'land' }
  | { type: 'hit'; cause: 'javelin' | 'sentry' }
  /** Level 5: David hid from the searchers, or let a troop pass above him. */
  | { type: 'evade' }
  | { type: 'strike'; sword: boolean }
  | { type: 'life' }
  | { type: 'recruit' }
  | { type: 'joined' }
  | { type: 'lost' }
  | { type: 'shoot' }
  | { type: 'rout' }
  | { type: 'company' }
  | { type: 'decoy' }
  | { type: 'deflect' }
  | { type: 'dodge' }
  | { type: 'windup' }
  | { type: 'throw'; dodge: boolean }
  | { type: 'question'; waystone: Waystone }
  | { type: 'answer'; waystone: Waystone; correct: boolean; timedOut: boolean }
  | { type: 'caught' }
  | { type: 'finish' };

export type Phase = 'running' | 'caught' | 'finished';

export const DAVID = {
  halfWidth: 7,
  standHeight: 46,
  gravity: 1500,
  jumpVelocity: 520,
};

/** Seconds (real time) to answer a question. */
export const QUESTION_SECONDS = 20;
/** World slows to this while a question is open. */
const QUESTION_TIME_SCALE = 0.04;
/** A question opens this far before its waystone. */
export const QUESTION_TRIGGER = 210;
/** Saul's draw-back before a throw, seconds. */
export const WINDUP = 0.75;
/** Height of the spear in flight: chest height, so a hit is a hit and a leap clears it. */
const SPEAR_HEIGHT = 30;
/** Saul's spear leaves his raised hand here and falls under this gravity (units/s²), in an arc. */
const SPEAR_RELEASE = 40;
const SPEAR_GRAVITY = 620;
/** Spear speed relative to the runners. */
const SPEAR_SPEED = 250;
/** David leaps when the spear point is this close behind him. */
const LEAP_DISTANCE = 72;
/** Closest Saul gets: at this lead he has caught David. */
export const CAUGHT_LEAD = 14;

export class ChaseSim {
  // David
  x = 0;
  h = 0;
  vy = 0;
  onGround = true;
  readonly ducking = false;
  stumble = 0;
  invulnerable = 0;
  readonly burstMul = 1;
  readonly burstT = 0;
  runPhase = 0;

  // Saul
  lead: number;
  /** The lead Saul is closing to after a hit. */
  private targetLead: number;
  saulWindup = 0;
  /** The answer Saul is about to throw at (true = right). */
  private pendingThrow: boolean | null = null;
  /** A sentry question answered, waiting for David to reach the sentry. */
  private pendingSentry: { w: Waystone; correct: boolean } | null = null;
  /** David carries Goliath's sword; `swingT` counts down a swing. */
  sword: boolean;
  swingT = 0;
  readonly archer: boolean;
  readonly recruits: boolean;
  readonly donkeys: boolean;
  /** David's band (level 4), or null where it isn't counted. */
  band: number | null;
  companies: number;
  followers: Follower[] = [];
  arrows: Arrow[] = [];
  /** Counts down while David turns to shoot. */
  shootT = 0;
  /** Which way David faces when he shoots: back at a spear (−1), or up the road at raiders (1). */
  shootDir: 1 | -1 = -1;
  /** David's further shots in a volley, when he alone shoots more than one arrow (seconds from now). */
  private shotsDue: number[] = [];
  private shotAt = new Set<number>();

  // World
  readonly obstacles: Obstacle[] = [];
  javelins: Javelin[] = [];
  waystones: Waystone[] = [];
  phase: Phase = 'running';
  /** Seconds of world time since the start. */
  time = 0;
  /** Current time dilation (eases toward target). */
  timeScale = 1;
  /** Real seconds of slow motion left (an arrow striking a spear). */
  slowT = 0;
  /** Spears broken in the air by an arrow: where, and how they were flying (the renderer scatters the pieces). */
  broken: { x: number; h: number; vx: number; vy: number; rot: number }[] = [];
  private targetScale = 1;
  /** Real seconds left on the open question. */
  questionLeft = 0;
  /** Real seconds the open question was given in all (the timer bar's full width). */
  questionTotal = QUESTION_SECONDS;
  events: ChaseEvent[] = [];

  // Stats
  hits = 0;
  dodges = 0;
  answered = 0;
  correct = 0;

  private nextId = 1;
  readonly maxLead: number;
  /** Lead lost per wrong answer. */
  readonly step: number;

  constructor(
    readonly tuning: ChaseTuning,
    questions: QuizQuestion[],
    opts: ChaseOptions = {},
  ) {
    this.maxLead = tuning.startLead;
    this.step = (tuning.startLead - CAUGHT_LEAD) / tuning.strikes;
    const lives = opts.lives ?? tuning.strikes;
    this.lead = this.targetLead = CAUGHT_LEAD + lives * this.step;
    this.sword = !!opts.sword;
    this.archer = !!opts.archer;
    this.recruits = !!opts.recruits;
    this.donkeys = !!opts.donkeys;
    this.band = opts.band ?? null;
    this.companies = opts.companies ?? 0;
    for (let i = 0; i < Math.min(MAX_FOLLOWERS, opts.followers ?? 0); i++) {
      this.followers.push({ id: this.nextId++, x: -FOLLOWER_START - i * FOLLOWER_GAP, state: 'joined', slot: i, seed: i * 7 + 3 });
    }
    const n = questions.length;
    // Spread the stones along the track, leaving a run-up and a clear finish.
    const first = 700;
    const last = tuning.length - 380;
    this.waystones = questions.map((q, i) => ({
      index: i,
      x: Math.round(n === 1 ? (first + last) / 2 : first + ((last - first) * i) / (n - 1)),
      question: q,
      state: 'waiting',
      picked: null,
      kind: opts.kinds?.[i] ?? 'spear',
      sentry: AHEAD.includes(opts.kinds?.[i] ?? 'spear') ? 'standing' : undefined,
    }));
  }

  get progress() {
    return Math.max(0, Math.min(1, (this.x - this.holdDist) / this.tuning.length));
  }

  /**
   * Start `d` farther back along the road: the chase runs on from the scene before it with no
   * cut, David (and everyone with him) already running, until he reaches the start of the road.
   */
  leadIn(d: number) {
    this.x -= d;
    this.runPhase -= d * 0.075;
    for (const f of this.followers) if (f.state === 'joined') f.x -= d;
  }
  /** 1 while still running in from the scene before, falling to 0 at the start of the road. */
  leadLeft(d: number) {
    return Math.max(0, Math.min(1, -this.x / d));
  }

  get speed() {
    return this.tuning.baseSpeed;
  }

  get saulX() {
    return this.x - this.lead;
  }

  /** Seconds until the next question opens (Infinity when none is left). */
  get secondsToNextQuestion() {
    const w = this.waystones.find((x) => x.state === 'waiting');
    return w ? Math.max(0, (w.x - QUESTION_TRIGGER - this.x) / this.speed) : Infinity;
  }

  get activeWaystone() {
    return this.waystones.find((w) => w.state === 'active');
  }

  /** Lives left: wrong answers before the pursuer catches David. */
  get strikesLeft() {
    return Math.max(0, Math.round((this.targetLead - CAUGHT_LEAD) / this.step));
  }

  /** One more life (the showbread): the pursuer drops back a step. At most one above the usual number. */
  addLife() {
    this.targetLead = Math.min(CAUGHT_LEAD + (this.tuning.strikes + 1) * this.step, this.targetLead + this.step);
    this.events.push({ type: 'life' });
  }

  /** One life fewer, outside the chase (a sound in the cave, level 6). Never below `floor`. */
  loseLife(floor = 1) {
    this.targetLead = Math.max(CAUGHT_LEAD + floor * this.step, this.targetLead - this.step);
    this.lead = Math.min(this.lead, this.targetLead + this.step);
  }

  /** Men running with David now. */
  get joined() {
    return this.followers.filter((f) => f.state === 'joined').length;
  }

  /** David's hitbox, height range above ground. */
  get box() {
    return { x0: this.x - DAVID.halfWidth, x1: this.x + DAVID.halfWidth, b: this.h, t: this.h + DAVID.standHeight };
  }

  /** Add time to the open question (for example, while it is being read aloud). */
  extendQuestion(seconds: number) {
    if (!this.activeWaystone || seconds <= 0) return;
    this.questionLeft += seconds;
    this.questionTotal += seconds;
  }

  answer(index: number) {
    const w = this.activeWaystone;
    if (!w) return;
    this.resolve(w, index, false);
  }

  private resolve(w: Waystone, picked: number | null, timedOut: boolean) {
    const correct = picked !== null && picked === w.question.answer;
    w.state = correct ? 'right' : 'wrong';
    w.picked = picked;
    this.answered++;
    if (correct) this.correct++;
    if (correct && this.recruits) this.recruit();
    this.targetScale = 1;
    this.questionLeft = 0;
    if (AHEAD.includes(w.kind)) {
      // Settled when David reaches the sentry.
      this.pendingSentry = { w, correct };
    } else {
      // Saul lets fly a moment later.
      this.pendingThrow = correct;
      this.saulWindup = Math.min(this.saulWindup || WINDUP, 0.28);
    }
    this.events.push({ type: 'answer', waystone: w, correct, timedOut });
  }

  /**
   * While the narrator speaks to the player (the briefing): everyone keeps running, but the road
   * ahead moves on with David, so no question comes and the route does not advance.
   */
  holding = false;
  /** Road run while holding: added to the route's length, and taken off progress. */
  holdDist = 0;

  /** Where the road ends, in world units (later than `tuning.length` by any road run while holding). */
  get endX() {
    return this.tuning.length + this.holdDist;
  }

  update(realDt: number) {
    const x0 = this.x;
    this.step2(realDt);
    if (this.holding && this.phase === 'running') {
      const moved = this.x - x0;
      if (moved > 0) {
        this.holdDist += moved;
        for (const w of this.waystones) if (w.state === 'waiting') w.x += moved;
        for (const f of this.followers) if (f.state === 'waiting') f.x += moved;
        for (const o of this.obstacles) if (o.x > this.x) o.x += moved;
      }
    }
  }

  private step2(realDt: number) {
    if (this.phase !== 'running') {
      this.time += realDt;
      return;
    }
    // Ease time dilation for questions; a moment of slow motion where an arrow meets a spear.
    this.timeScale += (this.targetScale - this.timeScale) * Math.min(1, realDt * 6);
    if (this.slowT > 0) {
      this.slowT -= realDt;
      this.timeScale = Math.min(this.timeScale, 0.18 + 0.82 * Math.max(0, 1 - this.slowT / 0.7) ** 3);
    }
    const dt = realDt * this.timeScale;
    this.time += dt;

    this.stumble = Math.max(0, this.stumble - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);

    // Running
    const v = this.speed;
    this.x += v * dt;
    this.runPhase += v * dt * 0.075;

    // Saul keeps pace; after a hit he closes to his new distance (and drops back after a new life).
    if (this.lead > this.targetLead) this.lead = Math.max(this.targetLead, this.lead - 70 * dt);
    else if (this.lead < this.targetLead) this.lead = Math.min(this.targetLead, this.lead + 50 * dt);
    this.swingT = Math.max(0, this.swingT - dt);
    this.shootT = Math.max(0, this.shootT - dt);
    for (const f of this.followers) if (f.shootT) f.shootT = Math.max(0, f.shootT - dt);
    this.shotsDue = this.shotsDue.map((s) => s - dt);
    if (this.shotsDue.length && this.shotsDue[0] <= 0) {
      this.shotsDue.shift();
      this.shootT = 0.55;
      this.events.push({ type: 'shoot' });
    }
    this.updateSentry(dt);
    this.updateFollowers(dt);
    this.updateArrows(dt);

    this.updateWindup(dt, realDt);
    this.updateJavelins(dt);
    this.updateJump(dt);
    this.updateWaystones();

    if (this.lead <= CAUGHT_LEAD + 0.01 && this.targetLead <= CAUGHT_LEAD + 0.01) {
      this.lead = CAUGHT_LEAD;
      this.phase = 'caught';
      this.targetScale = 1;
      this.timeScale = 1;
      this.events.push({ type: 'caught' });
    } else if (this.x >= this.endX) {
      this.phase = 'finished';
      this.targetScale = 1;
      this.timeScale = 1;
      this.events.push({ type: 'finish' });
    }
  }

  private updateWindup(dt: number, realDt: number) {
    const open = this.activeWaystone;
    if (open) {
      // Saul draws back and holds, spear raised, while the question is open.
      if (open.kind === 'spear') this.saulWindup = Math.max(0.06, this.saulWindup - realDt);
      this.questionLeft = Math.max(0, this.questionLeft - realDt);
      if (this.questionLeft <= 0) this.resolve(open, null, true);
      return;
    }
    if (this.pendingThrow !== null && this.saulWindup > 0) {
      this.saulWindup -= dt;
      if (this.saulWindup <= 0) {
        this.saulWindup = 0;
        const dodge = this.pendingThrow;
        this.pendingThrow = null;
        // An arc: up from Saul's hand and down to David's chest height as it reaches him.
        const x0 = this.saulX + 12;
        const T = Math.max(0.12, (this.box.x0 - x0) / SPEAR_SPEED);
        const vy = (SPEAR_HEIGHT - 6 - SPEAR_RELEASE + 0.5 * SPEAR_GRAVITY * T * T) / T;
        this.javelins.push({
          id: this.nextId++,
          x: x0,
          h: SPEAR_RELEASE,
          vx: this.speed + SPEAR_SPEED,
          vy,
          rot: -Math.atan2(vy, this.speed + SPEAR_SPEED),
          hit: false,
          stuck: false,
          dodge,
        });
        this.events.push({ type: 'throw', dodge });
      }
    }
  }

  private updateJavelins(dt: number) {
    const d = this.box;
    for (const j of this.javelins) {
      if (j.stuck) continue;
      const prevX = j.x;
      j.x += j.vx * dt;
      j.vy -= SPEAR_GRAVITY * dt;
      j.h += j.vy * dt;
      j.rot = -Math.atan2(j.vy, j.vx);
      // With the bow, a right answer: David turns and shoots the spear out of the air.
      if (j.dodge && this.archer) {
        if (!this.shotAt.has(j.id) && j.x > d.x0 - 260) {
          this.shotAt.add(j.id);
          this.arrows.push({ x: this.x - 6, h: SPEAR_HEIGHT + 4, vx: this.speed - 620, target: j.id, x0: this.x - 6, h0: SPEAR_HEIGHT + 4, dist: Math.max(20, this.x - 6 - j.x) });
          this.shootT = 0.55;
          this.shootDir = -1;
          this.events.push({ type: 'shoot' });
        }
      }
      // A wrong answer: the rearmost of David's men takes the spear.
      if (!j.dodge && !j.hit) {
        const man = this.followers
          .filter((f) => f.state === 'joined' && f.x > prevX - 2 && f.x <= j.x)
          .sort((a, b) => a.x - b.x)[0];
        if (man) {
          man.state = 'fallen';
          man.fall = 1; // the spear came from behind
          j.hit = true;
          j.stuck = true;
          j.x = man.x + 4;
          j.h = 4;
          this.hits++;
          this.repack();
          this.events.push({ type: 'lost' });
          continue;
        }
      }
      // A right answer: David leaps by himself as the spear closes.
      if (j.dodge && !this.archer && this.onGround && j.x > d.x0 - LEAP_DISTANCE && j.x < d.x0) {
        this.vy = DAVID.jumpVelocity;
        this.onGround = false;
        this.events.push({ type: 'jump' });
      }
      if (!j.hit && !(j.dodge && this.archer) && j.x > d.x0 && j.x - 26 < d.x1 && j.h > d.b && j.h < d.t) {
        j.hit = true;
        j.stuck = true;
        j.h = 4;
        this.hurt();
      }
      // A spear that passes David is a dodge; it comes down and buries itself in the ground ahead.
      if (!j.stuck && !j.passed && j.x > d.x1 + 6) {
        j.passed = true;
        if (j.dodge) {
          this.dodges++;
          this.events.push({ type: 'dodge' });
        }
      }
      if (!j.stuck && j.h <= 0) {
        j.stuck = true;
        j.h = 2;
        j.rot = Math.min(1.1, Math.max(0.35, j.rot));
      }
    }
    this.javelins = this.javelins.filter((j) => j.x > this.x - 700);
  }

  /**
   * Use a ruse (level 4): men draw the pursuit off, and the open waystone (if a question is being
   * asked) or else the next one is passed without a question.
   */
  decoy() {
    if (this.companies <= 0 || this.phase !== 'running') return false;
    // Only a pursuit can be drawn off.
    if ((this.tuning.pursuer ?? 'saul') === 'none') return false;
    // Used while a question is open, it passes that waystone; otherwise the next one.
    const open = this.activeWaystone;
    const w = open ?? this.waystones.find((x) => x.state === 'waiting');
    if (!w) return false;
    w.state = 'right';
    w.skipped = true;
    w.sentry = w.sentry ? 'beaten' : undefined;
    if (open) {
      // The question is gone: time runs on, and Saul does not throw
      this.targetScale = 1;
      this.questionLeft = 0;
      this.saulWindup = 0;
    }
    this.companies--;
    this.events.push({ type: 'decoy' });
    return true;
  }

  /** A right answer brings a man out to the road ahead, waiting to join. */
  private recruit() {
    if (this.followers.filter((f) => f.state !== 'fallen').length >= MAX_FOLLOWERS) return;
    this.followers.push({ id: this.nextId++, x: this.x + 230, state: 'waiting', slot: -1, seed: this.nextId * 5 + 1 });
    this.events.push({ type: 'recruit' });
  }

  /** Close up the line after a man falls. */
  private repack() {
    this.followers
      .filter((f) => f.state === 'joined')
      .sort((a, b) => b.x - a.x)
      .forEach((f, i) => (f.slot = i));
  }

  private updateFollowers(dt: number) {
    const v = this.speed;
    for (const f of this.followers) {
      if (f.state === 'waiting' && this.x >= f.x - 6) {
        f.state = 'joined';
        f.slot = this.followers.filter((o) => o.state === 'joined' && o !== f).length;
        this.events.push({ type: 'joined' });
      }
      if (f.state === 'joined') {
        // Keep pace, easing into place in the line.
        const target = this.x - FOLLOWER_START - f.slot * FOLLOWER_GAP;
        f.x += v * dt + (target - f.x) * Math.min(1, dt * 2.2);
      }
    }
    this.followers = this.followers.filter((f) => f.state !== 'taken' && (f.state !== 'fallen' || f.x > this.x - 700));
  }

  private updateArrows(dt: number) {
    for (const a of this.arrows) {
      a.x += a.vx * dt;
      const j = this.javelins.find((x) => x.id === a.target);
      // A shallow arc from David's bow to the spear's height
      if (j && a.x0 !== undefined && a.h0 !== undefined && a.dist) {
        const u = Math.min(1, (a.x0 - a.x) / a.dist);
        const h = a.h0 + (j.h - a.h0) * u + Math.sin(u * Math.PI) * 10;
        a.rot = Math.atan2(-(h - a.h), -(Math.abs(a.vx * dt) || 1));
        a.h = h;
      }
      if (j && !j.stuck && a.x <= j.x) {
        // Struck from the air: the spear breaks, in a moment of slow motion.
        j.stuck = true;
        j.hit = true;
        j.broken = true;
        this.broken.push({ x: j.x, h: j.h, vx: j.vx - this.speed, vy: j.vy, rot: j.rot });
        this.slowT = 0.9;
        a.target = -1;
        this.dodges++;
        this.events.push({ type: 'deflect' });
      }
    }
    this.arrows = this.arrows.filter((a) => a.target !== -1 && a.x > this.x - 600);
  }

  private hurt(cause: 'javelin' | 'sentry' = 'javelin') {
    this.hits++;
    this.stumble = 0.55;
    this.invulnerable = 0.9;
    this.targetLead = Math.max(CAUGHT_LEAD, this.targetLead - this.step);
    if (this.targetLead - CAUGHT_LEAD < 0.5) this.targetLead = CAUGHT_LEAD;
    this.events.push({ type: 'hit', cause });
  }

  /**
   * A sentry in the road. Right answer: with the sword David strikes him
   * aside; without it, David leaps past his spear. Wrong answer: the sentry
   * strikes David, and the pursuer closes in.
   */
  private updateSentry(dt = 0) {
    const p = this.pendingSentry;
    if (!p) return;
    const gap = p.w.x - this.x;
    if (p.w.kind === 'raid' && this.raid(p.w, p.correct, gap, dt)) return;
    // Searchers on the road (levels 5 and 6), answered wrong: they run at the line for a man
    if ((p.w.kind === 'hide' || p.w.kind === 'ring') && !p.correct && this.seize(p.w, gap, dt, searcherX(p.w, this.x))) return;
    if (p.correct && p.w.kind === 'sentry' && !this.sword && gap < 60 && this.onGround) {
      this.vy = DAVID.jumpVelocity;
      this.onGround = false;
      this.events.push({ type: 'jump' });
    }
    if (gap > 18) return;
    this.pendingSentry = null;
    p.w.at = this.time;
    if (p.correct) {
      p.w.sentry = 'beaten';
      this.dodges++;
      if (p.w.kind === 'raid') {
        this.events.push({ type: 'rout' });
        // More men rally to David (the band grows toward six hundred, 23:13)
        if (this.band !== null) this.band = Math.min(BAND_MAX, this.band + BAND_GAIN);
      } else if (p.w.kind === 'hide' || p.w.kind === 'ring' || p.w.kind === 'post') {
        this.events.push({ type: 'evade' });
      } else {
        if (this.sword) this.swingT = 0.4;
        this.events.push({ type: 'strike', sword: this.sword });
      }
    } else {
      p.w.sentry = 'struck';
      // One of David's men falls in his place, if any run with him
      const man = this.followers.filter((f) => f.state === 'joined').sort((a, b) => a.x - b.x)[0];
      if (man) {
        man.state = 'fallen';
        man.fall = -1; // struck from ahead
        this.hits++;
        this.repack();
        this.events.push({ type: 'lost' });
      } else this.hurt('sentry');
    }
  }

  /**
   * A raiding party in the road (level 4). Right: as they come in range, David and every man
   * running with him loose an arrow up the road at the three raiders, who fall; their donkey
   * bolts. Wrong, with men behind David: the raiders and the donkey charge down the road past
   * him at the line, seize the hindmost man and carry him off to the left. Returns true while
   * it is still playing out (the usual settling waits).
   */
  private raid(w: Waystone, correct: boolean, gap: number, dt: number): boolean {
    if (correct) {
      if (this.archer && w.volleyAt === undefined && gap < RAID_RANGE) {
        const men = this.followers.filter((f) => f.state === 'joined').sort((a, b) => b.x - a.x);
        const shooters = [null, ...men];
        w.volleyAt = this.time;
        w.volley = [];
        // Every raider gets an arrow; every man looses one (David the rest, if he is alone)
        const n = Math.max(3, shooters.length);
        for (let i = 0; i < n; i++) {
          const who = shooters[i % shooters.length];
          const round = Math.floor(i / shooters.length);
          const delay = round * 0.32 + (who ? 0.06 + (i % 3) * 0.05 : 0);
          const release = delay + 0.1;
          const x0 = (who ? who.x : this.x) + 8 + this.speed * release;
          w.volley.push({ x0, h0: 20, raider: i % 3, delay: release, flight: Math.max(0.3, (w.x + 20 + (i % 3) * 20 - x0) / 520) });
          if (who) who.shootT = 0.55 + delay;
          else if (round === 0) this.shootT = 0.55;
          else this.shotsDue.push(delay);
        }
        this.shotsDue.sort((a, b) => a - b);
        this.shootDir = 1;
        this.events.push({ type: 'shoot' });
      }
      return false;
    }
    // Wrong: with no men to take, the raiders strike David himself (the usual settling)
    return this.seize(w, gap, dt, w.x + 20);
  }

  /**
   * A wrong answer where the enemy waits ahead and men run behind David: the enemy charge down
   * the road at the line and seize the hindmost man (level 4's raiders carry him off; level 5
   * and 6's searchers hold him on his knees and point out David). `from` is where their leader
   * is when they set off. Returns true while it is playing out; false to settle as usual (no men).
   */
  private seize(w: Waystone, gap: number, dt: number, from: number): boolean {
    const target = this.followers.filter((f) => f.state === 'joined').sort((a, b) => a.x - b.x)[0];
    if (!target && w.chargeAt === undefined) return false;
    if (w.chargeAt === undefined) {
      if (gap > RAID_CHARGE_RANGE) return true;
      w.chargeAt = this.time;
      w.raidX = from;
    }
    w.raidX! -= RAID_CHARGE_SPEED * dt;
    const man = target;
    if (man && w.raidX! <= man.x + 8) {
      man.state = 'taken';
      w.grabAt = this.time;
      w.grabX = w.raidX;
      w.carried = man.seed;
      w.sentry = 'struck';
      w.at = this.time;
      this.pendingSentry = null;
      this.hits++;
      this.repack();
      this.events.push({ type: 'lost' });
    } else if (!man) {
      // The man they ran for is gone already: they make off empty-handed
      w.sentry = 'struck';
      w.at = this.time;
      w.grabAt = this.time;
      w.grabX = w.raidX;
      this.pendingSentry = null;
    }
    return true;
  }

  private updateJump(dt: number) {
    if (this.onGround) return;
    this.vy -= DAVID.gravity * dt;
    this.h += this.vy * dt;
    if (this.h <= 0) {
      this.h = 0;
      this.vy = 0;
      this.onGround = true;
      this.events.push({ type: 'land' });
    }
  }

  private updateWaystones() {
    if (this.activeWaystone || this.pendingThrow !== null || this.pendingSentry || this.javelins.some((j) => !j.stuck)) return;
    // Saul is closing for the catch: no more questions.
    if (this.targetLead <= CAUGHT_LEAD) return;
    for (const w of this.waystones) {
      if (w.state === 'waiting' && this.x >= w.x - QUESTION_TRIGGER) {
        w.state = 'active';
        this.targetScale = QUESTION_TIME_SCALE;
        this.questionLeft = this.questionTotal = QUESTION_SECONDS;
        if (w.kind === 'spear') {
          this.saulWindup = WINDUP;
          this.events.push({ type: 'windup' });
        }
        this.events.push({ type: 'question', waystone: w });
        break;
      }
    }
  }

  drainEvents() {
    const e = this.events;
    this.events = [];
    return e;
  }
}
