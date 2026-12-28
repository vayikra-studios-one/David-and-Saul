/**
 * Sound for David and Saul.
 *
 * - Voices are recorded files made with Kokoro-82M (scripts/voices/generate.py)
 *   and kept in public/audio/dvs/: a narrator (Michael) reads each question
 *   and its choices; Saul, David and Samuel are one voice (Onyx) shaped with
 *   pitch and pace; the women's song is a crowd of the female voices.
 *   Every spoken line is also captioned, so the game reads the same with
 *   sound off.
 * - Effects (spear whoosh and impact, footsteps, timbrels, the arrival
 *   chord) are synthesised with the Web Audio API, so they play instantly.
 *
 * Sound is on by default; the choice is remembered on this device.
 */

import { UNRECORDED_QUESTIONS } from '../../../../content/questions';
import manifest from '../../../../../public/audio/dvs/manifest.json';
import type { QuizQuestion } from '../../../../content/schema';
import { getSettings, setSoundSetting } from '../../../../lib/settings';
import { LevelMusic, type MusicKind } from './music';
import { getGameVolume, onGameVolume } from '../../../../lib/gameVolume';

export type Speaker = 'narrator' | 'women' | 'saul' | 'david' | 'samuel' | 'jonathan' | 'priest' | 'doeg' | 'achish' | 'servant' | 'gad' | 'man' | 'ziphite' | 'messenger' | 'abishai' | 'abner' | 'michal' | 'goliath' | 'nathan' | 'queen' | 'barzillai';

export interface Line {
  /** Audio file key in public/audio/dvs/lines/. */
  key?: string;
  who: Speaker;
  text: string;
  /** Scripture reference when the words are the Bible's; omitted for dramatised lines. */
  ref?: string;
}

/** Voice files, relative to the page (Vite serves public/ at the site root). */
const BASE = 'audio/dvs/';

type Entry = { file: string; seconds: number };

/** Recorded sound effects (in public/audio/dvs/sfx), credited in the game's notice. */
const SWORD_FILE = 'sfx/draw-sword.mp3';

/**
 * The Artifact preview cannot hold one file per recording, so its build packs
 * them into a few JSON bundles (path → base64 MP3) and sets this flag. The
 * real app (Vite, Capacitor) leaves it unset and fetches each file.
 */
