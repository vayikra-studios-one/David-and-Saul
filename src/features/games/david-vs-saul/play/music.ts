/**
 * Music for David and Saul: a tune for each of the seven levels, and a quieter "scene" version of
 * each for the cutscenes in the middle and at the end of a level. All of it is played by the Web
 * Audio API from the notes below (no files): a lyre (plucked strings), a reed flute (the ney), a
 * ram's horn, a drone, the frame drum and the women's timbrels.
 *
 *   1  Gibeah: The Spear            D hijaz, the women's maqsum rhythm and timbrels (1 Sam 18)
 *   2  Gibeah to Gath: The Arrows   A minor, a farewell turned to flight (1 Sam 20–22)
 *   3  Adullam: The Cave            E dorian, warm, the men gathering (1 Sam 22)
 *   4  Keilah: The Threshing Floors E phrygian, battle drums and the flute (1 Sam 23)
 *   5  Ziph and Maon: The Strongholds  F# phrygian, sparse and hushed: hiding (1 Sam 23)
 *   6  En Gedi: Rocks of the Wild Goats  D harmonic minor, the echoing cave (1 Sam 24)
 *   7  Ziph to Ziklag               D minor: hushed for the sleeping camp, then epic for The Way Out
 *                                  after the middle scene (1 Sam 26–27)
 *
 * Mixing: the level's tune starts a little louder and settles under the game. It stays at the same
 * level while anyone speaks (no dipping). The player sets the music and voice volumes in the menu
 * (gameVolume.ts). A mid-level or closing cutscene cross-fades to the scene tune.
 *
 * Each tune: a melody (one token per eighth note: a scale degree, "-" to hold, "." for a rest), a
 * chord for each bar that the lyre arpeggiates, and the drums (eighths: D the deep stroke, t the
 * rim; and the jingles in sixteenths: j). Scale degrees count from the key's root (0), 7 is the
 * octave, negatives go below.
 */

export interface Tune {
  name: string;
  bpm: number;
  /** MIDI note of the key's root (the melody sounds an octave above). */
  root: number;
  scale: number[];
  melody: string[];
  /** The chord root (a scale degree) for each bar. */
  chords: number[];
  /** The lyre's figure over each chord, one token per eighth. */
  lyre: string;
  drums?: string[];
  jingles?: string;
  lead: 'flute' | 'horn' | 'lyre';
  /** The plucked strings: 'warm' is softer and rounder (less of a twang). */
  tone?: 'warm' | 'bright';
  /** Sustained strings under each bar's chord ('choir' adds a sung "ah" to them). */
  pad?: 'strings' | 'choir';
  /** The lyre takes the melody every other time round (default true). */
  alternate?: boolean;
}

const HIJAZ = [0, 1, 4, 5, 7, 8, 10];
const AEOLIAN = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
const HARMONIC_MINOR = [0, 2, 3, 5, 7, 8, 11];
/** G mixolydian (kept for future tunes). */
export const MIXOLYDIAN = [0, 2, 4, 5, 7, 9, 10];

