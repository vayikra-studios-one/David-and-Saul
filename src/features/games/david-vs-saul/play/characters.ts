/**
 * Procedural character figures.
 *
 * Every figure is a dark silhouette with a coloured rim light, drawn from a
 * tiny skeleton, so poses and run cycles cost no image assets. Coordinates
 * are world units with the origin at the feet; up is negative y.
 */

export type Pose =
  | 'stand' | 'run' | 'jump' | 'duck' | 'stumble' | 'windup' | 'kneel' | 'look' | 'sway' | 'bless' | 'fallen' | 'throw'
  | 'sit' | 'shoot' | 'weep' | 'embrace' | 'mad' | 'wave' | 'swing' | 'bow' | 'point' | 'give'
  | 'scratch' | 'shrug' | 'headbang' | 'eat' | 'cower' | 'ride' | 'walk' | 'raise' | 'prone' | 'supine' | 'crawl'
  /** Running (or standing, with no phase) with the sling whirling round over the head. */
  | 'whirl'
  /** On one knee, bowing (amount 0 upright → 1 bowed low). */
  | 'kneelbow';
export type Kind =
  | 'david' | 'saul' | 'woman' | 'prophet' | 'samuel'
  | 'jonathan' | 'lad' | 'soldier' | 'abner' | 'priest' | 'doeg' | 'achish' | 'servant' | 'sentry' | 'guest'
  | 'follower' | 'jesse' | 'mother' | 'brother' | 'moabking' | 'ziphite' | 'goliath';
export type Held = 'sling' | 'harp' | 'javelin' | 'staff' | 'tambourine' | 'bow' | 'sword' | 'bread' | 'bundle' | 'cloth' | 'royalSpear' | 'jug' | null;

export interface FigureSpec {
  kind: Kind;
  pose: Pose;
  /** Run cycle phase in radians. */
  phase?: number;
  /** Seconds, for idle motion. */
  t?: number;
  facing?: 1 | -1;
  held?: Held;
  /** 0–1: how far a windup has progressed. */
  amount?: number;
  alpha?: number;
  /** Extra glow for emphasis (Saul's anger). */
  glow?: number;
  /** Which of a kind's looks (the women: see WOMAN_LOOKS). */
  variant?: number;
}

const INK = '#07090c';

/** Exported for captions: a speaker's words take their figure's colour. */
export const STYLE: Record<Kind, { scale: number; rim: string; accent: string; robe: number }> = {
  david: { scale: 1, rim: 'rgba(165, 222, 238, 0.95)', accent: '#7dd3e6', robe: 0 },
  saul: { scale: 1.12, rim: 'rgba(238, 136, 98, 0.95)', accent: '#e2734f', robe: 0.3 },
  woman: { scale: 0.94, rim: 'rgba(214, 206, 190, 0.8)', accent: '#b9ab92', robe: 1 },
  prophet: { scale: 1.02, rim: 'rgba(200, 214, 222, 0.75)', accent: '#9fb3bd', robe: 1 },
  jonathan: { scale: 1.02, rim: 'rgba(236, 204, 128, 0.95)', accent: '#e6c46a', robe: 0.2 },
  lad: { scale: 0.76, rim: 'rgba(190, 214, 222, 0.85)', accent: '#b8cdd4', robe: 0.1 },
  soldier: { scale: 1.04, rim: 'rgba(214, 150, 112, 0.9)', accent: '#c7835a', robe: 0.05 },
  abner: { scale: 1.06, rim: 'rgba(214, 150, 112, 0.9)', accent: '#c7835a', robe: 0.3 },
  priest: { scale: 1.0, rim: 'rgba(238, 236, 226, 0.95)', accent: '#ece9dc', robe: 1.2 },
  doeg: { scale: 1.1, rim: 'rgba(196, 128, 176, 0.92)', accent: '#b67bb4', robe: 0.5 },
  achish: { scale: 1.06, rim: 'rgba(196, 176, 236, 0.92)', accent: '#b49ad8', robe: 0.9 },
  servant: { scale: 1.0, rim: 'rgba(176, 192, 204, 0.82)', accent: '#9fb3bd', robe: 0.6 },
  sentry: { scale: 1.02, rim: 'rgba(222, 176, 110, 0.9)', accent: '#d8a86a', robe: 0.05 },
  /** One of the men who gathered to David at Adullam (1 Samuel 22:2): rough cloaks, headbands. */
  follower: { scale: 0.98, rim: 'rgba(196, 206, 170, 0.85)', accent: '#aebd8a', robe: 0.25 },
  /** Jesse, David's father: an old man, white-bearded. */
  jesse: { scale: 1.0, rim: 'rgba(236, 226, 200, 0.95)', accent: '#e8dcb8', robe: 1.1 },
  /** David's mother. */
  mother: { scale: 0.92, rim: 'rgba(230, 190, 206, 0.9)', accent: '#e0a8c0', robe: 1.1 },
  /** David's brothers. */
  brother: { scale: 1.02, rim: 'rgba(150, 206, 222, 0.8)', accent: '#8ec4d4', robe: 0.3 },
  /** The king of Moab. */
  moabking: { scale: 1.08, rim: 'rgba(236, 150, 120, 0.92)', accent: '#e0906a', robe: 1.0 },
  /** A man at Saul's table. */
  guest: { scale: 1.0, rim: 'rgba(214, 196, 170, 0.78)', accent: '#bfa98a', robe: 0.7 },
  /** Men of Ziph, who told Saul where David was hiding (23:19): hill shepherds in striped headcloths. */
  ziphite: { scale: 0.98, rim: 'rgba(246, 214, 140, 0.98)', accent: '#e9c06a', robe: 0.45 },
  /** Goliath of Gath, for the credits: six cubits and a span (17:4). */
  goliath: { scale: 1.8, rim: 'rgba(222, 176, 110, 0.92)', accent: '#d8a86a', robe: 0.1 },
  /** Samuel: an old man in a mantle (1 Samuel 28:14), lit warm white. */
  samuel: { scale: 1.0, rim: 'rgba(246, 236, 210, 0.98)', accent: '#f3e4b8', robe: 1.35 },
};

type P = [number, number];

/**
 * The women each look different, as the men do: a head covering of their own (a long veil, a
 * wrapped headcloth with its tail behind, braided hair under a band, a veil with a coin band at
 * the brow, a high knot of hair), their own colour, height and robe, and some wear earrings.
 */
type WomanHead = 'veil' | 'wrap' | 'braid' | 'coins' | 'knot';
const WOMAN_LOOKS: { head: WomanHead; rim: string; accent: string; scale: number; robe: number; earrings: boolean }[] = [
  { head: 'veil', rim: 'rgba(214, 206, 190, 0.85)', accent: '#b9ab92', scale: 0.94, robe: 1, earrings: false },
  { head: 'wrap', rim: 'rgba(232, 160, 150, 0.9)', accent: '#e0907e', scale: 0.92, robe: 0.85, earrings: true },
  { head: 'braid', rim: 'rgba(236, 196, 120, 0.9)', accent: '#e2b25e', scale: 0.89, robe: 0.75, earrings: false },
  { head: 'coins', rim: 'rgba(130, 210, 196, 0.88)', accent: '#7cc8b8', scale: 0.95, robe: 1.25, earrings: true },
  { head: 'knot', rim: 'rgba(196, 170, 236, 0.9)', accent: '#b49ad8', scale: 0.97, robe: 0.95, earrings: true },
];
const womanLook = (spec: FigureSpec) => WOMAN_LOOKS[(((spec.variant ?? 0) % WOMAN_LOOKS.length) + WOMAN_LOOKS.length) % WOMAN_LOOKS.length];
/** A figure's style, with a woman's own look applied. */
export function styleOf(spec: FigureSpec) {
  const st = STYLE[spec.kind];
  if (spec.kind !== 'woman') return st;
  const l = womanLook(spec);
  return { scale: l.scale, rim: l.rim, accent: l.accent, robe: l.robe };
}

