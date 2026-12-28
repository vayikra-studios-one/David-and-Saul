import { useEffect, useState } from 'react';
import type { QuestionDifficulty } from '../../../../content/schema';
import { getSettings, setDifficultySetting, subscribeSettings } from '../../../../lib/settings';

export const DIFFICULTIES: QuestionDifficulty[] = ['easy', 'normal', 'hard'];
export const DIFFICULTY_LABEL: Record<QuestionDifficulty, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

// The difficulty lives in the shared settings (lib/settings.ts), which syncs it for signed-in
// players; this keeps the game's existing interface.
export const getDifficulty = (): QuestionDifficulty => getSettings().difficulty;

export function setDifficulty(d: QuestionDifficulty) {
  setDifficultySetting(d);
}

/** The chosen question difficulty. */
export function useDifficulty(): [QuestionDifficulty, (d: QuestionDifficulty) => void] {
  const [d, setD] = useState(getDifficulty);
  useEffect(() => subscribeSettings((s) => setD(s.difficulty)), []);
  return [d, setDifficulty];
}
