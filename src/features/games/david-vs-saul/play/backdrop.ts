/**
 * The living background: towns of flat-roofed houses of many heights, with
 * people on the roofs, washing on the lines, smoke from the ovens, diners in
 * lamplit windows and walkers in the lanes; villages on the far hills,
 * shepherds and olive groves between towns; clouds and birds by day. And the
 * palaces of Saul and Achish, hung with purple.
 *
 * Everything is procedural and deterministic per position (so it does not
 * flicker as the camera moves) and animated by time. World units, like the
 * rest of the renderer; `par` is a layer's parallax factor.
 */
import type { Renderer, Theme } from './render';

export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Mix two #rrggbb colours. */
export const mix = (a: string, b: string, k: number) => {
  const pa = a.match(/\w\w/g)!.map((h) => parseInt(h, 16));
  const pb = b.match(/\w\w/g)!.map((h) => parseInt(h, 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, '0')).join('');
};

/** 0 at night, 1 in full day. */
export const dayOf = (theme: Theme) => theme.day ?? (theme.sun ? 0.5 : 0);

// Dyed cloth on the lines and awnings: madder, indigo, saffron, undyed linen, purple.
const CLOTH = ['#8a3a2e', '#34507a', '#b08a3c', '#cfc6b0', '#5e3a6e', '#6f7f5a'];

// ─────────────────────────────────────────────── small people far off

type Walker = 'man' | 'woman' | 'jar' | 'child';

