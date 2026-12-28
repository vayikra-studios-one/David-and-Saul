/** The game's settings: question difficulty and sound (kept with the rest of its progress). */
import { useEffect, useState } from 'react';
import type { QuestionDifficulty } from '../content/schema';

export interface Settings {
  difficulty: QuestionDifficulty;
  /** Sound and voices. */
  sound: boolean;
}

const KEY = 'david-and-saul:settings';

function read(): Settings {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      difficulty: v.difficulty === 'easy' || v.difficulty === 'hard' ? v.difficulty : 'normal',
      sound: v.sound !== false,
    };
  } catch {
    return { difficulty: 'normal', sound: true };
  }
}

let current = read();
const listeners = new Set<(s: Settings) => void>();

export const getSettings = (): Settings => current;

export function updateSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* not saved: still applies for now */
  }
  listeners.forEach((l) => l(current));
}

export const setDifficultySetting = (difficulty: QuestionDifficulty) => updateSettings({ difficulty });
export const setSoundSetting = (sound: boolean) => updateSettings({ sound });

export function subscribeSettings(l: (s: Settings) => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useSettings(): Settings {
  const [s, setS] = useState(current);
  useEffect(() => subscribeSettings(setS), []);
  return s;
}