export const TUNES: Record<number, Tune> = {
  1: {
    name: 'The Spear',
    bpm: 108,
    root: 50,
    scale: HIJAZ,
    melody: ['4 - 5 4 3 2 1 -', '2 - - 1 0 - . .', '0 1 2 3 4 - 3 4', '5 - 4 - . . . .', '7 - 6 5 4 - 5 6', '7 - 5 - 4 - . .', '4 5 4 3 2 1 2 3', '1 - 0 - - - . .'],
    chords: [0, 0, 0, 1, 6, 6, 1, 0],
    lyre: '0 2 4 2 7 4 2 4',
    drums: ['D t . t D . t .', 'D t . t D . t .', 'D t . t D . t .', 'D t . t D t t t'],
    jingles: 'j.jjj.jjj.jjj.jj',
    lead: 'flute',
    tone: 'warm',
    pad: 'strings',
    alternate: false,
  },
  2: {
    name: 'The Arrows',
    bpm: 96,
    root: 57,
    scale: AEOLIAN,
    melody: ['0 - 2 3 4 - 3 2', '3 - 2 - 0 - . .', '4 - 5 4 3 2 3 4', '2 - - - . . . .', '7 - 6 5 4 - 5 4', '3 2 3 4 2 - . .', '0 2 3 4 5 4 3 2', '-1 - 0 - - - . .'],
    chords: [0, 3, 5, 4, 5, 3, 6, 0],
    lyre: '0 4 7 4 2 4 7 4',
    drums: ['D . t . D . t .', 'D . t . D . t t'],
    jingles: '....j.......j...',
    lead: 'flute',
  },
  3: {
    name: 'The Cave',
    bpm: 84,
    root: 52,
    scale: DORIAN,
    melody: ['0 - 2 - 4 - 5 4', '2 - 3 - 1 - . .', '0 - 2 - 4 - 6 5', '4 - - - . . . .', '7 - 6 - 5 4 5 6', '4 - 2 - 3 - . .', '2 3 4 5 4 3 2 1', '0 - - - . . . .'],
    chords: [0, 3, 0, 4, 2, 3, 6, 0],
    lyre: '0 . 4 . 7 4 2 .',
    drums: ['D . . . t . t .', 'D . . . t . . .'],
    lead: 'lyre',
  },
  4: {
    name: 'The Threshing Floors',
    bpm: 126,
    root: 52,
    scale: PHRYGIAN,
    melody: ['0 0 1 0 3 - 1 0', '-1 - 0 - . . . .', '0 0 1 0 4 - 3 1', '0 - - - . . . .', '4 4 5 4 3 1 3 4', '5 - 4 - . . . .', '3 4 3 1 0 1 3 1', '0 - - - . . 0 0'],
    chords: [0, 6, 0, 0, 3, 5, 3, 0],
    lyre: '0 0 4 0 7 0 4 0',
    drums: ['D . D t D . D t', 'D . D t D t D t'],
    jingles: 'j.j.j.j.j.j.j.j.',
    lead: 'flute',
    tone: 'warm',
    pad: 'strings',
    alternate: false,
  },
  5: {
    name: 'The Strongholds',
    bpm: 80,
    root: 54,
    scale: PHRYGIAN,
    melody: ['0 . . 1 0 . . .', '3 . 1 . 0 . . .', '0 . . 1 3 . 4 .', '3 - - - . . . .', '. . 4 . 5 . 4 .', '3 . 1 . 0 - . .', '-1 . 0 . 1 . 3 .', '0 - - - . . . .'],
    chords: [0, 0, 5, 0, 3, 0, 6, 0],
    lyre: '0 . . 4 . . 7 .',
    drums: ['D . . D . . t .', 'D . . . . . t .'],
    lead: 'flute',
  },
  6: {
    name: 'Rocks of the Wild Goats',
    bpm: 72,
    root: 50,
    scale: HARMONIC_MINOR,
    melody: ['4 - - 5 4 - 3 2', '3 - - - 1 - . .', '2 - 3 4 5 - 6 5', '4 - - - . . . .', '7 - 6 - 5 4 3 4', '5 - 4 - 3 - . .', '2 3 2 1 0 1 -1 1', '0 - - - . . . .'],
    chords: [0, 0, 3, 4, 5, 3, 4, 0],
    lyre: '0 4 7 9 7 4 2 4',
    drums: ['D . . . . . t .'],
    lead: 'flute',
  },
  7: {
    name: 'The Sleeping Camp',
    bpm: 74,
    root: 50,
    scale: AEOLIAN,
    melody: ['. . 0 - 2 - 3 -', '4 - - - 3 - 2 -', '0 - . . 5 - 4 -', '3 - - - . . . .', '. . 4 - 5 - 7 -', '5 - 4 - 3 - 2 -', '3 - 2 - 0 - -1 -', '0 - - - . . . .'],
    chords: [0, 0, 5, 6, 0, 3, 5, 0],
    lyre: '0 . 4 . 7 . 4 .',
    drums: ['D . . . . . . .', 'D . . . t . . .'],
    lead: 'flute',
    tone: 'warm',
    pad: 'strings',
    alternate: false,
  },
};

/**
 * Level 7 after its middle scene (and through it): The Way Out. Epic: D minor rising through
 * B♭, F and C, great drums and timbrels, strings and voices under a soaring flute (1 Sam 26–27:
 * the spear and the jar taken, David's words to Saul across the valley, and the road to Ziklag).
 */
