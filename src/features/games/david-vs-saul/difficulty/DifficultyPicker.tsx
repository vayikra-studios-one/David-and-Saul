import type { QuestionDifficulty } from '../../../../content/schema';
import { DIFFICULTIES, DIFFICULTY_LABEL, useDifficulty } from './difficulty';
import s from './Difficulty.module.css';

const BARS: Record<QuestionDifficulty, number> = { easy: 1, normal: 2, hard: 3 };

/** Three rising bars, as many lit as the difficulty is hard. */
export function DifficultyIcon({ difficulty }: { difficulty: QuestionDifficulty }) {
  return (
    <svg className={s.icon} width="18" height="16" viewBox="0 0 18 16" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <rect key={i} x={1 + i * 6} y={10 - i * 4} width="4" height={6 + i * 4} rx="1" className={i < BARS[difficulty] ? s.barOn : s.barOff} />
      ))}
    </svg>
  );
}

/** Easy / Normal / Hard. Changing it calls `onChange` after saving the choice. */
export function DifficultyPicker({ compact, onChange }: { compact?: boolean; onChange?: (d: QuestionDifficulty) => void }) {
  const [value, set] = useDifficulty();
  return (
    <div className={`${s.picker} ${compact ? s.compact : ''}`} role="radiogroup" aria-label="Question difficulty">
      {DIFFICULTIES.map((d) => (
        <button
          key={d}
          role="radio"
          aria-checked={value === d}
          className={`${s.option} ${s[d]} ${value === d ? s.on : ''}`}
          onClick={() => {
            if (d === value) return;
            set(d);
            onChange?.(d);
          }}
        >
          <DifficultyIcon difficulty={d} />
          <span className={s.label}>{DIFFICULTY_LABEL[d]}</span>
        </button>
      ))}
    </div>
  );
}

/** The coloured tag shown on each question. */
export function DifficultyBadge({ difficulty }: { difficulty: QuestionDifficulty }) {
  return (
    <span className={`${s.badge} ${s[difficulty]}`}>
      <span className={s.dot} />
      {DIFFICULTY_LABEL[difficulty]}
    </span>
  );
}
