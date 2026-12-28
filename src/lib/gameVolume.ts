/**
 * The games' music and voice volumes (0–1), set by the player in a game's menu. Kept on this device
 * only (like other small per-device choices). Each game that has its own defaults keeps its own pair
 * (David and Saul starts with the music at half and the voices full, so the words come through);
 * every other game shares one pair.
 */
const KEY = 'david-and-saul:volume';

export interface GameVolume {
  music: number;
  voice: number;
}

/** Games with their own volumes and their starting values. */
const OWN: Record<string, GameVolume> = {
  'david-vs-saul': { music: 0.5, voice: 1 },
};
const SHARED_DEFAULTS: GameVolume = { music: 1, voice: 1 };
const clamp = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d);

const slot = (game?: string) => (game && OWN[game] ? game : '');
const keyOf = (_s: string) => KEY;

const current = new Map<string, GameVolume>();
const listeners = new Map<string, Set<(v: GameVolume) => void>>();

export function getGameVolume(game?: string): GameVolume {
  const s = slot(game);
  const have = current.get(s);
  if (have) return have;
  let saved: Partial<GameVolume> = {};
  try {
    saved = JSON.parse(localStorage.getItem(keyOf(s)) ?? '{}') as Partial<GameVolume>;
  } catch {
    /* private mode or bad data: defaults */
  }
  const d = s ? OWN[s] : SHARED_DEFAULTS;
  const v = { music: clamp(saved.music, d.music), voice: clamp(saved.voice, d.voice) };
  current.set(s, v);
  return v;
}

export function setGameVolume(change: Partial<GameVolume>, game?: string) {
  const s = slot(game);
  const v = getGameVolume(s);
  const next = { music: clamp(change.music, v.music), voice: clamp(change.voice, v.voice) };
  current.set(s, next);
  try {
    localStorage.setItem(keyOf(s), JSON.stringify(next));
  } catch {
    /* not saved: still applies for now */
  }
  for (const l of listeners.get(s) ?? []) l(next);
}

export function onGameVolume(listener: (v: GameVolume) => void, game?: string): () => void {
  const s = slot(game);
  if (!listeners.has(s)) listeners.set(s, new Set());
  listeners.get(s)!.add(listener);
  return () => listeners.get(s)?.delete(listener);
}