export const LATE_TUNES: Record<number, Tune> = {
  7: {
    name: 'The Way Out',
    bpm: 96,
    root: 50,
    scale: AEOLIAN,
    melody: ['4 - - 3 4 - 7 -', '5 - 4 3 2 - - -', '2 - 4 - 7 - 9 -', '8 - 7 - 6 - - -', '7 - 9 8 7 - 4 -', '5 - 7 - 9 - 8 7', '6 - 5 - 6 - 7 -', '7 - - - - - . .'],
    chords: [0, 5, 2, 6, 0, 5, 6, 0],
    lyre: '0 2 4 7 4 2 4 2',
    drums: ['B . t D B . t t', 'B . t D B t B t'],
    jingles: 'j.j.j.j.j.j.j.j.',
    lead: 'flute',
    tone: 'warm',
    pad: 'choir',
    alternate: false,
  },
};

/** The scene version of a tune: slower, no drums, the melody on the flute over a sparse lyre. */
export function sceneTune(t: Tune): Tune {
  return { ...t, name: `${t.name} (scene)`, bpm: Math.round(t.bpm * 0.62), lyre: '0 . 4 . 7 . 4 .', drums: undefined, jingles: undefined, lead: 'flute', tone: 'warm', alternate: false };
}

/** A melody's notes: start (in eighths), scale degree and length (in eighths). */
export function notesOf(melody: string[]): { at: number; degree: number; len: number }[] {
  const tokens = melody.flatMap((bar) => bar.trim().split(/\s+/));
  const out: { at: number; degree: number; len: number }[] = [];
  tokens.forEach((tok, i) => {
    if (tok === '-' || tok === '.') return;
    const degree = Number(tok);
    if (!Number.isFinite(degree)) return;
    let len = 1;
    while (tokens[i + len] === '-') len++;
    out.push({ at: i, degree, len });
  });
  return out;
}