/** A small far-off person: a silhouette with a faint rim. `s` is height in px. */
function person(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, phase: number, moving: boolean, type: Walker, fill: string, rim: string, dir = 1, arm = 0) {
  const u = s / 10;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const step = moving ? Math.sin(phase) : 0;
  ctx.lineCap = 'round';
  ctx.strokeStyle = fill;
  ctx.lineWidth = Math.max(0.8, u * 0.9);
  // legs
  ctx.beginPath();
  ctx.moveTo(0, -u * 3.6);
  ctx.lineTo(step * u * 1.6, 0);
  ctx.moveTo(0, -u * 3.6);
  ctx.lineTo(-step * u * 1.6, 0);
  ctx.stroke();
  // robe
  ctx.fillStyle = fill;
  ctx.beginPath();
  const hem = type === 'woman' || type === 'jar' ? 1.2 : 2.6;
  ctx.moveTo(-u * 1.1, -u * 7.6);
  ctx.lineTo(u * 1.1, -u * 7.6);
  ctx.lineTo(u * 1.9, -u * hem);
  ctx.lineTo(-u * 1.9, -u * hem);
  ctx.closePath();
  ctx.fill();
  // head
  ctx.beginPath();
  ctx.arc(u * 0.2, -u * 8.8, u * 1.2, 0, Math.PI * 2);
  ctx.fill();
  // arm
  ctx.beginPath();
  ctx.moveTo(0, -u * 7.2);
  if (type === 'jar') ctx.lineTo(u * 0.6, -u * 10.4);
  else ctx.lineTo(Math.sin(arm) * u * 3, -u * 7.2 + Math.cos(arm) * u * 3);
  ctx.stroke();
  if (type === 'jar') {
    ctx.beginPath();
    ctx.ellipse(u * 0.2, -u * 11, u * 1.1, u * 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // rim light
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(0.5, u * 0.35);
  ctx.beginPath();
  ctx.arc(u * 0.2, -u * 8.8, u * 1.25, -Math.PI * 0.6, Math.PI * 0.2);
  ctx.moveTo(u * 1.1, -u * 7.6);
  ctx.lineTo(u * 1.9, -u * hem);
  ctx.stroke();
  ctx.restore();
}

/** A donkey, far off, with a pack. */
/**
 * A cactus by the road: a tall ribbed column with an arm or two, or a clump of prickly-pear
 * pads, darker than the hills, with a pale edge where the light catches it.
 */
function cactus(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, seed: number, fill: string) {
  const green = mix(fill, '#3f5a32', 0.55);
  ctx.save();
  ctx.fillStyle = green;
  ctx.strokeStyle = 'rgba(220, 230, 190, 0.28)';
  ctx.lineWidth = Math.max(0.6, 0.45 * k);
  if (hash(seed + 12) < 0.5) {
    // A ribbed column with arms
    const h = (16 + hash(seed + 13) * 10) * k;
    const w = 3.2 * k;
    const stem = (sx: number, sy: number, sw: number, sh: number) => {
      ctx.beginPath();
      ctx.moveTo(sx - sw / 2, sy);
      ctx.lineTo(sx - sw / 2, sy - sh + sw / 2);
      ctx.arc(sx, sy - sh + sw / 2, sw / 2, Math.PI, 0);
      ctx.lineTo(sx + sw / 2, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    stem(x, y, w, h);
    // Arms: out, then up
    const arms = hash(seed + 14) < 0.5 ? [-1, 1] : [hash(seed + 15) < 0.5 ? -1 : 1];
    for (const s of arms) {
      const ay = y - h * (0.38 + hash(seed + 16 + s) * 0.18);
      ctx.fillRect(x + (s < 0 ? -w * 1.9 : w * 0.3), ay - w * 0.7, w * 1.6, w * 0.8);
      stem(x + s * w * 1.6, ay - w * 0.2, w * 0.85, h * 0.32);
    }
    // Ribs
    ctx.beginPath();
    ctx.moveTo(x, y - 1 * k);
    ctx.lineTo(x, y - h + w);
    ctx.stroke();
  } else {
    // Prickly pear: flat oval pads growing out of one another
    const pads: [number, number, number][] = [
      [0, -4, 0],
      [-3.4, -10, -0.4],
      [3.2, -9.4, 0.35],
      [0.4, -15.6, 0.1],
    ];
    const n = 3 + (hash(seed + 17) < 0.5 ? 1 : 0);
    for (const [dx, dy, rot] of pads.slice(0, n)) {
      ctx.beginPath();
      ctx.ellipse(x + dx * k, y + dy * k, 2.8 * k, 4.2 * k, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // A few red fruits along the top pad
    ctx.fillStyle = 'rgba(190, 70, 70, 0.85)';
    for (const fx of [-1.4, 0.6, 2.2]) {
      ctx.beginPath();
      ctx.arc(x + (0.4 + fx) * k, y - (19.4 - Math.abs(fx) * 0.5) * k, 0.8 * k, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * A Nubian ibex, the wild goat of En-gedi (1 Samuel 24:2): a sandy body, pale belly, a dark
 * beard and long horns sweeping back in a ridged curve. `t` moves it a little (grazing, a look
 * round); `s` is the scale (k).
 */
export function ibex(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, dir: number, fill = '#9a7a52') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const graze = Math.sin(t * 0.5) > 0.35;
  ctx.strokeStyle = mix(fill, '#000000', 0.45);
  ctx.lineWidth = Math.max(0.7, 0.55 * s);
  ctx.beginPath();
  for (const lx of [-3.2, -2.2, 2.4, 3.2]) {
    ctx.moveTo(lx * s, -3.6 * s);
    ctx.lineTo(lx * s, 0);
  }
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(0, -5 * s, 4.4 * s, 2.1 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = mix(fill, '#f4ead8', 0.5);
  ctx.beginPath();
  ctx.ellipse(0, -3.8 * s, 3 * s, 0.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head (down to graze, or up)
  const hx = graze ? 5.6 : 5.0;
  const hy = graze ? -2.2 : -8.6;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(3.2 * s, -6.4 * s);
  ctx.lineTo(hx * s, hy * s);
  ctx.lineTo((hx + 1.4) * s, (hy + 0.9) * s);
  ctx.lineTo(4 * s, -4.6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse((hx + 0.6) * s, (hy + 0.4) * s, 1.3 * s, 0.8 * s, graze ? 1.1 : 0.35, 0, Math.PI * 2);
  ctx.fill();
  // Beard
  ctx.strokeStyle = mix(fill, '#000000', 0.55);
  ctx.beginPath();
  ctx.moveTo((hx + 1.2) * s, (hy + 1.1) * s);
  ctx.lineTo((hx + 1.0) * s, (hy + 2.2) * s);
  ctx.stroke();
  // Horns: a long ridged sweep back over the body
  ctx.strokeStyle = mix(fill, '#2a1c10', 0.6);
  ctx.lineWidth = Math.max(0.8, 0.75 * s);
  ctx.beginPath();
  ctx.moveTo(hx * s, (hy - 0.4) * s);
  ctx.quadraticCurveTo((hx - 1.2) * s, (hy - 5.6) * s, (hx - 4.4) * s, (hy - 3.4) * s);
  ctx.stroke();
  // Tail
  ctx.beginPath();
  ctx.moveTo(-4.2 * s, -6 * s);
  ctx.lineTo(-5 * s, -6.8 * s);
  ctx.stroke();
  ctx.restore();
}

/** A sheep: a woolly body of overlapping curls, a dark face (down to graze now and then), thin legs. */
function sheep(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, t: number, day: number, dir: number) {
  const wool = day > 0.3 ? 'rgba(232, 224, 206, 0.9)' : 'rgba(150, 156, 160, 0.75)';
  const dark = day > 0.3 ? 'rgba(52, 42, 36, 0.9)' : 'rgba(40, 40, 46, 0.8)';
  const graze = Math.sin(t * 0.7) > 0.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.strokeStyle = dark;
  ctx.lineWidth = Math.max(0.6, 0.45 * k);
  ctx.beginPath();
  for (const lx of [-1.6, -0.6, 1.0, 1.9]) {
    ctx.moveTo(lx * k, -1.6 * k);
    ctx.lineTo(lx * k, 0);
  }
  ctx.stroke();
  ctx.fillStyle = wool;
  for (const [cx, cy, rr] of [[-1.8, -2.6, 1.3], [-0.4, -3.1, 1.5], [1.1, -2.9, 1.4], [2.0, -2.4, 1.1], [0.2, -2.0, 1.4], [-1.3, -1.9, 1.1]]) {
    ctx.beginPath();
    ctx.arc(cx * k, cy * k, rr * k, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head and ear
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(3.3 * k, (graze ? -1.0 : -3.4) * k, 0.8 * k, 1.2 * k, graze ? 0.9 : 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2.7 * k, (graze ? -1.9 : -4.1) * k, 0.6 * k, 0.3 * k, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A cow grazing: a deep body, head down to the grass, short horns, tail swishing. */
function cow(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, t: number, fill: string, dir: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const hide = '#6a4630';
  ctx.strokeStyle = '#3a2618';
  ctx.lineWidth = Math.max(0.9, 0.9 * k);
  const step = Math.sin(t * 0.8) > 0.6 ? Math.sin(t * 4) * 0.6 * k : 0;
  ctx.beginPath();
  for (const lx of [-5.2, -3.8, 3.4, 4.6]) {
    ctx.moveTo(lx * k, -4 * k);
    ctx.lineTo(lx * k + (lx > 0 ? step : -step), 0);
  }
  ctx.stroke();
  ctx.fillStyle = hide;
  ctx.beginPath();
  ctx.ellipse(0, -6 * k, 6.6 * k, 3.2 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  // A pale patch on the flank
  ctx.fillStyle = 'rgba(232, 214, 186, 0.75)';
  ctx.beginPath();
  ctx.ellipse(-1.6 * k, -6.4 * k, 2 * k, 1.5 * k, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Neck down to the grass, the head grazing
  const chew = Math.sin(t * 3) * 0.3 * k;
  ctx.fillStyle = hide;
  ctx.beginPath();
  ctx.moveTo(5 * k, -8 * k);
  ctx.lineTo(8.4 * k, -2.6 * k + chew);
  ctx.lineTo(9.8 * k, -1.6 * k + chew);
  ctx.lineTo(7.4 * k, -4.6 * k);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(9.2 * k, -1.8 * k + chew, 1.4 * k, 1.9 * k, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(236, 222, 196, 0.9)';
  ctx.lineWidth = Math.max(0.6, 0.45 * k);
  ctx.beginPath();
  ctx.moveTo(8.2 * k, -3.2 * k + chew);
  ctx.lineTo(7.6 * k, -4.4 * k + chew);
  ctx.stroke();
  // Tail
  ctx.strokeStyle = hide;
  ctx.lineWidth = Math.max(0.6, 0.5 * k);
  ctx.beginPath();
  ctx.moveTo(-6.4 * k, -7 * k);
  ctx.quadraticCurveTo(-7.6 * k + Math.sin(t * 2.4) * 1.2 * k, -4 * k, -7 * k + Math.sin(t * 2.4) * 1.6 * k, -2 * k);
  ctx.stroke();
  ctx.restore();
  void fill;
}

function donkey(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, phase: number, fill: string, dir: number) {
  const u = s / 10;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  ctx.lineWidth = Math.max(0.7, u * 0.8);
  ctx.beginPath();
  ctx.ellipse(0, -u * 5, u * 4, u * 1.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(u * 3.4, -u * 5.6);
  ctx.lineTo(u * 5.6, -u * 7.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(u * 6, -u * 7.4, u * 1.3, u * 0.8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(u * 5.6, -u * 8);
  ctx.lineTo(u * 5.4, -u * 9.6);
  ctx.stroke();
  const st = Math.sin(phase) * u * 1.2;
  for (const lx of [-u * 2.8, u * 2.6]) {
    ctx.beginPath();
    ctx.moveTo(lx, -u * 4);
    ctx.lineTo(lx + st, 0);
    ctx.moveTo(lx, -u * 4);
    ctx.lineTo(lx - st, 0);
    ctx.stroke();
  }
  // pack
  ctx.fillRect(-u * 2.2, -u * 8.2, u * 3.6, u * 2.2);
  ctx.restore();
}

// ─────────────────────────────────────────────── sky life

/** Clouds drifting by day, and a flock of birds crossing now and then. */
export function drawSkyLife(r: Renderer, t: number) {
  const { ctx, view, theme } = r;
  const { w, groundY, k, camX } = view;
  const day = dayOf(theme);
  if (day > 0.1) {
    // Clouds: long soft banks, slowly drifting
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const span = w + 260 * k;
      const x = ((((hash(i + 500) * span - camX * k * 0.04 + t * (3 + hash(i) * 4) * k) % span) + span) % span) - 130 * k;
      const y = groundY * (0.12 + hash(i + 501) * 0.4);
      const cw = (40 + hash(i + 502) * 70) * k;
      const ch = (5 + hash(i + 503) * 6) * k;
      ctx.globalAlpha = (0.2 + hash(i + 504) * 0.18) * day;
      ctx.fillStyle = mix(theme.skyHorizon, '#ffffff', 0.75);
      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        ctx.ellipse(x + (j - 1.5) * cw * 0.28, y - Math.sin(j * 1.7) * ch * 0.5, cw * 0.32, ch * (0.7 + 0.3 * Math.sin(j * 2.1)), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    // Birds: a small flock every so often, wings beating
    const cycle = 26;
    const n = Math.floor(t / cycle);
    const u = (t % cycle) / 14;
    if (u < 1) {
      const dir = hash(n) < 0.5 ? 1 : -1;
      const baseY = groundY * (0.18 + hash(n + 1) * 0.3);
      ctx.strokeStyle = mix(theme.skyTop, '#000000', 0.5);
      ctx.lineWidth = Math.max(1, 0.6 * k);
      for (let b = 0; b < 5 + Math.floor(hash(n + 2) * 4); b++) {
        const bx = dir > 0 ? -40 * k + u * (w + 80 * k) : w + 40 * k - u * (w + 80 * k);
        const x = bx - dir * (b * 7 + hash(b + n) * 5) * k;
        const y = baseY + (Math.abs(b - 2) * 3 + hash(b * 3 + n) * 3) * k + Math.sin(t * 1.3 + b) * 2 * k;
        const flap = Math.sin(t * 9 + b * 1.7) * 1.8 * k;
        const s = 2.4 * k;
        ctx.beginPath();
        ctx.moveTo(x - s, y - flap);
        ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.2, x, y);
        ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.2, x + s, y - flap);
        ctx.stroke();
      }
    }
  }
}

// ─────────────────────────────────────────────── towns

interface House {
  x: number; // screen x of left edge
  w: number; // px
  h: number; // px
  i: number;
  upper?: { dx: number; w: number; h: number };
}

/**
 * One layer of town (or country) at parallax `par`. `far` layers are smaller,
 * hazier and busier with lights; near layers carry the detail.
 */
export function drawTownLayer(r: Renderer, par: number, t: number, far: boolean) {
  const { ctx, view, theme } = r;
  const { w, groundY, k, camX } = view;
  const day = dayOf(theme);
  const haze = far ? 0.32 : 0;
  const body = mix(theme.building, theme.skyHorizon, haze + day * (far ? 0.18 : 0.1));
  const edge = far ? 'rgba(230, 210, 180, 0.07)' : day > 0.3 ? 'rgba(255, 226, 180, 0.16)' : 'rgba(165, 222, 238, 0.1)';
  const rim = day > 0.3 ? 'rgba(255, 220, 170, 0.35)' : 'rgba(165, 222, 238, 0.28)';
  const cell = far ? 20 : 34;
  const lx0 = camX * par;
  const first = Math.floor(lx0 / cell) - 2;
  const last = Math.ceil((lx0 + w / k) / cell) + 2;
  const seed = far ? 1000 : 0;
  const inTownAt = (i: number) => {
    const trackX = (i * cell) / par;
    return trackX < r.townEnd || (trackX > r.secondTown[0] && trackX < r.secondTown[1]) || hamlet(trackX);
  };
  // Between the towns, a hamlet by the road every so often, so there are always people about.
  function hamlet(trackX: number) {
    if (r.townEnd > 1e8 || theme.wild) return false;
    const m = ((trackX % 1500) + 1500) % 1500;
    return m > 700 && m < 1100;
  }
  const base = groundY + (far ? -2 : 0) * k;

  // Houses of many heights: most low, some two storeys, a few towers.
  const houses: (House | null)[] = [];
  for (let i = first; i <= last; i++) {
    const hi = i + seed;
    if (!inTownAt(i) || hash(hi) > (far ? 0.95 : 0.86)) {
      houses.push(null);
      continue;
    }
    const x = (i * cell - lx0) * k;
    const bw = (far ? 16 + hash(hi + 1) * 10 : 24 + hash(hi + 1) * 18) * k;
    const kind = hash(hi + 2);
    let hu = kind < 0.45 ? 12 + hash(hi + 3) * 12 : kind < 0.85 ? 26 + hash(hi + 3) * 18 : 48 + hash(hi + 3) * 26;
    if (far) hu *= 1.25 + 0.5 * Math.sin(i * 0.23 + 1); // a hill town rises toward its centre
    const h: House = { x, w: bw, h: hu * k, i: hi };
    if (hash(hi + 4) < 0.35) h.upper = { dx: bw * (0.1 + hash(hi + 5) * 0.4), w: bw * (0.35 + hash(hi + 6) * 0.25), h: (8 + hash(hi + 7) * 12) * k };
    houses.push(h);
  }

  // Smoke first (behind the houses): ovens and hearths
  for (const hs of houses) {
    if (!hs || hash(hs.i + 8) > (far ? 0.18 : 0.14)) continue;
    const sx = hs.x + hs.w * 0.7;
    const sy = base - hs.h - (hs.upper?.h ?? 0);
    for (let p = 0; p < 5; p++) {
      const q = ((t * 0.18 + p / 5 + hash(hs.i) ) % 1);
      ctx.globalAlpha = (1 - q) * (far ? 0.12 : 0.18);
      ctx.fillStyle = day > 0.3 ? '#d8d2c8' : '#8a949c';
      ctx.beginPath();
      ctx.arc(sx + Math.sin(q * 4 + hs.i) * 4 * k + q * 10 * k, sy - q * 34 * k, (1.5 + q * 5) * k, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  for (let n = 0; n < houses.length; n++) {
    const hs = houses[n];
    if (!hs) continue;
    const top = base - hs.h;
    ctx.fillStyle = body;
    ctx.fillRect(hs.x, top, hs.w, hs.h);
    // Parapet
    ctx.fillRect(hs.x - 0.6 * k, top - 1.6 * k, hs.w + 1.2 * k, 1.6 * k);
    ctx.fillStyle = edge;
    ctx.fillRect(hs.x - 0.6 * k, top - 1.6 * k, hs.w + 1.2 * k, Math.max(1, 0.6 * k));
    if (hs.upper) {
      const ux = hs.x + hs.upper.dx;
      ctx.fillStyle = body;
      ctx.fillRect(ux, top - hs.upper.h, hs.upper.w, hs.upper.h);
      ctx.fillStyle = edge;
      ctx.fillRect(ux, top - hs.upper.h, hs.upper.w, Math.max(1, 0.6 * k));
    }
    // Towers get battlements
    if (hs.h > 46 * k) {
      ctx.fillStyle = body;
      for (let bx = hs.x; bx < hs.x + hs.w - 2 * k; bx += 5 * k) ctx.fillRect(bx, top - 4 * k, 2.6 * k, 3 * k);
    }

    // Windows
    const rows = Math.max(1, Math.floor(hs.h / ((far ? 11 : 14) * k)));
    for (let row = 0; row < rows; row++) {
      for (let c = 0; c < 3; c++) {
        const wi = hs.i * 7 + row * 3 + c;
        if (hash(wi + 20) > (far ? 0.45 : 0.4)) continue;
        const wx = hs.x + hs.w * (0.18 + c * 0.28);
        const wy = top + (5 + row * (far ? 11 : 14)) * k;
        const ww = (far ? 1.6 : 3.4) * k;
        const wh = (far ? 2.2 : 4.4) * k;
        if (wy + wh > base - 3 * k) continue;
        const lit = day < 0.35 ? hash(wi + 21) < 0.7 : hash(wi + 21) < 0.08;
        if (lit) {
          const flick = 0.75 + 0.25 * Math.sin(t * (3 + hash(wi) * 4) + wi);
          ctx.globalAlpha = flick * (far ? 0.8 : 1);
          ctx.fillStyle = theme.window;
          ctx.fillRect(wx, wy, ww, wh);
          // Diners: two heads at a lamp, one lifting a cup now and then
          if (!far && hash(wi + 22) < 0.35) {
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = '#0a0b0d';
            const bob = Math.sin(t * 1.4 + wi) * 0.3 * k;
            ctx.beginPath();
            ctx.arc(wx + ww * 0.28, wy + wh * 0.62 + bob, 0.85 * k, 0, Math.PI * 2);
            ctx.arc(wx + ww * 0.74, wy + wh * 0.66, 0.85 * k, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(wx, wy + wh * 0.82, ww, wh * 0.18);
            if (Math.sin(t * 0.7 + wi) > 0.6) ctx.fillRect(wx + ww * 0.45, wy + wh * 0.42, 0.5 * k, 1 * k);
          }
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = day > 0.3 ? mix(body, '#000000', 0.45) : mix(body, '#000000', 0.3);
          ctx.fillRect(wx, wy, ww, wh);
        }
      }
    }
    if (!far) {
      // Doorway at street level
      if (hash(hs.i + 30) < 0.6) {
        ctx.fillStyle = mix(body, '#000000', 0.5);
        const dx = hs.x + hs.w * (0.15 + hash(hs.i + 31) * 0.5);
        ctx.beginPath();
        ctx.moveTo(dx, base);
        ctx.lineTo(dx, base - 7 * k);
        ctx.arc(dx + 2.2 * k, base - 7 * k, 2.2 * k, Math.PI, 0);
        ctx.lineTo(dx + 4.4 * k, base);
        ctx.fill();
      }
      // An outside stair up to the roof
      if (hash(hs.i + 32) < 0.25 && hs.h > 20 * k) {
        ctx.strokeStyle = edge;
        ctx.lineWidth = Math.max(1, 0.8 * k);
        ctx.beginPath();
        ctx.moveTo(hs.x + hs.w, base);
        ctx.lineTo(hs.x + hs.w - Math.min(hs.w * 0.6, hs.h * 0.7), top + 1 * k);
        ctx.stroke();
      }
      // A rooftop booth with a cloth awning
      if (!hs.upper && hash(hs.i + 33) < 0.3) {
        const ax = hs.x + hs.w * 0.2;
        const aw = hs.w * 0.5;
        ctx.strokeStyle = body;
        ctx.lineWidth = Math.max(1, 0.7 * k);
        ctx.beginPath();
        ctx.moveTo(ax, top);
        ctx.lineTo(ax, top - 7 * k);
        ctx.moveTo(ax + aw, top);
        ctx.lineTo(ax + aw, top - 7 * k);
        ctx.stroke();
        ctx.fillStyle = CLOTH[Math.floor(hash(hs.i + 34) * CLOTH.length)];
        ctx.globalAlpha = 0.55 + day * 0.25;
        const flap = Math.sin(t * 2 + hs.i) * 0.8 * k;
        ctx.beginPath();
        ctx.moveTo(ax - 1 * k, top - 7 * k);
        ctx.lineTo(ax + aw + 1 * k, top - 7 * k);
        ctx.lineTo(ax + aw + 1 * k, top - 5 * k + flap);
        ctx.lineTo(ax - 1 * k, top - 5 * k - flap);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  // Washing lines strung between neighbouring roofs
  if (!far) {
    for (let n = 0; n + 1 < houses.length; n++) {
      const a = houses[n];
      const b = houses[n + 1];
      if (!a || !b || hash(a.i + 40) > 0.4) continue;
      const y0 = base - a.h + 3 * k;
      const y1 = base - b.h + 3 * k;
      const yl = Math.max(y0, y1);
      if (yl > base - 10 * k) continue;
      const x0 = a.x + a.w - 1 * k;
      const x1 = b.x + 1 * k;
      if (x1 - x0 < 4 * k) continue;
      const sag = 4 * k;
      ctx.strokeStyle = 'rgba(200, 190, 170, 0.35)';
      ctx.lineWidth = Math.max(0.6, 0.4 * k);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag * 2, x1, y1);
      ctx.stroke();
      const pieces = 2 + Math.floor(hash(a.i + 41) * 3);
      for (let p = 0; p < pieces; p++) {
        const u = (p + 1) / (pieces + 1);
        const px = x0 + (x1 - x0) * u;
        const py = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * (Math.max(y0, y1) + sag * 2) + u * u * y1;
        const cw = (2.4 + hash(a.i + p) * 2) * k;
        const ch = (3.5 + hash(a.i + p + 9) * 3) * k;
        const sway = Math.sin(t * 2.6 + p + a.i) * 0.9 * k;
        ctx.fillStyle = CLOTH[Math.floor(hash(a.i * 3 + p) * CLOTH.length)];
        ctx.globalAlpha = 0.6 + day * 0.3;
        ctx.beginPath();
        ctx.moveTo(px - cw / 2, py);
        ctx.lineTo(px + cw / 2, py);
        ctx.lineTo(px + cw / 2 + sway, py + ch);
        ctx.lineTo(px - cw / 2 + sway, py + ch);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  // People: on the roofs, and walking the lanes
  const pFill = mix(body, '#000000', 0.55);
  for (const hs of houses) {
    if (!hs) continue;
    const top = base - hs.h;
    const chance = far ? 0.12 : day > 0.3 ? 0.32 : 0.14;
    if (hash(hs.i + 50) < chance) {
      const walkU = 0.5 + 0.4 * Math.sin(t * (0.25 + hash(hs.i) * 0.3) + hs.i);
      const px = hs.x + hs.w * (0.15 + 0.7 * walkU);
      const moving = Math.abs(Math.cos(t * (0.25 + hash(hs.i) * 0.3) + hs.i)) > 0.3;
      const dir = Math.cos(t * (0.25 + hash(hs.i) * 0.3) + hs.i) > 0 ? 1 : -1;
      const type: Walker = hash(hs.i + 51) < 0.5 ? 'woman' : 'man';
      // Some shake out a rug or wave; others walk the roof
      const arm = hash(hs.i + 52) < 0.3 ? 2.2 + Math.sin(t * 6 + hs.i) * 0.5 : 0.3;
      person(ctx, px, top - (hs.upper && px > hs.x + hs.upper.dx && px < hs.x + hs.upper.dx + hs.upper.w ? hs.upper.h : 0), (far ? 5 : 9) * k, t * 6 + hs.i, moving, type, pFill, rim, dir, arm);
    }
  }
  if (!far) {
    // Lane walkers: each keeps their own pace, so the town feels alive as David runs by.
    const laneCell = 120;
    const lane0 = Math.floor(lx0 / laneCell) - 2;
    for (let i = lane0; i < lane0 + w / k / laneCell + 4; i++) {
      if (!inTownAt(Math.floor((i * laneCell) / cell)) || hash(i + 60) > 0.75) continue;
      const speed = (hash(i + 61) - 0.5) * 16;
      const wx = i * laneCell + ((t * speed) % laneCell);
      const x = (wx - lx0) * k;
      const typeR = hash(i + 62);
      const type: Walker = typeR < 0.3 ? 'jar' : typeR < 0.55 ? 'woman' : typeR < 0.8 ? 'man' : 'child';
      const s = (type === 'child' ? 6.5 : 9.5) * k;
      const dir = speed >= 0 ? 1 : -1;
      person(ctx, x, base, s, t * 7 + i, Math.abs(speed) > 1, type, pFill, rim, dir, 0.3);
      if (hash(i + 63) < 0.25) donkey(ctx, x + dir * 10 * k, base, 8 * k, t * 6 + i, pFill, dir);
    }
  }

  // Countryside: villages on the far hills; olive trees, shepherds and flocks nearer
  // (none by the Dead Sea, where the water fills the middle distance)
  for (let i = first; i <= last; i++) {
    if (inTownAt(i) || theme.sea) continue;
    const hi = i + seed;
    const x = (i * cell - lx0) * k;
    if (far) {
      // A village clustered on the hill every so often
      const v = Math.floor(i / 9);
      if (hash(v + 70) < 0.85 && i % 9 > 1 && i % 9 < 8) {
        const hu = (7 + hash(hi + 71) * 9) * k;
        const lift = (10 + Math.sin(v) * 6) * k;
        ctx.fillStyle = body;
        ctx.fillRect(x, base - lift - hu, 12 * k, hu + lift);
        if (day < 0.35 && hash(hi + 72) < 0.6) {
          ctx.fillStyle = theme.window;
          ctx.globalAlpha = 0.7;
          ctx.fillRect(x + 4 * k, base - lift - hu + 3 * k, 1.4 * k, 1.8 * k);
          ctx.globalAlpha = 1;
        }
      }
      continue;
    }
    const rr = hash(hi);
    const country = mix(theme.building, theme.skyHorizon, 0.18 + day * 0.1);
    if (theme.fields) {
      // Standing wheat, ripe for harvest, swaying: each stalk with its ear of grain and bristling
      // awns; sheaves stacked here and there, and now and then a cow grazing among it
      const n = 12;
      for (let j = 0; j < n; j++) {
        const gx = x + ((j + hash(hi * 13 + j) * 0.6) * cell * k) / n;
        const sway = Math.sin(t * 1.6 + (i * 7 + j) * 0.7) * 1.4 * k;
        const gh = (9 + hash(hi * 7 + j) * 5) * k;
        const tipX = gx + sway;
        const tipY = base - gh;
        ctx.strokeStyle = 'rgba(214, 178, 96, 0.8)';
        ctx.lineWidth = Math.max(0.8, 0.55 * k);
        ctx.beginPath();
        ctx.moveTo(gx, base);
        ctx.quadraticCurveTo(gx + sway * 0.3, base - gh * 0.55, tipX, tipY);
        ctx.stroke();
        // The ear: grains in pairs up the head, leaning with the stalk
        const lean = sway / gh;
        ctx.fillStyle = 'rgba(238, 200, 112, 0.95)';
        const ear = 4.2 * k;
        for (let g = 0; g < 4; g++) {
          const ey = tipY - (g / 4) * ear;
          const ex = tipX + lean * (g / 4) * ear;
          for (const sd of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(ex + sd * 0.55 * k, ey - 0.5 * k, 0.55 * k, 0.95 * k, sd * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Awns: fine bristles from the top of the ear
        ctx.strokeStyle = 'rgba(240, 214, 150, 0.6)';
        ctx.lineWidth = Math.max(0.5, 0.3 * k);
        ctx.beginPath();
        for (const sd of [-1, 0, 1]) {
          ctx.moveTo(tipX + lean * ear, tipY - ear);
          ctx.lineTo(tipX + lean * ear + sd * 1.4 * k + sway * 0.3, tipY - ear - 3.2 * k);
        }
        ctx.stroke();
      }
      if (rr < 0.2) {
        // A sheaf: bound in the middle, the ears fanned at the top
        const sx = x + 9 * k;
        ctx.fillStyle = '#c9a050';
        ctx.beginPath();
        ctx.moveTo(sx - 3.4 * k, base);
        ctx.lineTo(sx - 1.2 * k, base - 7 * k);
        ctx.lineTo(sx - 4 * k, base - 13 * k);
        ctx.lineTo(sx + 4 * k, base - 13 * k);
        ctx.lineTo(sx + 1.2 * k, base - 7 * k);
        ctx.lineTo(sx + 3.4 * k, base);
        ctx.fill();
        ctx.fillStyle = '#8a6a30';
        ctx.fillRect(sx - 1.8 * k, base - 7.6 * k, 3.6 * k, 1.2 * k);
      } else if (rr > 0.93) {
        cow(ctx, x + cell * k * 0.5, base, k, t + i, pFill, hash(hi + 9) < 0.5 ? 1 : -1);
      }
      continue;
    }
    if (theme.goats && rr > 0.86 && rr < 0.95) {
      // Wild goats on the rocks by the road (the Rocks of the Wild Goats, 24:2)
      for (let g = 0; g < 2 + Math.floor(hash(hi + 30) * 3); g++) {
        const gx = x + (6 + g * 11 + hash(hi + 31 + g) * 6) * k;
        ibex(ctx, gx, base - hash(hi + 40 + g) * 3 * k, k * 0.9, t + g * 1.3 + i, hash(hi + 50 + g) < 0.5 ? 1 : -1, mix('#9a7a52', theme.skyHorizon, 0.15));
      }
      continue;
    }
    if (theme.cacti && rr > 0.7 && rr < 0.86) {
      cactus(ctx, x + hash(hi + 11) * cell * k * 0.6, base, k, hi, country);
      continue;
    }
    if (rr < 0.4) {
      const tx = x + hash(hi + 6) * cell * k * 0.5;
      const size = (6 + hash(hi + 7) * 5) * k;
      ctx.fillStyle = country;
      ctx.fillRect(tx - 0.8 * k, base - size * 1.1, 1.6 * k, size * 1.1);
      ctx.beginPath();
      ctx.ellipse(tx, base - size * 1.35, size * 1.1, size * 0.7, 0, 0, Math.PI * 2);
      ctx.ellipse(tx + size * 0.6, base - size * 1.1, size * 0.7, size * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (rr < 0.5) {
      // A shepherd with his flock, grazing slowly
      const sx = x + Math.sin(t * 0.2 + i) * 6 * k;
      person(ctx, sx, base, 9 * k, t * 3 + i, false, 'man', pFill, rim, 1, 0.2);
      ctx.strokeStyle = pFill;
      ctx.lineWidth = Math.max(0.8, 0.6 * k);
      ctx.beginPath();
      ctx.moveTo(sx + 2.5 * k, base);
      ctx.lineTo(sx + 2.5 * k, base - 11 * k);
      ctx.stroke();
      for (let s = 0; s < 6; s++) {
        const sheepX = sx + (9 + s * 6 + hash(hi + s) * 4) * k + Math.sin(t * 0.3 + s) * 1.5 * k;
        sheep(ctx, sheepX, base, k, t + s * 1.7 + i, day, hash(hi + s + 20) < 0.5 ? 1 : -1);
      }
    } else if (rr < 0.56) {
      // A traveller on the road with a donkey
      const speed = 5 + hash(hi + 8) * 5;
      const off = ((t * speed) % (cell * 3)) * k;
      person(ctx, x + off, base, 9 * k, t * 6 + i, true, 'man', pFill, rim, 1, 0.3);
      donkey(ctx, x + off + 9 * k, base, 8 * k, t * 6 + i, pFill, 1);
    } else if (rr < 0.66) {
      // Field terraces: low stone walls
      ctx.fillStyle = country;
      ctx.fillRect(x, base - 3 * k, cell * k * 0.8, 3 * k);
    }
  }
}

// ─────────────────────────────────────────────── palaces

export type PalaceStyle = 'saul' | 'achish' | 'moab';

/**
 * A royal house: a stone front of pilasters with purple hangings between
 * them, gold-trimmed, a tall centre with a great doorway, banners on the
 * roof and braziers at the door. `x` is the left edge, `w` the width (world).
 */
export function drawPalace(r: Renderer, x: number, w: number, style: PalaceStyle, t: number) {
  const { ctx, view, theme } = r;
  const k = view.k;
  const day = dayOf(theme);
  const X = (u: number) => r.sx(u);
  const Y = (h: number) => r.sy(h);
  const stone = style === 'saul' ? mix('#1d1a18', theme.skyHorizon, day * 0.25) : style === 'moab' ? mix('#2a1c18', theme.skyHorizon, day * 0.25) : mix('#201a1e', theme.skyHorizon, day * 0.25);
  const trim = style === 'saul' ? 'rgba(222, 186, 110, 0.8)' : 'rgba(236, 196, 120, 0.8)';
  // Saul and Achish hang purple; Moab a deep crimson
  const purple = style === 'saul' ? '#4a2458' : style === 'moab' ? '#5e1c1c' : '#5a2248';
  const purpleLit = style === 'saul' ? '#7a3f8e' : style === 'moab' ? '#9a3226' : '#8e3a6e';
  const H = 78;
  const midW = Math.min(90, w * 0.34);
  const midX = x + (w - midW) / 2;
  // Wings
  ctx.fillStyle = stone;
  ctx.fillRect(X(x), Y(H), w * k, H * k);
  // Centre block
  ctx.fillRect(X(midX), Y(H + 26), midW * k, 26 * k);
  // Crenellations
  for (let cx = x; cx < x + w - 3; cx += 7) ctx.fillRect(X(cx), Y(H + 4), 3.6 * k, 4 * k);
  for (let cx = midX; cx < midX + midW - 3; cx += 7) ctx.fillRect(X(cx), Y(H + 30), 3.6 * k, 4 * k);
  // Gold string courses
  ctx.fillStyle = trim;
  ctx.fillRect(X(x), Y(H), w * k, Math.max(1, 0.8 * k));
  ctx.fillRect(X(x), Y(18), w * k, Math.max(1, 0.6 * k));
  ctx.fillRect(X(midX), Y(H + 26), midW * k, Math.max(1, 0.8 * k));

  // Pilasters with purple hangings between them
  const bay = 22;
  for (let bx = x + 6; bx + bay <= x + w - 4; bx += bay) {
    const inMid = bx + bay > midX + 8 && bx < midX + midW - 8;
    // pilaster
    ctx.fillStyle = mix(stone, '#ffffff', 0.06);
    ctx.fillRect(X(bx), Y(H - 2), 4 * k, (H - 2) * k);
    ctx.fillStyle = trim;
    ctx.fillRect(X(bx - 1), Y(H - 2), 6 * k, Math.max(1, 1.2 * k));
    ctx.fillRect(X(bx - 1), Y(1.2), 6 * k, Math.max(1, 1.2 * k));
    if (inMid) continue;
    // a tall window with drapes gathered to the sides
    const wx0 = bx + 7;
    const ww = bay - 10;
    const lit = day < 0.4;
    ctx.fillStyle = lit ? 'rgba(255, 190, 110, 0.55)' : mix(stone, '#000000', 0.5);
    ctx.fillRect(X(wx0), Y(62), ww * k, 30 * k);
    if (lit) {
      // shadows of people moving inside
      const px = wx0 + ((t * 3 + bx) % (ww + 6)) - 3;
      if (px > wx0 && px < wx0 + ww) {
        ctx.fillStyle = 'rgba(20, 12, 8, 0.6)';
        ctx.beginPath();
        ctx.arc(X(px), Y(46), 1.8 * k, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(X(px - 1.8), Y(44), 3.6 * k, 12 * k);
      }
    }
    const sway = Math.sin(t * 1.2 + bx) * 0.6;
    ctx.fillStyle = purple;
    ctx.beginPath();
    ctx.moveTo(X(wx0 - 1), Y(64));
    ctx.lineTo(X(wx0 + ww * 0.45), Y(64));
    ctx.quadraticCurveTo(X(wx0 + 1.5 + sway), Y(48), X(wx0 + 2), Y(32));
    ctx.lineTo(X(wx0 - 1), Y(32));
    ctx.closePath();
    ctx.moveTo(X(wx0 + ww + 1), Y(64));
    ctx.lineTo(X(wx0 + ww * 0.55), Y(64));
    ctx.quadraticCurveTo(X(wx0 + ww - 1.5 + sway), Y(48), X(wx0 + ww - 2), Y(32));
    ctx.lineTo(X(wx0 + ww + 1), Y(32));
    ctx.closePath();
    ctx.fill();
    // swag across the top
    ctx.fillStyle = purpleLit;
    ctx.beginPath();
    ctx.moveTo(X(wx0 - 1), Y(64));
    ctx.quadraticCurveTo(X(wx0 + ww / 2), Y(56), X(wx0 + ww + 1), Y(64));
    ctx.lineTo(X(wx0 + ww + 1), Y(66));
    ctx.lineTo(X(wx0 - 1), Y(66));
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(X(wx0 - 1), Y(66), (ww + 2) * k, Math.max(1, 0.7 * k));
  }

  // The great door, with a purple curtain drawn aside and light within
  const dW = 22;
  const dX = midX + (midW - dW) / 2;
  ctx.fillStyle = day < 0.4 ? 'rgba(255, 180, 100, 0.35)' : mix(stone, '#000000', 0.55);
  ctx.beginPath();
  ctx.moveTo(X(dX), Y(0));
  ctx.lineTo(X(dX), Y(34));
  ctx.arc(X(dX + dW / 2), Y(34), (dW / 2) * k, Math.PI, 0);
  ctx.lineTo(X(dX + dW), Y(0));
  ctx.fill();
  ctx.fillStyle = purple;
  ctx.fillRect(X(dX), Y(44), 5 * k, 44 * k);
  ctx.fillRect(X(dX + dW - 5), Y(44), 5 * k, 44 * k);
  ctx.strokeStyle = trim;
  ctx.lineWidth = Math.max(1, 1 * k);
  ctx.beginPath();
  ctx.arc(X(dX + dW / 2), Y(34), (dW / 2 + 1.5) * k, Math.PI, 0);
  ctx.stroke();
  // A great hanging above the door, emblem in gold
  ctx.fillStyle = purpleLit;
  const bw = 16;
  const bx0 = midX + midW / 2 - bw / 2;
  ctx.beginPath();
  ctx.moveTo(X(bx0), Y(H + 22));
  ctx.lineTo(X(bx0 + bw), Y(H + 22));
  ctx.lineTo(X(bx0 + bw), Y(H - 6));
  ctx.lineTo(X(bx0 + bw / 2), Y(H - 12));
  ctx.lineTo(X(bx0), Y(H - 6));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.stroke();
  ctx.beginPath();
  if (style === 'saul') {
    // a crown
    ctx.moveTo(X(bx0 + 4), Y(H + 4));
    ctx.lineTo(X(bx0 + 4), Y(H + 12));
    ctx.lineTo(X(bx0 + 6), Y(H + 8));
    ctx.lineTo(X(bx0 + 8), Y(H + 13));
    ctx.lineTo(X(bx0 + 10), Y(H + 8));
    ctx.lineTo(X(bx0 + 12), Y(H + 12));
    ctx.lineTo(X(bx0 + 12), Y(H + 4));
    ctx.closePath();
  } else {
    // Philistine spirals
    ctx.arc(X(bx0 + 5.5), Y(H + 8), 2.6 * k, 0, Math.PI * 1.6);
    ctx.moveTo(X(bx0 + 13), Y(H + 8));
    ctx.arc(X(bx0 + 10.5), Y(H + 8), 2.6 * k, 0, Math.PI * 1.6);
  }
  ctx.stroke();

  // Banners on the roof, streaming in the wind
  for (const bxw of [x + 8, midX + 6, midX + midW - 6, x + w - 8]) {
    const top = bxw > midX && bxw < midX + midW ? H + 34 : H + 8;
    ctx.strokeStyle = stone;
    ctx.lineWidth = Math.max(1, 0.9 * k);
    ctx.beginPath();
    ctx.moveTo(X(bxw), Y(top - 4));
    ctx.lineTo(X(bxw), Y(top + 18));
    ctx.stroke();
    ctx.fillStyle = purpleLit;
    ctx.beginPath();
    ctx.moveTo(X(bxw), Y(top + 18));
    for (let s = 0; s <= 6; s++) {
      const u = s / 6;
      ctx.lineTo(X(bxw + u * 14), Y(top + 18 - Math.sin(t * 4 + u * 5 + bxw) * 1.2 - u * 1));
    }
    for (let s = 6; s >= 0; s--) {
      const u = s / 6;
      ctx.lineTo(X(bxw + u * 14), Y(top + 12.5 - Math.sin(t * 4 + u * 5 + bxw) * 1.2 - u * 1));
    }
    ctx.closePath();
    ctx.fill();
  }

  // Braziers at the door
  for (const fx of [dX - 8, dX + dW + 8]) {
    ctx.fillStyle = '#2a2018';
    ctx.fillRect(X(fx - 2.5), Y(12), 5 * k, 2 * k);
    ctx.fillRect(X(fx - 0.6), Y(10), 1.2 * k, 10 * k);
    fire(r, X(fx), Y(13.5), 2.4 * k, t, fx);
  }
}

export function fire(r: Renderer, x: number, y: number, size: number, time: number, seed: number) {
  const { ctx } = r;
  const f = 0.85 + 0.15 * Math.sin(time * 11 + seed) + 0.08 * Math.sin(time * 23 + seed * 2);
  const g = ctx.createRadialGradient(x, y, 0, x, y, size * 9 * f);
  g.addColorStop(0, `rgba(255, 170, 80, ${0.22 * f})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - size * 9, y - size * 9, size * 18, size * 18);
  ctx.fillStyle = `rgba(255, 196, 110, ${0.9 * f})`;
  ctx.beginPath();
  ctx.ellipse(x, y - size * 0.6 * f, size * 0.55, size * 1.2 * f, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
  ctx.beginPath();
  ctx.ellipse(x, y - size * 0.3, size * 0.25, size * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Market stalls with awnings and wares, and a crowd milling (Gath). */
export function drawMarket(r: Renderer, x0: number, x1: number, t: number) {
  const { ctx, view, theme } = r;
  const k = view.k;
  const day = dayOf(theme);
  const body = mix(theme.building, theme.skyHorizon, 0.08);
  for (let x = x0, i = 0; x < x1 - 20; x += 44, i++) {
    const X = r.sx(x);
    ctx.fillStyle = body;
    ctx.fillRect(X, r.sy(9), 26 * k, 9 * k);
    ctx.strokeStyle = body;
    ctx.lineWidth = Math.max(1, 0.8 * k);
    ctx.beginPath();
    ctx.moveTo(X + 1 * k, r.sy(9));
    ctx.lineTo(X + 1 * k, r.sy(22));
    ctx.moveTo(X + 25 * k, r.sy(9));
    ctx.lineTo(X + 25 * k, r.sy(22));
    ctx.stroke();
    ctx.fillStyle = CLOTH[(i * 2 + 1) % CLOTH.length];
    ctx.globalAlpha = 0.6 + day * 0.3;
    ctx.beginPath();
    ctx.moveTo(X - 2 * k, r.sy(22));
    ctx.lineTo(X + 28 * k, r.sy(22));
    ctx.lineTo(X + 30 * k, r.sy(17 + Math.sin(t * 2 + i) * 0.4));
    ctx.lineTo(X - 4 * k, r.sy(17 - Math.sin(t * 2 + i) * 0.4));
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    // wares: jars, baskets of fruit
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = ['#a0643c', '#b8903c', '#6f7f5a', '#8a3a2e'][(i + j) % 4];
      ctx.beginPath();
      ctx.ellipse(X + (4 + j * 6) * k, r.sy(10.5), 2.2 * k, 1.6 * k, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** A townsperson for crowd scenes (far layer style, at scene scale). */
export function crowdPerson(r: Renderer, x: number, t: number, i: number, opts: { moving?: boolean; dir?: number; scale?: number; arm?: number } = {}) {
  const { ctx, view, theme } = r;
  const day = dayOf(theme);
  const fill = mix(theme.building, '#000000', 0.35);
  const rim = day > 0.3 ? 'rgba(255, 220, 170, 0.45)' : 'rgba(165, 222, 238, 0.35)';
  const type: Walker = hash(i + 80) < 0.3 ? 'jar' : hash(i + 80) < 0.55 ? 'woman' : hash(i + 80) < 0.9 ? 'man' : 'child';
  const s = (type === 'child' ? 22 : 32) * (opts.scale ?? 1) * view.k;
  person(ctx, r.sx(x), r.sy(0), s, t * 6 + i, !!opts.moving, type, fill, rim, opts.dir ?? 1, opts.arm ?? 0.3);
}