declare const __AUDIO_PACKS__: boolean | undefined;
const PACKED = typeof __AUDIO_PACKS__ !== 'undefined' && __AUDIO_PACKS__;
/** Which bundle holds a file: `lines`, or the questions forty at a time by difficulty (`q-E0`, `q-N3`…). */
export const packOf = (file: string) => {
  const m = /^q\/([A-Z])(\d+)\.mp3$/.exec(file);
  return m ? `q-${m[1]}${Math.floor(Number(m[2]) / 40)}` : 'lines';
};
const packs = new Map<string, Promise<Record<string, string>>>();
function fromPack(file: string): Promise<ArrayBuffer> {
  const name = packOf(file);
  let p = packs.get(name);
  if (!p) {
    p = fetch(`${BASE}packs/${name}.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
    packs.set(name, p);
  }
  return p.then((all) => {
    const b64 = all[file];
    if (!b64) return Promise.reject(404);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  });
}
// Questions edited in Admin → Content have no recording of their new words.
const QUESTIONS = Object.fromEntries(
  Object.entries((manifest as { questions: Record<string, Entry> }).questions).filter(([id]) => !UNRECORDED_QUESTIONS.has(id)),
) as Record<string, Entry>;
const LINES = (manifest as { lines: Record<string, Entry> }).lines;

/** Seconds of narration for a question (0 if it has no recording). */
export const questionAudioSeconds = (id: string) => QUESTIONS[id]?.seconds ?? 0;
/** Seconds of a spoken line (0 if it has no recording). */
export const lineAudioSeconds = (key: string) => LINES[key]?.seconds ?? 0;

// The sound setting lives in the shared settings (lib/settings.ts), which syncs it for signed-in players.
const readOn = (): boolean => getSettings().sound;

export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  /** The music's own way out, apart from the voices (so speech never changes its loudness). */
  private musicOut: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private buffers = new Map<string, Promise<AudioBuffer | null>>();
  /** Voice clips playing or queued. */
  private playing = new Set<AudioBufferSourceNode>();
  /** When the last queued voice clip ends (AudioContext time). */
  private endsAt = 0;
  /** Bumped on every stop, so a file still loading does not start late. */
  private generation = 0;
  on = readOn();
  /** The level's music (music.ts), and what it should be playing. */
  private music: LevelMusic | null = null;
  private wanted: { level: number; kind: MusicKind; late: boolean } | null = null;

  constructor() {
    // Browsers only allow sound after a tap or key press: resume on the next one.
    const unlock = () => this.context()?.resume().catch(() => {});
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    const unVolume = onGameVolume((v) => this.applyVolume(v.music, v.voice), 'david-vs-saul');
    this.dispose = () => {
      unVolume();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      this.stopSpeech();
      this.music?.dispose();
      this.music = null;
      this.ctx?.close().catch(() => {});
      this.ctx = null;
    };
  }

  dispose: () => void;

  setOn(on: boolean) {
    this.on = on;
    setSoundSetting(on);
    if (!on) {
      this.stopSpeech();
      this.music?.set(this.wanted?.level ?? 1, 'off');
    } else {
      this.context()?.resume().catch(() => {});
      if (this.wanted) this.setMusic(this.wanted.level, this.wanted.kind, false, this.wanted.late);
    }
  }

  /** The player's music and voice volumes (0–1, from the menu). */
  private applyVolume(music: number, voice: number) {
    this.music?.setVolume(music);
    if (this.voiceBus && this.ctx) this.voiceBus.gain.setTargetAtTime(1.1 * voice, this.ctx.currentTime, 0.05);
  }

  /**
   * The music: the level's tune, its scene tune (mid-level and closing cutscenes), or none.
   * `fresh` as the level starts: a little louder at first. `late`: the level's second half (level 7
   * changes its music after its middle scene).
   */
  setMusic(level: number, kind: MusicKind, fresh = false, late = false) {
    // Starting again after being caught is a fresh start too.
    if (kind === 'level' && (!this.wanted || this.wanted.kind === 'off')) fresh = true;
    this.wanted = { level, kind, late };
    const ctx = this.ready();
    if (!ctx || !this.musicOut) return;
    if (!this.music) {
      this.music = new LevelMusic(ctx, this.musicOut);
      this.music.setVolume(getGameVolume('david-vs-saul').music);
    }
    this.music.set(level, kind, fresh, late);
  }

  /** Pause and resume everything (the game's pause). */
  pause(paused: boolean) {
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'closed') return;
    (paused ? ctx.suspend() : ctx.resume()).catch(() => {});
  }

  // ─────────────────────────── voice files

  private load(file: string): Promise<AudioBuffer | null> {
    let p = this.buffers.get(file);
    if (!p) {
      const ctx = this.context();
      p = !ctx
        ? Promise.resolve(null)
        : (PACKED ? fromPack(file) : fetch(BASE + file).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))))
            .then((b) => ctx.decodeAudioData(b))
            .catch(() => null);
      this.buffers.set(file, p);
    }
    return p;
  }

  /** Fetch voice files ahead of time: the level's lines and this run's questions. */
  preload(questionIds: string[], lineKeys: string[]) {
    for (const id of questionIds) if (QUESTIONS[id]) this.load(QUESTIONS[id].file);
    for (const k of lineKeys) if (LINES[k]) this.load(LINES[k].file);
  }

  /** Until when (audio clock) a line must not be cut off, such as David's cry over the showbread. */
  private keepUntil = 0;

  /** Seconds before the protected line has been said. */
  /** Seconds until every queued voice clip has finished. */
  queuedFor() {
    return this.ctx ? Math.max(0, this.endsAt - this.ctx.currentTime) : 0;
  }

  busyFor() {
    return this.ctx ? Math.max(0, this.keepUntil - this.ctx.currentTime) : 0;
  }

  private async play(file: string, interrupt: boolean) {
    if (!this.on) return;
    if (interrupt) this.stopSpeech();
    const gen = this.generation;
    const buf = await this.load(file);
    const ctx = this.ready();
    if (!buf || !ctx || gen !== this.generation || !this.voiceBus) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.voiceBus);
    src.onended = () => this.playing.delete(src);
    // Without `interrupt`, a line waits for the one being spoken to finish.
    const at = Math.max(ctx.currentTime, this.endsAt);
    this.playing.add(src);
    this.endsAt = at + buf.duration;
    src.start(at);
  }

  /** Speak a line. `interrupt` cuts off whatever is being said. */
  say(line: Line, interrupt = false, keep = false) {
    const entry = line.key ? LINES[line.key] : undefined;
    if (!entry) return;
    if (keep && this.ctx) this.keepUntil = Math.max(this.ctx.currentTime, this.endsAt * (interrupt ? 0 : 1)) + entry.seconds + 0.35;
    void this.play(entry.file, interrupt);
  }

  /** The narrator reads a question and its choices. */
  readQuestion(q: QuizQuestion) {
    const entry = QUESTIONS[q.id];
    // A protected line finishes first; the question follows it.
    if (entry) void this.play(entry.file, this.busyFor() <= 0);
  }

  stopSpeech() {
    this.generation++;
    for (const src of this.playing) {
      try {
        src.stop();
      } catch {
        /* already stopped */
      }
    }
    this.playing.clear();
    this.endsAt = 0;
  }

  // ─────────────────────────── synthesis helpers

  private context(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.8;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      this.voiceBus = this.ctx.createGain();
      this.voiceBus.gain.value = 1.1 * getGameVolume('david-vs-saul').voice;
      this.voiceBus.connect(this.master);
      // The music skips the voices' compressor: otherwise it would still dip whenever someone speaks
      this.musicOut = this.ctx.createGain();
      this.musicOut.gain.value = 0.8;
      const musicComp = this.ctx.createDynamicsCompressor();
      this.musicOut.connect(musicComp).connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  private ready() {
    if (!this.on) return null;
    const ctx = this.context();
    if (!ctx || !this.master || ctx.state === 'closed') return null;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  private env(ctx: AudioContext, at: number, peak: number, attack: number, hold: number, release: number) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + attack);
    g.gain.setValueAtTime(peak, at + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release);
    g.connect(this.master!);
    return g;
  }

  private noiseBurst(at: number, dur: number, filter: BiquadFilterType, from: number, to: number, peak: number, q = 1) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + dur);
    src.connect(f).connect(this.env(ctx, at, peak, Math.min(0.02, dur / 4), 0, dur));
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.1);
  }

  private tone(at: number, type: OscillatorType, from: number, to: number, dur: number, peak: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + dur);
    o.connect(this.env(ctx, at, peak, 0.005, 0, dur));
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  // ─────────────────────────── game sounds

  /** David leaps: a quick "hup". */
  davidJump() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Cloth and air as he leaps
    this.noiseBurst(t, 0.22, 'bandpass', 900, 2600, 0.16, 1.2);
  }


  /**
   * A footfall on a dry road: a soft low thud and the scuff of grit. `loud` 0–1; `heavy` for a
   * pursuer (lower, with a little clink of gear). Each one varies a touch so a run does not tick.
   */
  footstep(loud = 1, heavy = false) {
    const ctx = this.ready();
    if (!ctx || loud <= 0.01) return;
    const t = ctx.currentTime + Math.random() * 0.012;
    const v = Math.min(1, loud) * (0.85 + Math.random() * 0.3);
    const p = heavy ? 0.8 : 1 + (Math.random() - 0.5) * 0.12;
    this.tone(t, 'sine', 105 * p, 48 * p, heavy ? 0.09 : 0.07, 0.2 * v);
    this.noiseBurst(t, heavy ? 0.07 : 0.055, 'lowpass', 1900 * p, 260, 0.11 * v);
    this.noiseBurst(t + 0.008, 0.035, 'bandpass', 3400 * p, 2400 * p, 0.035 * v, 1.4);
    if (heavy && Math.random() < 0.35) this.noiseBurst(t + 0.03, 0.04, 'bandpass', 4600, 4100, 0.03 * v, 9);
  }

  /** The spear strikes David: an impact and a cry. */
  davidHit() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.noiseBurst(t, 0.12, 'lowpass', 2400, 400, 0.6);
    this.tone(t, 'sine', 120, 45, 0.28, 0.75);
    this.noiseBurst(t + 0.12, 0.2, 'lowpass', 600, 150, 0.3);
  }


  /** David is caught: a cry and a fall. */
  davidCaught() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t + 0.9, 'sine', 90, 40, 0.4, 0.75);
    this.noiseBurst(t + 0.9, 0.35, 'lowpass', 900, 200, 0.45);
  }


  /** Saul draws back the spear: a low growl. */
  saulWindup() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    // A low swell as the spear goes up
    this.tone(t, 'triangle', 55, 78, 0.9, 0.14);
    this.noiseBurst(t + 0.1, 0.5, 'bandpass', 3000, 5200, 0.05, 6);
  }


  /** Saul throws: a shout and the spear's whoosh. */
  saulThrow() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.noiseBurst(t, 0.55, 'bandpass', 450, 2800, 0.5, 2.5);
  }


  /** The spear passes under David and buries itself in the ground. */
  spearMiss() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t, 'triangle', 170, 60, 0.18, 0.4);
    this.noiseBurst(t, 0.08, 'bandpass', 1500, 600, 0.35, 3);
    // The shaft quivering
    this.tone(t + 0.02, 'sine', 330, 300, 0.35, 0.12);
  }

  /** Saul closes in: heavy running steps. */
  saulCloser() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const at = t + i * (0.22 - i * 0.02);
      this.tone(at, 'sine', 95, 45, 0.14, 0.45);
      this.noiseBurst(at, 0.08, 'lowpass', 700, 200, 0.25);
    }
  }

  /** Saul seizes David: a roar. */
  saulCaptures() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t, 'sine', 70, 32, 1.2, 0.6);
    this.tone(t, 'sawtooth', 55, 45, 1.1, 0.08);
    this.noiseBurst(t, 0.2, 'lowpass', 1200, 200, 0.4);
  }


  /** Saul falls before Samuel at Naioth: a long, falling groan. */
  saulFails() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t, 'triangle', 196, 98, 1.6, 0.12);
    this.tone(t + 1.1, 'sine', 80, 40, 0.45, 0.55);
    this.noiseBurst(t + 1.1, 0.3, 'lowpass', 700, 150, 0.3);
  }


  /** The women's timbrels and a frame drum, for `seconds`. */
  timbrels(seconds: number) {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const beat = 0.34;
    for (let i = 0; i * beat < seconds; i++) {
      const at = t + i * beat;
      const accent = i % 4 === 0;
      // Jingles
      this.noiseBurst(at, accent ? 0.22 : 0.14, 'bandpass', 8500, 6000, accent ? 0.22 : 0.13, 3);
      if (i % 2 === 1) this.noiseBurst(at + beat / 2, 0.1, 'bandpass', 9000, 7000, 0.08, 3);
      // Frame drum on the strong beats
      if (i % 2 === 0) this.tone(at, 'sine', accent ? 140 : 120, 60, 0.3, accent ? 0.5 : 0.3);
    }
  }

  /** Soldiers heard in the distance: marching feet, the clink of arms, a rising murmur. */
  soldiers() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 14; i++) {
      const at = t + i * 0.26 + (i % 2) * 0.03;
      const loud = 0.12 + (i / 14) * 0.25;
      this.tone(at, 'sine', 80, 45, 0.12, loud);
      this.noiseBurst(at, 0.06, 'lowpass', 600, 200, loud * 0.5);
      if (i % 3 === 1) this.noiseBurst(at + 0.08, 0.05, 'bandpass', 4200, 3600, loud * 0.35, 8);
    }
    this.noiseBurst(t + 0.8, 2.8, 'bandpass', 300, 700, 0.12, 0.8);
  }

  /** A bright two-note chime (a gift received, a life gained). */
  chime() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t, 'sine', 660, 660, 0.5, 0.18);
    this.tone(t + 0.12, 'sine', 990, 990, 0.7, 0.16);
  }

  /** The question clock: a dry tick, sharper and higher as time runs out (urgency 0 → 1). */
  tick(urgency: number) {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const u = Math.max(0, Math.min(1, urgency));
    this.noiseBurst(t, 0.03, 'highpass', 3200 + u * 2200, 3200 + u * 2200, 0.05 + u * 0.05, 0.7);
    this.tone(t, 'square', 1500 + u * 900, 1300 + u * 700, 0.025, 0.018 + u * 0.03);
  }

  /** A bowstring drawn and loosed. */
  bowstring() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime + 0.85;
    this.tone(t, 'triangle', 240, 170, 0.25, 0.3);
    this.noiseBurst(t + 0.02, 0.5, 'bandpass', 2400, 900, 0.18, 2);
  }

  /**
   * A sword drawn from its sheath: the recording "Draw sword" by mokasza (freesound.org,
   * CC BY 4.0), or, if it cannot be loaded, a synthesised scrape and ring.
   */
  unsheathe() {
    const ctx = this.ready();
    if (!ctx) return;
    this.load(SWORD_FILE).then((buf) => {
      if (!buf || !this.master || ctx.state === 'closed') return this.unsheatheSynth();
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = 0.95;
      src.connect(g).connect(this.master);
      src.start();
    });
  }

  /** Fetch the recorded effects ahead of time. */
  preloadSfx() {
    if (this.context()) this.load(SWORD_FILE);
  }

  private unsheatheSynth() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.noiseBurst(t, 0.42, 'bandpass', 2200, 6800, 0.22, 6);
    this.noiseBurst(t + 0.05, 0.36, 'highpass', 3000, 7000, 0.08, 1);
    [2630, 3950, 5210].forEach((hz, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = hz;
      o.connect(this.env(ctx, t + 0.4, 0.07 / (i + 1), 0.004, 0, 1.6));
      o.start(t + 0.4);
      o.stop(t + 2.1);
    });
  }

  /** Someone watching unseen: a low, uneasy swell with a faint, dissonant shimmer above it. */
  spy() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [[73.4, 0.12], [77.8, 0.09], [622, 0.018], [659, 0.014]].forEach(([hz, peak]) => {
      const o = ctx.createOscillator();
      o.type = hz < 200 ? 'triangle' : 'sine';
      o.frequency.value = hz;
      o.connect(this.env(ctx, t, peak, 1.2, 1.4, 1.8));
      o.start(t);
      o.stop(t + 4.6);
    });
    this.noiseBurst(t + 0.2, 2.6, 'bandpass', 380, 260, 0.05, 3);
  }

  /** A dull blow, and silence (the scene cuts away). */
  fall() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t, 'sine', 70, 34, 0.6, 0.6);
    this.noiseBurst(t, 0.3, 'lowpass', 500, 120, 0.35);
  }

  /** A soft, rising chord as David reaches Samuel. */
  arrival() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [220, 277.2, 329.6, 440].forEach((hz, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = hz;
      o.connect(this.env(ctx, t + i * 0.12, 0.09, 0.6, 1.2, 1.6));
      o.start(t + i * 0.12);
      o.stop(t + 4);
    });
  }
}