/** A scale degree as a MIDI note. */
export function midiOf(t: Pick<Tune, 'root' | 'scale'>, degree: number): number {
  const n = t.scale.length;
  const oct = Math.floor(degree / n);
  const idx = ((degree % n) + n) % n;
  return t.root + 12 * oct + t.scale[idx];
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// ─────────────────────────────── The instruments

type Ctx = BaseAudioContext;

class Instruments {
  private strings = new Map<number, AudioBuffer>();
  private noise: AudioBuffer;
  readonly out: GainNode;
  readonly wet: GainNode;

  constructor(
    private ctx: Ctx,
    dest: AudioNode,
  ) {
    this.out = ctx.createGain();
    this.out.connect(dest);
    // A room: a short generated reverb, a little of everything sent to it.
    const verb = ctx.createConvolver();
    verb.buffer = this.impulse(2.4);
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.32;
    this.wet.connect(verb).connect(this.out);
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  private impulse(seconds: number): AudioBuffer {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const b = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    return b;
  }

  private send(node: AudioNode, wet = 1) {
    node.connect(this.out);
    if (wet > 0) {
      const g = this.ctx.createGain();
      g.gain.value = wet;
      node.connect(g).connect(this.wet);
    }
  }

  /** A plucked string (Karplus–Strong), worked out once per pitch. */
  private string(midi: number, warm = false): AudioBuffer {
    const cacheKey = warm ? midi + 1000 : midi;
    const cached = this.strings.get(cacheKey);
    if (cached) return cached;
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 2.4);
    const b = this.ctx.createBuffer(1, len, sr);
    const d = b.getChannelData(0);
    const period = Math.max(2, Math.round(sr / hz(midi)));
    const line = new Float32Array(period);
    // A soft pluck: noise, smoothed a little.
    let prev = 0;
    for (let i = 0; i < period; i++) {
      const v = Math.random() * 2 - 1;
      // A warm pluck starts from softer, smoother noise (fewer high harmonics: less twang)
      prev = warm ? prev * 0.78 + v * 0.22 : prev * 0.45 + v * 0.55;
      line[i] = prev;
    }
    const decay = (warm ? 0.9952 : 0.9965) - Math.max(0, midi - 60) * 0.00012;
    let idx = 0;
    for (let i = 0; i < len; i++) {
      const next = (idx + 1) % period;
      const v = line[idx];
      d[i] = v;
      line[idx] = decay * 0.5 * (v + line[next]);
      idx = next;
    }
    this.strings.set(cacheKey, b);
    return b;
  }

  lyre(at: number, midi: number, vel: number, warm = false) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.string(midi, warm);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = warm ? 1900 : 3800;
    f.Q.value = warm ? 0.5 : 0.7;
    const g = this.ctx.createGain();
    g.gain.value = 0.42 * vel;
    src.connect(f).connect(g);
    this.send(g, 0.9);
    src.start(at);
    src.stop(at + 2.4);
  }

  flute(at: number, midi: number, dur: number, vel: number) {
    const ctx = this.ctx;
    const f = hz(midi);
    const end = at + Math.max(0.12, dur);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.linearRampToValueAtTime(0.16 * vel, at + 0.07);
    amp.gain.setValueAtTime(0.14 * vel, end - 0.04);
    amp.gain.exponentialRampToValueAtTime(0.0001, end + 0.18);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = f;
    const g2 = ctx.createGain();
    g2.gain.value = 0.28;
    // A ney's vibrato, coming in after the note has begun
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, at);
    depth.gain.linearRampToValueAtTime(f * 0.007, at + Math.min(0.5, dur * 0.6 + 0.1));
    lfo.connect(depth);
    depth.connect(o.frequency);
    depth.connect(o2.frequency);
    // Breath
    const breath = ctx.createBufferSource();
    breath.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f * 2;
    bp.Q.value = 1.6;
    const bg = ctx.createGain();
    bg.gain.value = 0.22;
    breath.connect(bp).connect(bg).connect(amp);
    o.connect(amp);
    o2.connect(g2).connect(amp);
    this.send(amp, 0.8);
    for (const n of [o, o2, lfo]) {
      n.start(at);
      n.stop(end + 0.25);
    }
    breath.start(at, Math.random() * 0.5);
    breath.stop(end + 0.25);
  }

  /** A ram's horn: a reedy rising call. */
  horn(at: number, midi: number, dur: number, vel: number) {
    const ctx = this.ctx;
    const f = hz(midi);
    const end = at + Math.max(0.12, dur);
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.93, at);
    o.frequency.exponentialRampToValueAtTime(f, at + 0.09);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(700, at);
    lp.frequency.linearRampToValueAtTime(1600, at + 0.12);
    lp.Q.value = 2;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.linearRampToValueAtTime(0.11 * vel, at + 0.05);
    amp.gain.setValueAtTime(0.09 * vel, end - 0.03);
    amp.gain.exponentialRampToValueAtTime(0.0001, end + 0.2);
    o.connect(lp).connect(amp);
    this.send(amp, 0.7);
    o.start(at);
    o.stop(end + 0.25);
  }

  /**
   * Strings (or strings and voices) holding a chord: several gently detuned voices each, a slow
   * swell and release, through a soft low-pass, so it sits warmly under the tune.
   */
  pad(at: number, midis: number[], dur: number, vel: number, choir = false) {
    const ctx = this.ctx;
    const amp = ctx.createGain();
    const end = at + dur;
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.linearRampToValueAtTime(0.05 * vel, at + Math.min(0.6, dur * 0.4));
    amp.gain.setValueAtTime(0.05 * vel, Math.max(at + 0.6, end - 0.25));
    amp.gain.linearRampToValueAtTime(0.0001, end + 0.5);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = choir ? 1600 : 1250;
    lp.Q.value = 0.4;
    lp.connect(amp);
    let out: AudioNode = amp;
    if (choir) {
      // An "ah": two vowel resonances
      const sum = ctx.createGain();
      for (const [f, q, g] of [
        [750, 6, 1],
        [1150, 7, 0.7],
      ] as const) {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = f;
        bp.Q.value = q;
        const bg = ctx.createGain();
        bg.gain.value = g * 2.2;
        amp.connect(bp).connect(bg).connect(sum);
      }
      const dry = ctx.createGain();
      dry.gain.value = 0.6;
      amp.connect(dry).connect(sum);
      out = sum;
    }
    this.send(out, 0.9);
    for (const m of midis) {
      for (const cents of [-9, 0, 8]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = hz(m);
        o.detune.value = cents + (Math.random() - 0.5) * 3;
        // A slow vibrato, a little different on each voice
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 4.6 + Math.random() * 0.8;
        const depth = ctx.createGain();
        depth.gain.value = 4;
        lfo.connect(depth).connect(o.detune);
        o.connect(lp);
        o.start(at);
        o.stop(end + 0.6);
        lfo.start(at);
        lfo.stop(end + 0.6);
      }
    }
  }

  /** A great drum (B): deeper and longer than the frame drum, for the last level's march. */
  bigDrum(at: number, vel: number) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(90, at);
    o.frequency.exponentialRampToValueAtTime(38, at + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.75 * vel, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.75);
    o.connect(g);
    this.send(g, 0.45);
    o.start(at);
    o.stop(at + 0.8);
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 300;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, at);
    ng.gain.exponentialRampToValueAtTime(0.3 * vel, at + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    n.connect(f).connect(ng);
    this.send(ng, 0.3);
    n.start(at, Math.random() * 0.5);
    n.stop(at + 0.25);
  }

  /** The frame drum: the deep stroke (D) or the rim (t). */
  drum(at: number, deep: boolean, vel: number) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'sine';
    const g = ctx.createGain();
    if (deep) {
      o.frequency.setValueAtTime(118, at);
      o.frequency.exponentialRampToValueAtTime(52, at + 0.28);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.55 * vel, at + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.42);
    } else {
      o.frequency.setValueAtTime(380, at);
      o.frequency.exponentialRampToValueAtTime(210, at + 0.05);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.22 * vel, at + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
    }
    o.connect(g);
    this.send(g, 0.25);
    o.start(at);
    o.stop(at + 0.5);
    // The skin: a short burst of filtered noise
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = deep ? 'lowpass' : 'bandpass';
    f.frequency.value = deep ? 420 : 2600;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, at);
    ng.gain.exponentialRampToValueAtTime((deep ? 0.25 : 0.14) * vel, at + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0001, at + (deep ? 0.12 : 0.06));
    n.connect(f).connect(ng);
    this.send(ng, 0.2);
    n.start(at, Math.random() * 0.5);
    n.stop(at + 0.2);
  }

  /** The timbrel's jingles. */
  jingle(at: number, vel: number) {
    const ctx = this.ctx;
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 8200;
    f.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.16 * vel, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.13);
    n.connect(f).connect(g);
    this.send(g, 0.3);
    n.start(at, Math.random() * 0.5);
    n.stop(at + 0.16);
  }

  /** A drone on the root and fifth, under the whole tune. Returns a stop function. */
  drone(at: number, midi: number, level: number): (when: number) => void {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level, at + 2.5);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 520;
    lp.connect(g);
    this.send(g, 0.5);
    const oscs = [
      [midi - 12, -6],
      [midi - 12, 6],
      [midi - 5, 0],
    ].map(([m, cents]) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(m);
      o.detune.value = cents;
      o.connect(lp);
      o.start(at);
      return o;
    });
    return (when: number) => {
      g.gain.cancelScheduledValues(when);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 1.2);
      for (const o of oscs) o.stop(when + 1.3);
    };
  }
}

