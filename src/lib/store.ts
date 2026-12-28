/**
 * David and Saul's saved progress, on this device (and, inside the VAYIKRa app, with the player's
 * account: every key here starts with "david-and-saul:", which the bridge carries; see
 * vayikraBridge.ts). Same shapes as when the game was part of the app, so a player's progress
 * from then is handed over as it was.
 */
import { useEffect, useState } from 'react';
import { isAdmin, onAdmin } from '../vayikraBridge';

export const PREFIX = 'david-and-saul:';
const PROGRESS_KEY = `${PREFIX}progress`;
const CARRY_KEY = `${PREFIX}carry`;
const SEEN_KEY = `${PREFIX}seen`;

export interface LevelProgress {
  completed: boolean;
  /** Best right answers in one completed run. */
  best: number;
  of: number;
}

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
onAdmin(emit);

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage is optional */
  }
  emit();
}

export const getProgress = () => read<Record<number, LevelProgress>>(PROGRESS_KEY, {});

/** The levels completed (for the app's Game record). */
export const completedLevels = (): number[] =>
  Object.entries(getProgress())
    .filter(([, p]) => p?.completed)
    .map(([n]) => Number(n))
    .filter((n) => Number.isInteger(n) && n >= 1)
    .sort((a, b) => a - b);

/** Record a completed run of a level, keeping the best score. */
export function recordLevel(level: number, correct: number, of: number) {
  const all = getProgress();
  const prev = all[level];
  all[level] = { completed: true, best: Math.max(prev?.best ?? 0, correct), of };
  write(PROGRESS_KEY, all);
}

export function resetProgress() {
  write(PROGRESS_KEY, {});
  write(CARRY_KEY, {});
}

// ─────────────────────────────── what carries from level to level

/** What David takes into a level: lives left, and any power-ups not yet used. */
export interface Carry {
  lives: number;
  /** The showbread, not yet eaten. */
  bread: boolean;
  /** Goliath's sword. */
  sword: boolean;
  /** Men running with David who take a spear for him. */
  followers: number;
  /** Companies of the band, each able to draw the pursuit off once. */
  companies: number;
}

export const FRESH: Carry = { lives: 3, bread: false, sword: false, followers: 0, companies: 0 };

/** What level `n` starts with: whatever the last completion of level n − 1 left. Level 1 starts fresh. */
export function carryInto(n: number): Carry {
  if (n <= 1) return FRESH;
  const all = read<Record<number, Carry>>(CARRY_KEY, {});
  return { ...FRESH, ...(all[n - 1] ?? {}) };
}

/** Record what David leaves level `n` with. */
export function recordCarry(n: number, c: Carry) {
  const all = read<Record<number, Carry>>(CARRY_KEY, {});
  all[n] = c;
  write(CARRY_KEY, all);
}

// ─────────────────────────────── questions already asked

/** Question ids drawn so far in this playthrough, per difficulty, oldest first. */
export function seenQuestions(difficulty: string): string[] {
  return read<Record<string, string[]>>(SEEN_KEY, {})[difficulty] ?? [];
}

/**
 * Every question ever asked at a difficulty, over all playthroughs (kept beside the playthrough's
 * list, under `asked:<difficulty>`). Questions not in it are new to the player and drawn twice as
 * often (repository.drawQuestions).
 */
export function askedQuestions(difficulty: string): string[] {
  const all = read<Record<string, string[]>>(SEEN_KEY, {});
  return [...new Set([...(all[`asked:${difficulty}`] ?? []), ...(all[difficulty] ?? [])])];
}

/** Remember questions as asked (so later levels of the playthrough draw others). */
export function markQuestionsSeen(difficulty: string, ids: string[]) {
  const all = read<Record<string, string[]>>(SEEN_KEY, {});
  const prev = (all[difficulty] ?? []).filter((id) => !ids.includes(id));
  all[difficulty] = [...prev, ...ids];
  const ever = all[`asked:${difficulty}`] ?? [];
  all[`asked:${difficulty}`] = [...ever, ...ids.filter((id) => !ever.includes(id))];
  write(SEEN_KEY, all);
}

/** A new playthrough (level 1 begins): every question may be asked again; new ones stay favoured. */
export function clearSeenQuestions() {
  const all = read<Record<string, string[]>>(SEEN_KEY, {});
  const kept: Record<string, string[]> = {};
  for (const [k, ids] of Object.entries(all)) {
    if (k.startsWith('asked:')) kept[k] = [...new Set([...(kept[k] ?? []), ...ids])];
    else kept[`asked:${k}`] = [...new Set([...(kept[`asked:${k}`] ?? []), ...(all[`asked:${k}`] ?? []), ...ids])];
  }
  write(SEEN_KEY, kept);
}

/** The app's administrators can open every level without finishing the ones before. */
export const allLevelsOpen = () => isAdmin();

/** A level can be played once the one before it has been completed. */
export const canPlayLevel = (n: number) => allLevelsOpen() || n <= 1 || !!getProgress()[n - 1]?.completed;

/** Re-render when progress changes. */
export function useStore<T>(get: () => T): T {
  const [v, setV] = useState(get);
  useEffect(() => {
    const l = () => setV(get());
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return v;
}