function drawWomanHead(ctx: CanvasRenderingContext2D, s: Skeleton, spec: FigureSpec) {
  const [hx, hy] = s.head;
  const [sx, sy] = s.shoulder;
  const l = womanLook(spec);
  ctx.beginPath();
  if (l.head === 'veil') {
    ctx.moveTo(hx - 5, hy - 1);
    ctx.quadraticCurveTo(hx - 1, hy - 8, hx + 4.5, hy - 2);
    ctx.lineTo(sx - 5, sy + 6);
  } else if (l.head === 'wrap') {
    // A wrapped headcloth, taller at the crown, its tail hanging down the back
    ctx.moveTo(hx - 4.8, hy);
    ctx.quadraticCurveTo(hx - 3.5, hy - 9, hx + 3, hy - 7.5);
    ctx.quadraticCurveTo(hx + 5.5, hy - 5, hx + 4.6, hy - 1.5);
    ctx.lineTo(hx - 3, hy - 1);
    ctx.quadraticCurveTo(hx - 6.5, hy + 4, hx - 6, sy + 3);
    ctx.lineTo(hx - 4, sy + 1);
  } else if (l.head === 'braid') {
    // Bare hair with a long braid down the back
    ctx.moveTo(hx - 4.6, hy + 1);
    ctx.quadraticCurveTo(hx - 3, hy - 5.6, hx + 3.8, hy - 2.6);
    ctx.lineTo(hx - 3, hy + 1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const by = hy + 1 + i * 2.6;
      ctx.ellipse(hx - 4.6 - i * 0.25, by, 1.25, 1.5, 0.3, 0, Math.PI * 2);
    }
  } else if (l.head === 'coins') {
    // A veil falling wide to the shoulders, a band of coins at the brow (drawn with the accents)
    ctx.moveTo(hx - 5.4, hy - 0.5);
    ctx.quadraticCurveTo(hx - 1, hy - 8.4, hx + 4.8, hy - 2.4);
    ctx.lineTo(hx + 1, hy - 1);
    ctx.lineTo(sx - 7, sy + 8);
    ctx.lineTo(sx - 3, sy + 7);
  } else {
    // Hair drawn up into a knot on the crown
    ctx.arc(hx - 1.6, hy - 5.4, 2.4, 0, Math.PI * 2);
    ctx.moveTo(hx - 4.6, hy);
    ctx.quadraticCurveTo(hx - 2, hy - 5.4, hx + 3.8, hy - 2.8);
    ctx.lineTo(hx - 4, hy + 1.5);
  }
  ctx.closePath();
  ctx.fill();
}