// ─────────────────────────────── Playing a tune

/** Schedules a tune's notes from `start`, eighth by eighth; `play(until)` schedules up to a time. */
export class TunePlayer {
  readonly gain: GainNode;
  private next = 0;
  private stopDrone: (when: number) => void;
  private notes: ReturnType<typeof notesOf>;
  private bars: number;
  private eighth: number;
  private inst: Instruments;

  constructor(
    ctx: Ctx,
    dest: AudioNode,
    readonly tune: Tune,
    private start: number,
  ) {
    this.gain = ctx.createGain();
    this.gain.connect(dest);
    this.inst = new Instruments(ctx, this.gain);
    this.notes = notesOf(tune.melody);
    this.bars = tune.melody.length;
    this.eighth = 60 / tune.bpm / 2;
    this.stopDrone = this.inst.drone(start, tune.root, tune.drums ? 0.035 : 0.045);
  }

  /** Schedule everything that starts before `until` (seconds, audio clock). */
  play(until: number) {
    const t = this.tune;
    const loopLen = this.bars * 8;
    const lyre = t.lyre.trim().split(/\s+/);
    for (;;) {
      const at = this.start + this.next * this.eighth;
      if (at >= until) break;
      const n = this.next++;
      const loop = Math.floor(n / loopLen);
      const pos = n % loopLen;
      const bar = Math.floor(pos / 8);
      const beat = pos % 8;
      const human = () => (Math.random() - 0.5) * 0.012;
      // The melody (every other time round the lyre takes it, so it doesn't wear)
      for (const note of this.notes) {
        if (note.at !== pos) continue;
        const midi = midiOf(t, note.degree) + 12;
        const dur = note.len * this.eighth;
        const vel = 0.85 + Math.random() * 0.15;
        const lead = t.lead === 'lyre' || (t.alternate !== false && loop % 2 === 1 && t.lead === 'flute' && !!t.drums) ? 'lyre' : t.lead;
        if (lead === 'lyre') this.inst.lyre(at + human(), midi, vel, t.tone === 'warm');
        else if (lead === 'horn') this.inst.horn(at + human(), midi, dur * 0.92, vel);
        else this.inst.flute(at + human(), midi, dur * 0.95, vel);
      }
      // The lyre's figure over the bar's chord
      const tok = lyre[beat % lyre.length];
      if (tok && tok !== '.' && tok !== '-') {
        const deg = t.chords[bar % t.chords.length] + Number(tok);
        this.inst.lyre(at + human(), midiOf(t, deg) - 12, (beat === 0 ? 0.7 : 0.48) * (0.85 + Math.random() * 0.2), t.tone === 'warm');
      }
      // Strings (and voices) holding the bar's chord
      if (t.pad && beat === 0) {
        const c = t.chords[bar % t.chords.length];
        this.inst.pad(at, [midiOf(t, c) - 12, midiOf(t, c + 2) - 12, midiOf(t, c + 4) - 12, midiOf(t, c + 7) - 12], this.eighth * 8, t.drums ? 1 : 0.85, t.pad === 'choir');
      }
      // Drums
      if (t.drums) {
        const pattern = t.drums[bar % t.drums.length].trim().split(/\s+/);
        const d = pattern[beat];
        if (d === 'B') this.inst.bigDrum(at + human(), beat === 0 ? 1 : 0.85);
        else if (d === 'D') this.inst.drum(at + human(), true, beat === 0 ? 1 : 0.8);
        else if (d === 't') this.inst.drum(at + human(), false, 0.75 + Math.random() * 0.25);
      }
      if (t.jingles) {
        for (let h = 0; h < 2; h++) {
          if (t.jingles[(beat * 2 + h) % t.jingles.length] === 'j') this.inst.jingle(at + (h * this.eighth) / 2 + human(), (beat * 2 + h) % 4 === 0 ? 1 : 0.6);
        }
      }
    }
  }

