export {};
/** Checks before publishing: the questions, their recordings, the draw, and what is saved. */
import { existsSync, readFileSync } from 'node:fs';

const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  key: (i: number) => [...mem.keys()][i] ?? null,
  get length() {
    return mem.size;
  },
};

const { davidVsSaulQuestions } = await import('../src/content/questions');
const { drawQuestions, getEscapeLevels, questionsOfDifficulty } = await import('../src/content/repository');
const store = await import('../src/lib/store');

let fail = 0;
const ok = (name: string, cond: boolean) => {
  if (!cond) {
    fail++;
    console.log('✗', name);
  } else console.log('✓', name);
};

ok('seven levels', getEscapeLevels().length === 7);
ok('every question has its answer among its options', davidVsSaulQuestions.every((q) => q.answer >= 0));
for (const d of ['easy', 'normal', 'hard'] as const) ok(`${d}: at least 180 questions`, questionsOfDifficulty(d).length >= 180);
const manifest = JSON.parse(readFileSync('public/audio/dvs/manifest.json', 'utf8')) as { questions: Record<string, { file: string }>; lines: Record<string, { file: string }> };
ok('every question is recorded', davidVsSaulQuestions.every((q) => manifest.questions[q.id] && existsSync(`public/audio/dvs/${manifest.questions[q.id].file}`)));
ok('every line is recorded', Object.values(manifest.lines).every((l) => existsSync(`public/audio/dvs/${l.file}`)));

const all = questionsOfDifficulty('normal');
const asked = all.slice(0, all.length / 2).map((q) => q.id);
let fresh = 0;
for (let i = 0; i < 300; i++) fresh += drawQuestions('normal', 10, Math.random, [], asked).filter((q) => !asked.includes(q.id)).length;
ok('new questions come up about twice as often', fresh / 3000 > 0.6 && fresh / 3000 < 0.74);

store.recordLevel(1, 8, 10);
store.markQuestionsSeen('normal', ['N1']);
ok('progress is saved under the game’s own prefix (carried by the bridge)', [...mem.keys()].every((k) => k.startsWith(store.PREFIX)));
ok('completed levels are reported', store.completedLevels().join() === '1');

if (fail) process.exit(1);