function drawWomanAccents(ctx: CanvasRenderingContext2D, s: Skeleton, spec: FigureSpec) {
  const [hx, hy] = s.head;
  const l = womanLook(spec);
  ctx.save();
  ctx.fillStyle = l.accent;
  ctx.strokeStyle = l.accent;
  if (l.earrings) {
    ctx.beginPath();
    ctx.arc(hx + 0.6, hy + 3.2, 0.75, 0, Math.PI * 2);
    ctx.fill();
  }
  if (l.head === 'coins') {
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(hx - 2.6 + i * 1.5, hy - 3.6 + Math.abs(i - 2) * 0.35, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (l.head === 'braid') {
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(hx, hy, 4.4, Math.PI * 1.1, Math.PI * 1.85);
    ctx.stroke();
  } else if (l.head === 'wrap') {
    ctx.lineWidth = 0.7;
    ctx.globalAlpha *= 0.8;
    ctx.beginPath();
    ctx.moveTo(hx - 4.2, hy - 3);
    ctx.quadraticCurveTo(hx, hy - 6.5, hx + 4.2, hy - 4.2);
    ctx.stroke();
  } else if (l.head === 'knot') {
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(hx - 3.6, hy - 6.6);
    ctx.lineTo(hx + 0.4, hy - 4.2);
    ctx.stroke();
  }
  // A girdle at the waist
  ctx.globalAlpha *= 0.75;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(s.hip[0] - 4, s.hip[1] - 2.5);
  ctx.lineTo(s.hip[0] + 4, s.hip[1] - 2.5);
  ctx.stroke();
  ctx.restore();
}

interface Skeleton {
  hip: P;
  shoulder: P;
  head: P;
  legs: [P, P, P][]; // hip, knee, foot
  arms: [P, P, P][]; // shoulder, elbow, hand
  lean: number;
}

const polar = (o: P, len: number, a: number): P => [o[0] + Math.sin(a) * len, o[1] + Math.cos(a) * len];

function skeleton(spec: FigureSpec): Skeleton {
  const p = spec.phase ?? 0;
  const t = spec.t ?? 0;
  const amt = spec.amount ?? 0;
  let hipY = -22;
  let lean = 0;
  const legAngles: [number, number][] = [];
  const armAngles: [number, number][] = [];

  switch (spec.pose) {
    case 'whirl': {
      // Legs as in the run (still when there is no phase), the sling arm up over the head.
      lean = spec.phase === undefined ? 0.04 : 0.16;
      for (const side of [0, 1]) {
        const q = p + side * Math.PI;
        const thigh = spec.phase === undefined ? (side ? -0.12 : 0.18) : Math.sin(q) * 0.7;
        const knee = spec.phase === undefined ? 0.1 : 0.25 + Math.max(0, -Math.cos(q)) * 1.05;
        legAngles.push([thigh, thigh - knee]);
      }
      // `amount` 0–1 after the stone has gone: the arm follows through over the top, out toward the target
      const f = Math.min(1, amt);
      armAngles.push([-2.75 - 1.5 * f, -3.05 - 1.15 * f], [0.7, 1.2]);
      hipY = -22 + (spec.phase === undefined ? 0 : Math.abs(Math.cos(p)) * 1.2);
      break;
    }
    case 'run': {
      lean = 0.2;
      for (const side of [0, 1]) {
        const q = p + side * Math.PI;
        const thigh = Math.sin(q) * 0.85;
        const knee = 0.25 + Math.max(0, -Math.cos(q)) * 1.25;
        legAngles.push([thigh, thigh - knee]);
        armAngles.push([-Math.sin(q) * 0.9, -Math.sin(q) * 0.9 + 1.2]);
      }
      hipY = -22 + Math.abs(Math.cos(p)) * 1.4;
      break;
    }
    case 'walk': {
      // An upright, searching walk: short strides, arms swinging low
      lean = 0.05;
      for (const side of [0, 1]) {
        const q = p + side * Math.PI;
        const thigh = Math.sin(q) * 0.42;
        const knee = 0.08 + Math.max(0, -Math.cos(q)) * 0.5;
        legAngles.push([thigh, thigh - knee]);
        armAngles.push([-Math.sin(q) * 0.35, -Math.sin(q) * 0.35 + 0.25]);
      }
      hipY = -22 + Math.abs(Math.cos(p)) * 0.6;
      break;
    }
    case 'jump':
      lean = 0.12;
      legAngles.push([0.9, -0.4], [-0.25, -1.3]);
      armAngles.push([-1.9, -1.2], [0.9, 2.0]);
      hipY = -24;
      break;
    case 'duck':
      lean = 1.05;
      hipY = -11;
      for (const side of [0, 1]) {
        const q = p + side * Math.PI;
        legAngles.push([0.9 + Math.sin(q) * 0.5, -0.6 + Math.sin(q) * 0.4]);
        armAngles.push([1.6 + Math.sin(q) * 0.3, 2.2]);
      }
      break;
    case 'stumble':
      lean = 0.65;
      hipY = -20;
      legAngles.push([0.9, -0.2], [-0.6, -1.4]);
      armAngles.push([2.4, 2.9], [-2.2, -1.6]);
      break;
    case 'windup':
      lean = -0.12 * amt;
      legAngles.push([0.35, 0.35], [-0.3, -0.3]);
      armAngles.push([-2.6 * amt - 0.2, -2.2 * amt - 0.4], [0.5, 1.2]);
      break;
    case 'kneel':
      lean = 0.35;
      hipY = -12;
      legAngles.push([1.55, 0.1], [-0.2, -1.6]);
      armAngles.push([0.5, 0.2], [0.2, 0.1]);
      break;
    case 'kneelbow':
      // One knee down, the other foot planted; he bows from the hips, hands toward the ground
      lean = 0.2 + amt * 0.95;
      hipY = -12;
      legAngles.push([1.55, 0.1], [-0.2, -1.6]);
      armAngles.push([0.5 + amt * 0.9, 0.3 + amt * 1.1], [0.3 + amt * 0.8, 0.2 + amt * 1.0]);
      break;
    case 'look':
      lean = -0.08;
      legAngles.push([0.12, 0.12], [-0.1, -0.1]);
      armAngles.push([0.3, 1.1], [-0.2, 0.9]);
      break;
    case 'sway': {
      const s = Math.sin(t * 3.1) * 0.12;
      lean = s * 0.5;
      legAngles.push([0.08, 0.08], [-0.08, -0.08]);
      armAngles.push([-2.4 + s * 3, -2.9 + s * 3], [0.2, 0.6]);
      break;
    }
    case 'throw': {
      // Follow-through: from the drawn-back windup (amount 0) to the arm swept forward (1).
      lean = -0.12 + 0.45 * amt;
      hipY = -22 + amt * 1.5;
      legAngles.push([0.25 + 0.35 * amt, 0.1 + 0.1 * amt], [-0.3 - 0.2 * amt, -0.35 - 0.2 * amt]);
      armAngles.push([-2.8 + 4.3 * amt, -2.6 + 4.4 * amt], [0.5 - 0.6 * amt, 1.2 - 0.4 * amt]);
      break;
    }
    case 'sit':
      // Seated on a cushion at a low table.
      hipY = -8;
      lean = 0.05;
      legAngles.push([1.45, 0.15], [1.35, 0.3]);
      armAngles.push([1.1, 1.6], [0.8, 1.4]);
      break;
    case 'shoot': {
      // Bow held out in the far hand; near hand draws the string (amount 0–1), then releases.
      lean = -0.05;
      legAngles.push([0.3, 0.3], [-0.3, -0.3]);
      armAngles.push([1.57 - 0.9 * amt, 1.57 - 2.2 * amt], [1.57, 1.57]);
      break;
    }
    case 'weep':
      // Head bowed, a hand to the face.
      lean = 0.28;
      legAngles.push([0.08, 0.08], [-0.08, -0.08]);
      armAngles.push([2.1, 3.5], [0.4, 0.9]);
      break;
    case 'embrace':
      lean = 0.18;
      legAngles.push([0.15, 0.15], [-0.15, -0.15]);
      armAngles.push([1.45, 2.3], [1.35, 2.2]);
      break;
    case 'mad': {
      // Scrabbling at the gate doors (1 Samuel 21:13): arms up, jittering.
      const j1 = Math.sin(t * 17) * 0.35;
      const j2 = Math.sin(t * 13 + 1) * 0.35;
      lean = 0.1 + Math.sin(t * 7) * 0.08;
      hipY = -21 + Math.abs(Math.sin(t * 9)) * 1.2;
      legAngles.push([0.25 + Math.sin(t * 5) * 0.15, 0.1], [-0.2, -0.35]);
      armAngles.push([2.5 + j1, 3.0 + j2], [2.3 + j2, 2.9 + j1]);
      break;
    }
    case 'wave': {
      // Waving someone away.
      const w = Math.sin(t * 9) * 0.35;
      lean = -0.05;
      legAngles.push([0.08, 0.08], [-0.08, -0.08]);
      armAngles.push([2.2 + w, 2.9 + w], [0.2, 0.5]);
      break;
    }
    case 'swing':
      // A sword stroke: from raised behind (amount 0) to down and forward (1).
      lean = 0.15 + 0.2 * amt;
      legAngles.push([0.55, 0.2], [-0.5, -0.6]);
      armAngles.push([-2.4 + 3.9 * amt, -2.2 + 3.9 * amt], [0.6, 1.1]);
      break;
    case 'bow':
      // Bowing low (1 Samuel 20:41).
      lean = 1.0 * (amt || 1);
      hipY = -21;
      legAngles.push([0.1, 0.1], [-0.05, -0.05]);
      armAngles.push([1.3, 1.4], [1.1, 1.3]);
      break;
    case 'point':
      lean = -0.03;
      legAngles.push([0.12, 0.12], [-0.1, -0.1]);
      armAngles.push([1.6, 1.6], [0.2, 0.5]);
      break;
    case 'raise':
      // The near hand held high, showing what it holds (the corner of Saul's robe, 1 Samuel 24:11).
      lean = -0.06;
      legAngles.push([0.12, 0.12], [-0.1, -0.1]);
      armAngles.push([2.75, 2.95], [0.25, 0.55]);
      break;
    case 'give':
      // Both hands held out, offering.
      lean = 0.12;
      legAngles.push([0.1, 0.1], [-0.08, -0.08]);
      armAngles.push([1.2, 1.7], [1.1, 1.6]);
      break;
    case 'scratch': {
      // Puzzled: scratching the head with the near hand.
      const j = Math.sin(t * 14) * 0.22;
      lean = -0.04;
      legAngles.push([0.1, 0.1], [-0.1, -0.1]);
      armAngles.push([2.35, 3.95 + j], [0.2, 0.5]);
      break;
    }
    case 'shrug':
      // Both hands turned up: "where did he go?"
      lean = -0.06;
      hipY = -22.5;
      legAngles.push([0.12, 0.12], [-0.1, -0.1]);
      // Elbows out to either side, forearms and palms turned up: one arm before him, one behind
      armAngles.push([0.85, 2.35], [-0.85, -2.3]);
      break;
    case 'headbang': {
      // On his knees, striking his own head with both hands (amount 0 hands raised → 1 struck):
      // the arms lift high, then come down with the fists on top of the head.
      lean = 0.12 + 0.18 * amt;
      hipY = -12;
      legAngles.push([1.55, 0.1], [-0.2, -1.6]);
      armAngles.push([2.9 - 0.3 * amt, 2.9 + 1.48 * amt], [2.75 - 0.25 * amt, 2.8 + 1.5 * amt]);
      break;
    }
    case 'eat': {
      // Seated at table, lifting bread or a cup now and then.
      const lift = Math.max(0, Math.sin(t * 1.4));
      hipY = -8;
      lean = 0.08;
      legAngles.push([1.45, 0.15], [1.35, 0.3]);
      armAngles.push([1.1 + lift * 0.9, 1.6 + lift * 1.7], [0.8, 1.4]);
      break;
    }
    case 'ride': {
      // Seated astride, legs hanging down the animal's sides, swaying with its gait.
      const b = Math.sin((spec.phase ?? 0) * 2) * 0.04;
      hipY = -6;
      lean = 0.05 + b;
      legAngles.push([0.75, -0.25], [0.6, -0.35]);
      armAngles.push([0.9, 1.6], [0.7, 1.4]);
      break;
    }
    case 'cower':
      // Seated, flinching down with arms over the head.
      hipY = -8;
      lean = 0.85;
      legAngles.push([1.45, 0.15], [1.35, 0.3]);
      armAngles.push([2.7, 3.5], [2.4, 3.2]);
      break;
    case 'bless': {
      // Leaning on a staff, the far hand raised toward the one arriving.
      const s = Math.sin(t * 1.6) * 0.05;
      lean = 0.1;
      legAngles.push([0.08, 0.08], [-0.08, -0.08]);
      armAngles.push([0.35, 0.5], [2.0 + s, 2.35 + s]);
      break;
    }
    case 'prone':
      // Struck down: flat on the face, head the way the blow was travelling, arms flung forward.
      lean = Math.PI / 2 - 0.04;
      hipY = -4.4;
      legAngles.push([-1.5, -1.56], [-1.42, -1.62]);
      armAngles.push([1.62, 1.72], [1.5, 1.8]);
      break;
    case 'supine':
      // Asleep on the back, arms at the sides, one knee a little raised.
      lean = Math.PI / 2 - 0.08;
      hipY = -4.6;
      legAngles.push([-1.5, -1.6], [-1.15, -1.9]);
      armAngles.push([-1.45, -1.52], [-1.38, -1.6]);
      break;
    case 'crawl': {
      // On hands and knees, creeping forward: thighs down, shins back along the ground, arms down to the ground.
      const q = Math.sin(p);
      lean = 1.25;
      hipY = -11;
      legAngles.push([0.1 + q * 0.18, -1.45], [0.1 - q * 0.18, -1.45]);
      armAngles.push([0.32 - q * 0.22, 0.18 - q * 0.22], [0.32 + q * 0.22, 0.18 + q * 0.22]);
      break;
    }
    case 'fallen':
      // Thrown down on one side after the capture.
      lean = 1.25;
      hipY = -6;
      legAngles.push([1.45, 1.1], [1.2, 0.6]);
      armAngles.push([2.6, 2.9], [1.4, 2.2]);
      break;
    default:
      if (spec.kind === 'samuel') lean = 0.1;
      legAngles.push([0.08, 0.08], [-0.08, -0.08]);
      armAngles.push([0.15, 0.6], [-0.12, 0.3]);
  }

  const hip: P = [0, hipY];
  const up: P = [Math.sin(lean) * 14, -Math.cos(lean) * 14];
  const shoulder: P = [hip[0] + up[0], hip[1] + up[1]];
  const head: P = [shoulder[0] + Math.sin(lean) * 6 + 0.8, shoulder[1] - Math.cos(lean) * 6];

  // Legs point down: angle 0 = straight down, positive = forward.
  const legs = legAngles.map(([a1, a2]) => {
    const k = polar(hip, 11, a1);
    const f = polar(k, 11.5, a2);
    return [hip, k, f] as [P, P, P];
  });
  // Arms: angle 0 = straight down, positive = forward, negative = back/up behind.
  const arms = armAngles.map(([a1, a2]) => {
    const e = polar(shoulder, 8.5, a1);
    const h = polar(e, 8.5, a2);
    return [shoulder, e, h] as [P, P, P];
  });
  return { hip, shoulder, head, legs, arms, lean };
}

function limb(ctx: CanvasRenderingContext2D, pts: [P, P, P], w: number) {
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.lineTo(pts[1][0], pts[1][1]);
  ctx.lineTo(pts[2][0], pts[2][1]);
  ctx.stroke();
}

/**
 * Every spear in the game has the shape of Saul's spear (26:7): a dark wooden shaft, a broad
 * leaf-shaped bronze head, and a red tassel at the head's foot. Drawn along +x with its tip at
 * the origin and its butt at -len; `u` is the size of a unit, `sway` swings the tassel.
 */
export function drawSpear(ctx: CanvasRenderingContext2D, len: number, u: number, sway = 0, tassel = '#e2734f') {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3a2418';
  ctx.lineWidth = Math.max(1.1, 1.6 * u);
  ctx.beginPath();
  ctx.moveTo(-len * u, 0);
  ctx.lineTo(-8.5 * u, 0);
  ctx.stroke();
  ctx.fillStyle = '#e2a04f';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-7 * u, -2.6 * u);
  ctx.lineTo(-9.5 * u, 0);
  ctx.lineTo(-7 * u, 2.6 * u);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 226, 160, 0.8)';
  ctx.lineWidth = Math.max(0.5, 0.5 * u);
  ctx.beginPath();
  ctx.moveTo(-0.6 * u, 0);
  ctx.lineTo(-8.5 * u, 0);
  ctx.stroke();
  ctx.strokeStyle = tassel;
  ctx.lineWidth = Math.max(0.8, 1.1 * u);
  ctx.beginPath();
  ctx.moveTo(-10 * u, 0);
  ctx.quadraticCurveTo(-12 * u, (3 + sway) * u, -15 * u, (4.5 + sway * 1.5) * u);
  ctx.stroke();
  ctx.restore();
}