  stop(when: number, fade = 1.5) {
    this.gain.gain.cancelScheduledValues(when);
    this.gain.gain.setValueAtTime(this.gain.gain.value || 1, when);
    this.gain.gain.linearRampToValueAtTime(0, when + fade);
    this.stopDrone(when);
    this.next = Number.POSITIVE_INFINITY;
  }
}

// ─────────────────────────────── The game's music

export type MusicKind = 'level' | 'scene' | 'off';

/** The level's music, played into `dest` (the game's master). Owned by GameAudio. */
export class LevelMusic {
  private bus: GainNode;
  private current: { player: TunePlayer; key: string } | null = null;
  private timer = 0;

  constructor(
    private ctx: AudioContext,
    dest: AudioNode,
  ) {
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.55;
    this.bus.connect(dest);
  }

  /** The music's loudness (the player's Music setting, 0–1). */
  setVolume(v: number) {
    const g = this.bus.gain;
    const now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0.55 * Math.max(0, Math.min(1, v)), now + 0.15);
  }

  /**
   * Play the level's tune or its scene tune (cross-fading from whatever is playing), or stop.
   * `fresh`: the level is starting, so the tune begins a little louder and settles. `late`: the
   * level's second half (level 7 changes its music after its middle scene).
   */
  set(level: number, kind: MusicKind, fresh = false, late = false) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const base = (late && LATE_TUNES[level]) || TUNES[level] || TUNES[1];
    const key = `${level}:${kind}:${base.name}`;
    if (this.current?.key === key) return;
    const old = this.current;
    old?.player.stop(now, kind === 'off' ? 1.2 : 1.6);
    if (old) window.setTimeout(() => old.player.gain.disconnect(), 3500);
    this.current = null;
    if (kind === 'off') return this.stopTimer();
    const tune = kind === 'scene' ? sceneTune(base) : base;
    const start = now + (old ? 0.6 : 0.08);
    const player = new TunePlayer(ctx, this.bus, tune, start);
    const g = player.gain.gain;
    g.setValueAtTime(0, now);
    if (fresh) {
      // Louder at the start of the level, then settling under the game
      g.linearRampToValueAtTime(1, start + 1.2);
      g.setValueAtTime(1, start + 12);
      g.linearRampToValueAtTime(0.62, start + 17);
    } else g.linearRampToValueAtTime(kind === 'scene' ? 0.8 : 0.62, start + 2);
    this.current = { player, key };
    this.startTimer();
  }

  private startTimer() {
    if (this.timer) return;
    const tick = () => this.current?.player.play(this.ctx.currentTime + 0.35);
    tick();
    this.timer = window.setInterval(tick, 90);
  }

  private stopTimer() {
    window.clearInterval(this.timer);
    this.timer = 0;
  }

  dispose() {
    this.stopTimer();
    this.current?.player.stop(this.ctx.currentTime, 0.2);
    this.current = null;
  }
}

