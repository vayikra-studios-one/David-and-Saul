import type { QuestionDifficulty, QuestionType, QuizQuestion } from '../schema';
import davidVsSaulBank from './davidVsSaul.json';
import davidVsSaulMore from './davidVsSaulMore.json';
import { applyCollection, itemOverride } from '../../lib/content/store';

/** The bank exactly as supplied (davidVsSaul.json). */
export interface RawQuestion {
  id: string;
  difficulty: string;
  type: string;
  question: string;
  options: string[];
  correctAnswer: string;
}

/**
 * As supplied (the editor's originals): the first bank, then more on the lives of David and Saul and
 * the people around them (davidVsSaulMore.json, each with its Bible reference).
 */
export const QUESTIONS_ORIGINAL: RawQuestion[] = [...davidVsSaulBank.questionBank, ...davidVsSaulMore.questionBank];

/** With Admin → Content's changes (edited, hidden and added questions). */
export const rawDavidVsSaulQuestions: RawQuestion[] = applyCollection('questions', QUESTIONS_ORIGINAL, (q) => q.id).filter(
  // A question is only used if its answer is one of its options.
  (q) => q.options.length >= 2 && q.options.some((o) => o.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()),
);

/** Questions whose words changed in Admin → Content: their recorded reading no longer matches, so it isn't played. */
export const UNRECORDED_QUESTIONS = new Set(
  rawDavidVsSaulQuestions.filter((q) => {
    const o = itemOverride<RawQuestion>('questions', q.id);
    return !!o && (o.added || (o.patch && ('question' in o.patch || 'options' in o.patch)));
  }).map((q) => q.id),
);

const DIFFICULTY: Record<string, QuestionDifficulty> = { EASY: 'easy', NORMAL: 'normal', HARD: 'hard' };
const TYPE: Record<string, QuestionType> = { MCQ: 'mcq', TRUE_FALSE: 'true-false', FILL_BLANK: 'fill-blank' };

const norm = (s: string) => s.trim().toLowerCase();

function toQuiz(r: RawQuestion): QuizQuestion {
  return {
    id: r.id,
    difficulty: DIFFICULTY[r.difficulty],
    type: TYPE[r.type],
    question: r.question,
    options: r.options,
    answer: r.options.findIndex((o) => norm(o) === norm(r.correctAnswer)),
  };
}

/** The David and Saul question bank. */
export const davidVsSaulQuestions: QuizQuestion[] = rawDavidVsSaulQuestions.map(toQuiz);

/** Every question in the app. */
export const questionBank: QuizQuestion[] = [...davidVsSaulQuestions];