/** How fast the sling goes round over David's head (radians a second). */
export const SLING_SPIN = 17;
/**
 * Where the sling's pouch is, whirling over the head, in the figure's own units (y up is
 * negative, before its size and facing are applied): the stone leaves from here.
 */
export function slingPouch(spec: FigureSpec): [number, number] {
  const s = skeleton({ ...spec, pose: 'whirl', amount: 0 });
  const hand = s.arms[0][2];
  const a = (spec.t ?? 0) * SLING_SPIN;
  const st = STYLE[spec.kind];
  return [(hand[0] + Math.cos(a) * 10) * st.scale, (hand[1] + Math.sin(a) * 10 * 0.42) * st.scale];
}

function robe(ctx: CanvasRenderingContext2D, s: Skeleton, spec: FigureSpec, flare: number) {
  const { hip, shoulder, lean } = s;
  const nx = Math.cos(lean);
  const ny = Math.sin(lean);
  if (spec.pose === 'prone' || spec.pose === 'supine' || spec.pose === 'crawl') {
    // Lying (or on all fours): the robe runs along the body toward the feet, not down to the ground.
    const ax = Math.sin(lean);
    const ay = -Math.cos(lean);
    const len = 6 + flare * 7;
    const w = 3.6 + flare * 1.2;
    ctx.beginPath();
    ctx.moveTo(shoulder[0] - nx * 4, shoulder[1] - ny * 4);
    ctx.lineTo(shoulder[0] + nx * 3.4, shoulder[1] + ny * 3.4);
    ctx.lineTo(hip[0] - ax * len + nx * w, hip[1] - ay * len + ny * w);
    ctx.lineTo(hip[0] - ax * len - nx * w, hip[1] - ay * len - ny * w);
    ctx.closePath();
    ctx.fill();
    return;
  }
  const hemDrop = 10 + flare * 9;
  const sway = spec.pose === 'run' ? Math.sin((spec.phase ?? 0) * 2) * 1.2 : 0;
  const w0 = 4.2;
  const w1 = 6 + flare * 3.5;
  ctx.beginPath();
  ctx.moveTo(shoulder[0] - nx * w0, shoulder[1] - ny * w0);
  ctx.lineTo(shoulder[0] + nx * w0, shoulder[1] + ny * w0);
  ctx.lineTo(hip[0] + w1 + sway, hip[1] + hemDrop);
  ctx.lineTo(hip[0] - w1 - 2 + sway, hip[1] + hemDrop + 0.5);
  ctx.closePath();
  ctx.fill();
}