// ─────────────────────────────── After Its Kind

/**
 * After Its Kind's music, the same for every level: calm and unhurried, like a morning in the
 * garden (Genesis 1–2): a harp in G major with a soft flute and strings, no drums.
 */
export const AFTER_ITS_KIND: Tune = {
  name: 'In the Garden',
  bpm: 66,
  root: 55,
  scale: [0, 2, 4, 5, 7, 9, 11],
  melody: ['4 - - - 2 - 4 5', '7 - - - 5 - 4 -', '2 - - - 0 - 2 4', '1 - - - - - . .', '4 - - - 5 - 7 8', '9 - - - 7 - 5 -', '4 - 5 - 2 - 1 -', '0 - - - - - . .'],
  chords: [0, 3, 5, 4, 0, 3, 1, 0],
  lyre: '0 4 7 9 7 4 2 4',
  lead: 'flute',
  tone: 'warm',
  pad: 'strings',
  alternate: false,
};

/**
 * One looping tune with its own audio (for a game without other sound, like After Its Kind).
 * Starts on the first tap (as browsers require); `setVolume` 0–1; `stop` fades it out.
 */
export class LoopMusic {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private player: TunePlayer | null = null;
  private timer = 0;
  private volume = 1;
  private unlock: () => void;

  constructor(private tune: Tune) {
    this.unlock = () => {
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    };
    window.addEventListener('pointerdown', this.unlock, { passive: true });
    window.addEventListener('keydown', this.unlock);
  }

  start() {
    if (this.player) return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx ??= new AC();
    } catch {
      return;
    }
    const ctx = this.ctx;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    this.gain = ctx.createGain();
    this.gain.gain.value = 0.5 * this.volume;
    const comp = ctx.createDynamicsCompressor();
    this.gain.connect(comp).connect(ctx.destination);
    this.player = new TunePlayer(ctx, this.gain, this.tune, ctx.currentTime + 0.1);
    this.player.gain.gain.setValueAtTime(0, ctx.currentTime);
    this.player.gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.5);
    const tick = () => this.player?.play(ctx.currentTime + 0.35);
    tick();
    this.timer = window.setInterval(tick, 90);
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.gain && this.ctx) this.gain.gain.linearRampToValueAtTime(0.5 * this.volume, this.ctx.currentTime + 0.15);
  }

  stop() {
    window.clearInterval(this.timer);
    this.timer = 0;
    if (this.player && this.ctx) this.player.stop(this.ctx.currentTime, 0.8);
    this.player = null;
  }

  dispose() {
    this.stop();
    window.removeEventListener('pointerdown', this.unlock);
    window.removeEventListener('keydown', this.unlock);
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx) window.setTimeout(() => void ctx.close().catch(() => {}), 1000);
  }
}
