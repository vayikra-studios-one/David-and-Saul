/**
 * Headless playtest for David and Saul.
 * `npx tsx scripts/simulate-level.ts [levelNumber]`
 * Runs bots that answer with a set accuracy, at every difficulty, and checks
 * the rules: a right answer is always leapt and never costs ground; a wrong
 * one always strikes David and brings Saul one step closer.
 */
import { drawQuestions, getEscapeLevel } from '../src/content/repository';
import type { QuestionDifficulty } from '../src/content/schema';
import { ChaseSim } from '../src/features/games/david-vs-saul/play/chase';

const level = getEscapeLevel(Number(process.argv[2] ?? 1))!;
const bots = [
  { name: 'all right', accuracy: 1 },
  { name: '80% right', accuracy: 0.8 },
  { name: '50% right', accuracy: 0.5 },
  { name: 'all wrong', accuracy: 0 },
  { name: 'never answers', accuracy: -1 },
];

let failures = 0;
const fail = (m: string) => {
  failures++;
  console.error('  ✕ ' + m);
};

for (const difficulty of ['easy', 'normal', 'hard'] as QuestionDifficulty[]) {
  console.log(`\n${difficulty}`);
  for (const bot of bots) {
    let seed = 11;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const questions = drawQuestions(difficulty, level.questionCount, rand);
    if (new Set(questions.map((q) => q.id)).size !== questions.length) fail('a question repeats in one run');
    if (questions.some((q) => q.difficulty !== difficulty)) fail('a question of the wrong difficulty was drawn');
    const sim = new ChaseSim(level.tuning, questions);
    let answerAt = -1;
    let leadBefore = sim.lead;
    let lastRight: boolean | null = null;
    let realTime = 0;
    for (let step = 0; step < 120 * 600 && sim.phase === 'running'; step++) {
      const ws = sim.activeWaystone;
      if (ws && answerAt < 0) answerAt = realTime + 1.5;
      if (ws && bot.accuracy >= 0 && realTime >= answerAt) {
        const right = rand() < bot.accuracy;
        const q = ws.question;
        sim.answer(right ? q.answer : (q.answer + 1) % q.options.length);
        answerAt = -1;
      }
      if (!ws) answerAt = -1;
      sim.update(1 / 120);
      realTime += 1 / 120;
      for (const e of sim.drainEvents()) {
        if (e.type === 'answer') {
          lastRight = e.correct;
          leadBefore = sim.lead;
        }
        if (e.type === 'dodge' && lastRight !== true) fail('David leapt a spear after a wrong answer');
        if (e.type === 'hit' && lastRight !== false) fail('a spear hit David after a right answer');
      }
      if (lastRight === true && sim.lead < leadBefore - 0.01) fail('Saul gained ground after a right answer');
    }
    const expectCaught = sim.answered - sim.correct >= level.tuning.strikes;
    if (expectCaught !== (sim.phase === 'caught')) fail(`${bot.name}: phase ${sim.phase} after ${sim.answered - sim.correct} wrong`);
    if (sim.phase === 'finished' && sim.answered !== level.questionCount) fail(`${bot.name}: finished with ${sim.answered} answered`);
    if (sim.dodges !== sim.correct) fail(`${bot.name}: ${sim.dodges} leaps for ${sim.correct} right answers`);
    if (sim.hits !== sim.answered - sim.correct) fail(`${bot.name}: ${sim.hits} hits for ${sim.answered - sim.correct} wrong answers`);
    console.log(
      `  ${bot.name.padEnd(14)} ${sim.phase.padEnd(9)} progress ${(sim.progress * 100).toFixed(0).padStart(3)}%  ` +
        `real ${realTime.toFixed(0).padStart(3)}s  right ${sim.correct}/${sim.answered}  leaps ${sim.dodges}  hits ${sim.hits}`,
    );
  }
}

if (failures) {
  console.error(`\n${failures} rule check(s) failed`);
  process.exit(1);
}
console.log('\nAll rule checks passed.');