function drawBody(ctx: CanvasRenderingContext2D, s: Skeleton, spec: FigureSpec, fill: string) {
  const st = styleOf(spec);
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Far limbs, body, near limbs
  limb(ctx, s.legs[1], 4.2);
  limb(ctx, s.arms[1], 3.4);
  robe(ctx, s, spec, st.robe);
  limb(ctx, s.legs[0], 4.4);
  ctx.beginPath();
  ctx.arc(s.head[0], s.head[1], 4.3, 0, Math.PI * 2);
  ctx.fill();
  // Head covering for women and prophets
  if (spec.kind === 'woman') drawWomanHead(ctx, s, spec);
  else if (spec.kind === 'prophet' || spec.kind === 'samuel' || spec.kind === 'doeg' || spec.kind === 'mother' || spec.kind === 'jesse') {
    ctx.beginPath();
    ctx.moveTo(s.head[0] - 5, s.head[1] - 1);
    ctx.quadraticCurveTo(s.head[0] - 1, s.head[1] - 8, s.head[0] + 4.5, s.head[1] - 2);
    ctx.lineTo(s.shoulder[0] - 5, s.shoulder[1] + 6);
    ctx.closePath();
    ctx.fill();
  }
  limb(ctx, s.arms[0], 3.6);
}

function drawHeld(ctx: CanvasRenderingContext2D, s: Skeleton, spec: FigureSpec, color: string, rim: string) {
  const hand = s.arms[0][2];
  ctx.lineCap = 'round';
  if (spec.held === 'sling') {
    // Two cords from the hand to a leather pouch. Whirling: the pouch goes round over the head
    // (an ellipse, seen from the side), with a faint trail. Thrown: the cords swing forward and
    // the pouch opens empty.
    const len = 10;
    // Let go while whirling: the cords swing on forward and down, the pouch empty
    const loosed = spec.pose === 'whirl' && (spec.amount ?? 0) > 0;
    // Not whirling or throwing: it hangs still from the hand, swaying a little
    const hanging = spec.pose !== 'whirl' && spec.pose !== 'throw';
    const thrown = spec.pose === 'throw' || loosed || hanging;
    const a = hanging
      ? Math.PI / 2 + Math.sin((spec.t ?? 0) * 3) * 0.12
      : loosed
      ? Math.min(1, spec.amount ?? 0) * Math.PI * 0.5
      : spec.pose === 'throw'
        ? -Math.PI / 2 + Math.min(1, (spec.amount ?? 0) * 1.4) * Math.PI * 0.95
        : (spec.t ?? 0) * SLING_SPIN;
    const px = hand[0] + Math.cos(a) * len;
    const py = hand[1] + Math.sin(a) * len * (thrown ? 1 : 0.42);
    if (!thrown) {
      ctx.save();
      ctx.strokeStyle = rim;
      ctx.globalAlpha *= 0.28;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(hand[0], hand[1], len, len * 0.42, 0, a - 1.6, a - 0.15);
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = rim;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(hand[0], hand[1]);
    ctx.lineTo(px - Math.sin(a) * 1.1, py + Math.cos(a) * 0.5);
    ctx.moveTo(hand[0], hand[1]);
    ctx.lineTo(px + Math.sin(a) * 1.1, py - Math.cos(a) * 0.5);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(px, py, 1.9, 1.3, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.6;
    ctx.stroke();
    if (!thrown || (spec.pose === 'throw' && (spec.amount ?? 0) < 0.55)) {
      // The stone in the pouch
      ctx.fillStyle = '#d9d2c4';
      ctx.beginPath();
      ctx.arc(px, py, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spec.held === 'javelin') {
    const a = spec.kind === 'goliath' && (spec.pose === 'stand' || spec.pose === 'stumble') ? (spec.pose === 'stumble' ? 0.9 : -0.3) : spec.pose === 'windup' ? -0.35 - (spec.amount ?? 0) * 0.25 : spec.pose === 'run' ? 0.22 : spec.pose === 'crawl' ? 0.05 : -1.35;
    const len = 44;
    // Gripped a little behind the middle; the tassel hangs down whatever the angle
    ctx.save();
    ctx.translate(hand[0] + Math.cos(a) * len * 0.55, hand[1] + Math.sin(a) * len * 0.55);
    ctx.rotate(a);
    drawSpear(ctx, len, 1, Math.sin((spec.t ?? 0) * 2) * 0.4 + Math.cos(a) * 0.5);
    ctx.restore();
  } else if (spec.held === 'harp') {
    // A small lyre: two arms, a yoke and strings.
    ctx.save();
    ctx.translate(hand[0] + 1, hand[1] - 5);
    ctx.rotate(-0.25);
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.quadraticCurveTo(-6, -2, -3.5, -8);
    ctx.moveTo(4, 6);
    ctx.quadraticCurveTo(6, -2, 3.5, -8);
    ctx.moveTo(-5, -7);
    ctx.lineTo(5, -7);
    ctx.moveTo(-4, 6);
    ctx.lineTo(4, 6);
    ctx.stroke();
    ctx.globalAlpha *= 0.6;
    ctx.lineWidth = 0.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 1.3, 6);
      ctx.lineTo(i * 1.3, -7);
      ctx.stroke();
    }
    ctx.restore();
  } else if (spec.held === 'staff') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hand[0] + 1, hand[1] - 20);
    ctx.lineTo(hand[0] + 1, 0);
    ctx.stroke();
  } else if (spec.held === 'bow') {
    // A short recurve bow in the far hand; the string runs to the near hand while drawing.
    const bh = s.arms[1][2];
    const draw = spec.pose === 'shoot' ? spec.amount ?? 0 : 0;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bh[0] - 2, bh[1] - 11);
    ctx.quadraticCurveTo(bh[0] + 5, bh[1], bh[0] - 2, bh[1] + 11);
    ctx.stroke();
    ctx.globalAlpha *= 0.7;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(bh[0] - 2, bh[1] - 11);
    if (draw > 0.05) ctx.lineTo(hand[0], hand[1]);
    ctx.lineTo(bh[0] - 2, bh[1] + 11);
    ctx.stroke();
    ctx.globalAlpha = spec.alpha ?? 1;
  } else if (spec.held === 'sword') {
    // Goliath's sword (21:9), drawn as Ahimelech handed it over: a broad pale blade with a
    // cross-guard in the bearer's colour and a short dark grip. Held point-up and forward;
    // a swing cuts down through the sentry and back.
    const a = spec.pose === 'swing' ? -1.2 + Math.sin((spec.amount ?? 0) * Math.PI) * 1.9 : spec.pose === 'run' || spec.pose === 'jump' ? -0.95 : -1.25;
    ctx.save();
    ctx.translate(hand[0], hand[1]);
    ctx.rotate(a + Math.PI / 2);
    // blade (up from the guard), with a faint edge of light
    ctx.fillStyle = 'rgba(214, 208, 194, 0.95)';
    ctx.beginPath();
    ctx.moveTo(-2, -1.6);
    ctx.lineTo(-2, -22);
    ctx.lineTo(0, -25);
    ctx.lineTo(2, -22);
    ctx.lineTo(2, -1.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(-0.4, -21, 0.8, 18);
    // cross-guard and grip
    ctx.fillStyle = rim;
    ctx.fillRect(-3.2, -1.6, 6.4, 1.3);
    ctx.fillStyle = color;
    ctx.fillRect(-0.9, -0.3, 1.8, 4);
    ctx.restore();
  } else if (spec.held === 'royalSpear') {
    // Saul's spear, carried away (26:12): held upright
    ctx.save();
    ctx.translate(hand[0] + 2.4, hand[1] - 50);
    ctx.rotate(-Math.PI / 2 + 0.04);
    drawSpear(ctx, 66, 1, Math.sin((spec.t ?? 0) * 2) * 0.4);
    ctx.restore();
  } else if (spec.held === 'jug') {
    // Saul's jug of water, carried by its handle (hanging below the hand)
    drawJug(ctx, hand[0] - 1, hand[1] + 13, 0.95, rim);
  } else if (spec.held === 'cloth') {
    // A torn corner of a robe: a small fringed triangle hanging from the hand.
    ctx.fillStyle = 'rgba(214, 120, 96, 0.95)';
    ctx.beginPath();
    ctx.moveTo(hand[0] - 3, hand[1]);
    ctx.lineTo(hand[0] + 4, hand[1] + 1);
    ctx.lineTo(hand[0] - 1, hand[1] + 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  } else if (spec.held === 'bread') {
    ctx.fillStyle = 'rgba(226, 196, 140, 0.95)';
    for (const [ox, oy] of [[0, -2], [2.5, 0], [-1.5, 1.5]]) {
      ctx.beginPath();
      ctx.ellipse(hand[0] + ox, hand[1] + oy, 3, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spec.held === 'bundle') {
    // The sword wrapped in a cloth (1 Samuel 21:9).
    ctx.save();
    ctx.translate(hand[0], hand[1]);
    ctx.rotate(-0.4);
    ctx.fillStyle = 'rgba(210, 204, 190, 0.9)';
    ctx.fillRect(-2, -18, 4, 24);
    ctx.fillStyle = rim;
    ctx.fillRect(-3.2, 5, 6.4, 1.2);
    ctx.restore();
  } else if (spec.held === 'tambourine') {
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(hand[0], hand[1] - 1, 3.6, 3.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/**
 * Saul's cape is a real piece of cloth: a chain of points (Verlet), pinned at the shoulders, pulled
 * down by gravity and pushed back by the air he runs through, with a little gusting turbulence.
 * It keeps its own state from frame to frame (per canvas), so it lags when he starts, swings and
 * settles when he stops, and flutters while he runs. The cloth stays behind his back and above the ground.
 */
const CAPE_N = 9;
interface Cloth {
  p: P[];
  o: P[];
  last: number;
  air: number;
}
const cloths = new WeakMap<HTMLCanvasElement | OffscreenCanvas, Map<string, Cloth>>();

function stepCloth(c: Cloth, anchor: P, wind: number, seg: number, now: number) {
  let dt = (now - c.last) / 1000;
  c.last = now;
  if (dt <= 0) return;
  dt = Math.min(dt, 0.05);
  // The air eases toward the speed he is going, as cloth does not know at once that he has stopped
  c.air += (wind - c.air) * Math.min(1, dt * 3);
  const G = 180;
  const DRAG = 8;
  const steps = Math.ceil(dt / (1 / 120));
  const h = dt / steps;
  const tt = now / 1000;
  for (let k = 0; k < steps; k++) {
    for (let i = 1; i < c.p.length; i++) {
      const [x, y] = c.p[i];
      const [ox, oy] = c.o[i];
      const vx = (x - ox) / h;
      const vy = (y - oy) / h;
      const u = i / CAPE_N;
      // The air relative to him: from in front, so it pushes back; gusts make it flutter
      const gust = 1 + 0.35 * Math.sin(tt * 2.3 + u * 2) * Math.sin(tt * 0.9 + 1.7);
      const wx = -c.air * 30 * gust + Math.sin(tt * 1.3) * 2;
      const wy = (c.air * 22 + 3) * Math.sin(tt * (6 + c.air * 8) - u * 6.5) * u;
      const ax = DRAG * (wx - vx);
      const ay = G + DRAG * (wy - vy);
      c.o[i] = [x, y];
      c.p[i] = [x + (x - ox) * 0.985 + ax * h * h, y + (y - oy) * 0.985 + ay * h * h];
    }
    c.p[0] = [anchor[0], anchor[1]];
    for (let it = 0; it < 6; it++) {
      for (let i = 1; i < c.p.length; i++) {
        const a = c.p[i - 1];
        const b = c.p[i];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const d = Math.hypot(dx, dy) || 1e-6;
        const f = (d - seg) / d;
        if (i === 1) c.p[i] = [b[0] - dx * f, b[1] - dy * f];
        else {
          c.p[i - 1] = [a[0] + dx * f * 0.5, a[1] + dy * f * 0.5];
          c.p[i] = [b[0] - dx * f * 0.5, b[1] - dy * f * 0.5];
        }
      }
      for (let i = 1; i < c.p.length; i++) {
        // Behind his back, and never through the ground
        const [x, y] = c.p[i];
        c.p[i] = [Math.min(x, anchor[0] + 0.4 - (i / CAPE_N) * 0.6), Math.min(y, -0.8)];
      }
    }
  }
}

function drawCape(ctx: CanvasRenderingContext2D, s: Skeleton, spec: FigureSpec, st: (typeof STYLE)[Kind]) {
  if (spec.pose === 'prone' || spec.pose === 'supine' || spec.pose === 'crawl' || spec.pose === 'fallen') return;
  const wind = spec.pose === 'run' ? 1 : spec.pose === 'walk' ? 0.45 : spec.pose === 'throw' || spec.pose === 'windup' ? 0.3 : 0.08;
  const N = CAPE_N;
  const len = 27;
  const seg = len / N;
  const [sx, sy] = s.shoulder;
  const anchor: P = [sx - 1.5, sy + 0.5];
  let byKey = cloths.get(ctx.canvas);
  if (!byKey) cloths.set(ctx.canvas, (byKey = new Map()));
  const key = `${spec.kind}:${spec.facing ?? 1}:${spec.alpha ?? 1}`;
  const now = performance.now();
  let c = byKey.get(key);
  if (!c || now - c.last > 400) {
    // Start hanging the way the air would already have it
    const lean = Math.atan2(wind * 30 * 8, 180);
    const pts: P[] = Array.from({ length: N + 1 }, (_, i) => [anchor[0] - Math.sin(lean) * seg * i, anchor[1] + Math.cos(lean) * seg * i]);
    c = { p: pts, o: pts.map((q) => [q[0], q[1]] as P), last: now, air: wind };
    byKey.set(key, c);
  }
  stepCloth(c, anchor, wind, seg, now);
  const spine = c.p;
  const normals: P[] = [];
  for (let i = 0; i <= N; i++) {
    const a = spine[Math.min(N, i + 1)];
    const b = spine[Math.max(0, i - 1)];
    const dx = a[0] - b[0];
    const dy = a[1] - b[1];
    const l = Math.hypot(dx, dy) || 1;
    normals.push([-dy / l, dx / l]);
  }
  // Half the cloth's width at each point: narrow at the clasp, full at the hem
  const half = (i: number) => 1.6 + (i / N) * (3.6 + c.air * 1.2);
  const edgeA: P[] = spine.map((p, i) => [p[0] + normals[i][0] * half(i), p[1] + normals[i][1] * half(i)]);
  const edgeB: P[] = spine.map((p, i) => [p[0] - normals[i][0] * half(i), p[1] - normals[i][1] * half(i)]);
  ctx.save();
  ctx.fillStyle = 'rgba(128, 38, 22, 0.97)';
  ctx.strokeStyle = st.accent;
  ctx.lineWidth = 0.7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(sx + 1.5, sy - 0.8);
  edgeA.forEach((p, i) => (i === 0 ? ctx.lineTo(p[0], p[1]) : ctx.quadraticCurveTo(edgeA[i - 1][0], edgeA[i - 1][1], (edgeA[i - 1][0] + p[0]) / 2, (edgeA[i - 1][1] + p[1]) / 2)));
  // The hem: a soft scallop between the two corners
  const ha = edgeA[N];
  const hb = edgeB[N];
  const end = spine[N];
  ctx.lineTo(ha[0], ha[1]);
  ctx.quadraticCurveTo(end[0] + (end[0] - spine[N - 1][0]) * 0.6, end[1] + (end[1] - spine[N - 1][1]) * 0.6, hb[0], hb[1]);
  for (let i = N - 1; i >= 0; i--) {
    const p = edgeB[i];
    const q = edgeB[i + 1];
    ctx.quadraticCurveTo(q[0], q[1], (q[0] + p[0]) / 2, (q[1] + p[1]) / 2);
  }
  ctx.lineTo(sx + 1, sy + 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // A fold along the middle of the cloth, catching the light
  ctx.globalAlpha *= 0.45;
  ctx.beginPath();
  ctx.moveTo(spine[1][0], spine[1][1]);
  for (let i = 2; i <= N; i++) ctx.lineTo(spine[i][0], spine[i][1]);
  ctx.stroke();
  ctx.restore();
}

/** Draw a figure with its feet at (x, y) in world units; `k` is px per unit. */
export function drawFigure(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, spec: FigureSpec) {
  const st = styleOf(spec);
  const s = skeleton(spec);
  ctx.save();
  ctx.globalAlpha = spec.alpha ?? 1;
  ctx.translate(x, y);
  ctx.scale(k * st.scale * (spec.facing ?? 1), k * st.scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 0.5, 9, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (spec.glow) {
    ctx.shadowColor = st.accent;
    ctx.shadowBlur = 18 * spec.glow;
  }
  // Saul's royal cloak hangs behind him, and streams out in the wind when he runs.
  if (spec.kind === 'saul') drawCape(ctx, s, spec, st);

  // Rim light: the silhouette offset toward the moon, drawn first.
  ctx.save();
  ctx.translate(0.9, -0.7);
  drawBody(ctx, s, spec, st.rim);
  ctx.restore();
  ctx.shadowBlur = 0;
  drawBody(ctx, s, spec, INK);

  // Character accents
  ctx.lineCap = 'round';
  if (spec.kind === 'woman') drawWomanAccents(ctx, s, spec);
  if (spec.kind === 'david') {
    // Sash across the tunic
    ctx.strokeStyle = st.accent;
    ctx.globalAlpha *= 0.85;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(s.shoulder[0] - 2.5, s.shoulder[1] + 1);
    ctx.lineTo(s.hip[0] + 3, s.hip[1] - 1);
    ctx.stroke();
    ctx.globalAlpha = spec.alpha ?? 1;
  }
  if (spec.kind === 'saul') {
    // A circlet (the cloak is drawn behind the body, in drawCape)
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(s.head[0], s.head[1], 4.4, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  if (spec.kind === 'samuel') {
    // White beard and the edge of the mantle
    const dir = Math.cos(s.lean);
    const [hx, hy] = s.head;
    ctx.fillStyle = '#efe7d3';
    ctx.shadowColor = 'rgba(246, 230, 190, 0.8)';
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.moveTo(hx - 0.5 * dir, hy + 1);
    ctx.quadraticCurveTo(hx + 6.5 * dir, hy + 1.5, hx + 4.5 * dir, hy + 8);
    ctx.quadraticCurveTo(hx + 3 * dir, hy + 13, hx + 1.5 * dir, hy + 15);
    ctx.quadraticCurveTo(hx + 0.2 * dir, hy + 9, hx - 2 * dir, hy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = st.accent;
    ctx.globalAlpha *= 0.7;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(s.shoulder[0] - 5, s.shoulder[1] + 2);
    ctx.lineTo(s.hip[0] - 11, s.hip[1] + 21);
    ctx.stroke();
    ctx.globalAlpha = spec.alpha ?? 1;
  }
  const [hx, hy] = s.head;
  if (spec.kind === 'soldier' || spec.kind === 'abner') {
    // Bronze helmet with a crest
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(hx, hy, 4.7, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx - 3, hy - 5.2);
    ctx.quadraticCurveTo(hx, hy - 9, hx + 3, hy - 5.2);
    ctx.stroke();
  }
  if (spec.kind === 'sentry' || spec.kind === 'achish' || spec.kind === 'servant') {
    // Philistine feathered headdress: a band with upright plumes
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = spec.kind === 'servant' ? 0.7 : 1;
    ctx.beginPath();
    ctx.arc(hx, hy, 4.6, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    const n = spec.kind === 'achish' ? 7 : spec.kind === 'sentry' ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.15 + (0.7 * i) / (n - 1));
      const bx = hx + Math.cos(a) * 4.6;
      const by = hy + Math.sin(a) * 4.6;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a) * (spec.kind === 'achish' ? 5 : 3.5), by + Math.sin(a) * (spec.kind === 'achish' ? 5 : 3.5));
      ctx.stroke();
    }
    if (spec.kind === 'achish') {
      // A king's robe edge
      ctx.globalAlpha *= 0.7;
      ctx.beginPath();
      ctx.moveTo(s.shoulder[0] + 4, s.shoulder[1] + 2);
      ctx.lineTo(s.hip[0] + 8, s.hip[1] + 18);
      ctx.stroke();
      ctx.globalAlpha = spec.alpha ?? 1;
    }
  }
  if (spec.kind === 'jonathan') {
    // A prince's circlet and a quiver on his back
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(hx, hy, 4.4, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(s.shoulder[0] - 4, s.shoulder[1] - 3);
    ctx.lineTo(s.shoulder[0] - 1, s.shoulder[1] + 10);
    ctx.stroke();
  }
  if (spec.kind === 'priest') {
    // Linen turban and the ephod's breastpiece
    ctx.fillStyle = st.rim;
    ctx.beginPath();
    ctx.ellipse(hx, hy - 3.5, 4.8, 2.6, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(214, 190, 120, 0.85)';
    ctx.fillRect(s.shoulder[0] + 0.5, s.shoulder[1] + 3, 3.4, 3.4);
  }
  if (spec.kind === 'jesse') {
    // A long white beard
    const dir = Math.cos(s.lean);
    ctx.fillStyle = '#ece4cf';
    ctx.beginPath();
    ctx.moveTo(hx - 0.5 * dir, hy + 1);
    ctx.quadraticCurveTo(hx + 6 * dir, hy + 2, hx + 3.5 * dir, hy + 9);
    ctx.quadraticCurveTo(hx + 2 * dir, hy + 12, hx + 1 * dir, hy + 13);
    ctx.quadraticCurveTo(hx - 0.5 * dir, hy + 7, hx - 2 * dir, hy + 3);
    ctx.closePath();
    ctx.fill();
  }
  if (spec.kind === 'follower' || spec.kind === 'brother') {
    // A cloth headband; some carry a sling, some a staff
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hx - 4.4, hy - 1.2);
    ctx.lineTo(hx + 4.4, hy - 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx - 4.2, hy - 1);
    ctx.quadraticCurveTo(hx - 7, hy + 1, hx - 8, hy + 4 + Math.sin((spec.phase ?? 0) * 2) * 1.2);
    ctx.stroke();
  }
  if (spec.kind === 'ziphite') {
    // A striped headcloth falling to the shoulder, and a sling at the belt
    const dir = Math.cos(s.lean) >= 0 ? 1 : -1;
    ctx.fillStyle = st.accent;
    ctx.beginPath();
    ctx.ellipse(hx, hy - 1.8, 5.2, 3.6, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 4.8 * dir, hy - 1.5);
    ctx.quadraticCurveTo(hx - 7.5 * dir, hy + 3, hx - 6.5 * dir, hy + 8 + Math.sin((spec.phase ?? 0) * 2) * 0.8);
    ctx.lineTo(hx - 3.8 * dir, hy + 6.5);
    ctx.quadraticCurveTo(hx - 4.4 * dir, hy + 2, hx - 2.5 * dir, hy - 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(80, 52, 30, 0.75)';
    ctx.lineWidth = 0.7;
    for (const yy of [-3.4, -1.6]) {
      ctx.beginPath();
      ctx.moveTo(hx - 4.6, hy + yy);
      ctx.lineTo(hx + 4.6, hy + yy);
      ctx.stroke();
    }
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(s.hip[0] + 2, s.hip[1] - 1);
    ctx.quadraticCurveTo(s.hip[0] + 5, s.hip[1] + 6, s.hip[0] + 3, s.hip[1] + 11);
    ctx.stroke();
  }
  if (spec.kind === 'moabking') {
    // A tall crown and a rich robe edge
    ctx.fillStyle = st.accent;
    ctx.beginPath();
    ctx.moveTo(hx - 4, hy - 3.2);
    ctx.lineTo(hx - 3.2, hy - 9);
    ctx.lineTo(hx - 1.2, hy - 5.8);
    ctx.lineTo(hx, hy - 10);
    ctx.lineTo(hx + 1.4, hy - 5.8);
    ctx.lineTo(hx + 3.4, hy - 9);
    ctx.lineTo(hx + 4.2, hy - 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = st.accent;
    ctx.globalAlpha *= 0.7;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(s.shoulder[0] + 4, s.shoulder[1] + 2);
    ctx.lineTo(s.hip[0] + 8, s.hip[1] + 18);
    ctx.stroke();
    ctx.globalAlpha = spec.alpha ?? 1;
  }
  if (spec.kind === 'doeg') {
    // A dark beard under the hood
    ctx.fillStyle = 'rgba(40, 30, 40, 0.95)';
    ctx.beginPath();
    ctx.moveTo(hx + 1, hy + 1.5);
    ctx.lineTo(hx + 5, hy + 3);
    ctx.lineTo(hx + 1.5, hy + 8);
    ctx.closePath();
    ctx.fill();
  }
  drawHeld(ctx, s, spec, INK, st.rim);
  ctx.restore();
}

/**
 * A donkey, walking or trotting (phase advances with distance), facing right.
 * Origin at the ground under its middle; drawn at world scale `k`. Returns
 * the height of its back, where a rider sits.
 */
export function drawDonkey(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, opts: { phase: number; facing?: 1 | -1; alpha?: number; pack?: boolean; rim?: string; moving?: boolean }) {
  const p = opts.moving === false ? 0 : opts.phase;
  const rim = opts.rim ?? 'rgba(200, 190, 170, 0.75)';
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.translate(x, y);
  ctx.scale(k * (opts.facing ?? 1), k);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 0.5, 15, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();
  const bob = Math.abs(Math.sin(p)) * 0.8;
  const legs = (fill: string, dx: number, dy: number) => {
    ctx.strokeStyle = fill;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.4;
    for (const [lx, ph] of [[-9, 0], [-7, Math.PI], [8, Math.PI * 0.5], [10, Math.PI * 1.5]] as const) {
      const sw = Math.sin(p + ph) * (opts.moving === false ? 0 : 0.45);
      const kneeX = lx + Math.sin(sw) * 4;
      ctx.beginPath();
      ctx.moveTo(lx + dx, -14 - bob + dy);
      ctx.lineTo(kneeX + dx, -7 + dy);
      ctx.lineTo(kneeX + Math.sin(sw * 1.4) * 2 + dx, 0 + dy);
      ctx.stroke();
    }
  };
  const body = (fill: string, dx: number, dy: number) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(dx, -17 - bob + dy, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // neck and head
    ctx.beginPath();
    ctx.moveTo(9 + dx, -20 - bob + dy);
    ctx.lineTo(15 + dx, -28 - bob + dy);
    ctx.lineTo(20 + dx, -27 - bob + dy);
    ctx.lineTo(22 + dx, -22 - bob + dy);
    ctx.lineTo(18 + dx, -21 - bob + dy);
    ctx.lineTo(13 + dx, -15 - bob + dy);
    ctx.closePath();
    ctx.fill();
    // long ears
    ctx.beginPath();
    ctx.moveTo(15 + dx, -28 - bob + dy);
    ctx.lineTo(13 + dx, -35 - bob + dy);
    ctx.lineTo(16.5 + dx, -29 - bob + dy);
    ctx.lineTo(17 + dx, -36 - bob + dy);
    ctx.lineTo(18 + dx, -28 - bob + dy);
    ctx.fill();
    // tail
    ctx.strokeStyle = fill;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-12.5 + dx, -18 - bob + dy);
    ctx.quadraticCurveTo(-16 + dx, -14 + dy, -15 + dx, -9 + dy);
    ctx.stroke();
  };
  // rim, then ink
  legs(rim, 0.8, -0.6);
  body(rim, 0.8, -0.6);
  legs('#07090c', 0, 0);
  body('#07090c', 0, 0);
  if (opts.pack) {
    // saddle cloth
    ctx.fillStyle = '#5a3a2a';
    ctx.fillRect(-7, -23 - bob, 12, 6);
    ctx.fillStyle = 'rgba(230, 190, 120, 0.7)';
    ctx.fillRect(-7, -17.6 - bob, 12, 0.8);
  }
  ctx.restore();
  return 21 + bob;
}

/** The colour a character is drawn in (its rim light), for their spoken words. */
export const toneOf = (kind: Kind) => STYLE[kind].rim;

/**
 * A clay water jug of the time (1 Samuel 26:11): a round-shouldered body on a small foot, a
 * narrow neck with a flared rim, one loop handle from neck to shoulder, painted bands. `x, y`
 * is the foot; `s` the scale (1 at figure scale).
 */
export function drawJug(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rim = 'rgba(255, 220, 180, 0.5)') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#a8663f';
  ctx.beginPath();
  ctx.moveTo(-1.3, 0);
  ctx.bezierCurveTo(-4.6, -2.2, -4.4, -7.4, -2.6, -8.6);
  ctx.lineTo(-1.1, -10.2);
  ctx.lineTo(-1.1, -11.8);
  ctx.lineTo(-2.1, -12.8);
  ctx.lineTo(2.1, -12.8);
  ctx.lineTo(1.1, -11.8);
  ctx.lineTo(1.1, -10.2);
  ctx.lineTo(2.6, -8.6);
  ctx.bezierCurveTo(4.4, -7.4, 4.6, -2.2, 1.3, 0);
  ctx.closePath();
  ctx.fill();
  // Shade on the far side
  ctx.fillStyle = 'rgba(40, 20, 10, 0.28)';
  ctx.beginPath();
  ctx.moveTo(0.6, -0.2);
  ctx.bezierCurveTo(4.2, -2.2, 4.0, -7.2, 2.4, -8.4);
  ctx.lineTo(1.6, -8.4);
  ctx.bezierCurveTo(3.0, -6.6, 3.0, -2.6, 0.6, -0.2);
  ctx.fill();
  // Painted bands round the shoulder
  ctx.strokeStyle = 'rgba(244, 222, 186, 0.75)';
  ctx.lineWidth = 0.45;
  for (const [yy, w] of [[-6.6, 3.7], [-5.6, 3.95]] as const) {
    ctx.beginPath();
    ctx.moveTo(-w, yy);
    ctx.lineTo(w, yy);
    ctx.stroke();
  }
  // The handle: a loop from the neck down to the shoulder
  ctx.strokeStyle = '#8a5030';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(1.1, -11.2);
  ctx.bezierCurveTo(4.4, -11.4, 4.6, -8.4, 3.0, -7.6);
  ctx.stroke();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(-2.1, -12.8);
  ctx.lineTo(2.1, -12.8);
  ctx.stroke();
  ctx.restore();
}
