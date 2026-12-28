/**
 * The game's content: its levels, its questions, and the names of the places and events its levels
 * pass through (from the VAYIKRa app's map and timeline, December 2026: data/places-events.json).
 */
import type { EscapeLevel, GameDefinition, Id, QuestionDifficulty, QuizQuestion } from './schema';
import { davidVsSaulLevels } from './games/davidVsSaul';
import { davidVsSaulQuestions } from './questions';
import data from './data/places-events.json';

const places = data.places as Record<string, { id: Id; name: string }>;
const events = data.events as Record<string, { id: Id; title: string }>;
const questionsById = new Map(davidVsSaulQuestions.map((q) => [q.id, q]));

export const getGame = (id: Id): GameDefinition | undefined => (id === data.game.id ? (data.game as GameDefinition) : undefined);
export const getPlace = (id: Id) => places[id];
export const getEvent = (id: Id) => events[id];
export const getEscapeLevels = (): EscapeLevel[] => davidVsSaulLevels;
export const getEscapeLevel = (n: number) => davidVsSaulLevels.find((l) => l.number === n);
export const getQuestion = (id: Id) => questionsById.get(id);

/** Every question of one difficulty. */
export const questionsOfDifficulty = (d: QuestionDifficulty): QuizQuestion[] =>
  davidVsSaulQuestions.filter((q) => q.difficulty === d);

/** How much likelier a question the player has never been asked is to be drawn than one they have. */
export const NEW_QUESTION_WEIGHT = 2;

/**
 * A run's questions at a difficulty. Questions already asked in this playthrough (`seen`) are left
 * out until the bank runs dry. Of the rest, those never asked in any playthrough (not in `asked`)
 * are twice as likely to be drawn as those asked in an earlier one, so each playthrough brings
 * mostly new questions without shutting out the old.
 */
export function drawQuestions(
  d: QuestionDifficulty,
  count: number,
  rand: () => number = Math.random,
  seen: string[] = [],
  asked: string[] = [],
): QuizQuestion[] {
  const was = new Set(seen);
  const ever = new Set(asked);
  // Weighted draw without replacement: each question gets the key u^(1/weight) and the largest keys win.
  const pool = questionsOfDifficulty(d)
    .filter((q) => !was.has(q.id))
    .map((q) => ({ q, key: Math.pow(rand() || Number.MIN_VALUE, 1 / (ever.has(q.id) ? 1 : NEW_QUESTION_WEIGHT)) }))
    .sort((a, b) => b.key - a.key)
    .map((x) => x.q);
  if (pool.length < count) {
    // The bank is used up: the longest-ago asked come round again
    const again = seen.map((id) => questionsById.get(id)).filter((q): q is QuizQuestion => !!q && q.difficulty === d);
    pool.push(...again.slice(0, count - pool.length));
  }
  return pool.slice(0, count);
}

