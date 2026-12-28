/**
 * The David and Saul level tunes (src/features/games/david-vs-saul/play/music.ts):
 *   npm run test:music
 */
import { AFTER_ITS_KIND, LATE_TUNES, midiOf, notesOf, sceneTune, TUNES } from '../src/features/games/david-vs-saul/play/music';

let passed = 0;
let failed = 0;
function ok(name: string, cond: unknown, detail?: unknown) {
  if (cond) {
    passed++;
    console.log(`PASS  ${name}`);
  } else {
    failed++;
    console.log(`FAIL  ${name}${detail === undefined ? '' : `  ${JSON.stringify(detail)}`}`);
  }
}

ok('a tune for each of the seven levels, each with its own name', [1, 2, 3, 4, 5, 6, 7].every((n) => TUNES[n]) && new Set(Object.values(TUNES).map((t) => t.name)).size === 7);
ok('no two levels share a melody', new Set(Object.values(TUNES).map((t) => t.melody.join('|'))).size === 7);
const ALL: [string, (typeof TUNES)[number]][] = [...Object.entries(TUNES), ['7 (after the middle scene)', LATE_TUNES[7]], ['After Its Kind', AFTER_ITS_KIND]];
for (const [n, t] of ALL) {
  const bars = t.melody.map((b) => b.trim().split(/\s+/));
  ok(`level ${n} (${t.name}): eight eighths in every bar, a chord for every bar`, bars.every((b) => b.length === 8) && t.chords.length === t.melody.length, bars.map((b) => b.length));
  ok(`level ${n}: only notes, holds and rests`, bars.flat().every((tok) => tok === '-' || tok === '.' || /^-?\d+$/.test(tok)));
  ok(`level ${n}: drums in eighths, jingles in sixteenths`, (t.drums ?? []).every((d) => d.trim().split(/\s+/).length === 8) && (!t.jingles || t.jingles.length === 16));
  const notes = notesOf(t.melody).map((x) => midiOf(t, x.degree) + 12);
  ok(`level ${n}: the melody sits where a flute sings (MIDI 55–90)`, Math.min(...notes) >= 55 && Math.max(...notes) <= 90, [Math.min(...notes), Math.max(...notes)]);
}
ok('a held note lasts until the next note or rest', JSON.stringify(notesOf(['0 - - 2 . 4 - .'])) === JSON.stringify([{ at: 0, degree: 0, len: 3 }, { at: 3, degree: 2, len: 1 }, { at: 5, degree: 4, len: 2 }]));
ok('degrees: the octave above, and below', midiOf({ root: 60, scale: [0, 2, 4, 5, 7, 9, 11] }, 7) === 72 && midiOf({ root: 60, scale: [0, 2, 4, 5, 7, 9, 11] }, -1) === 59);
ok('level 7 changes after its middle scene: a different, faster, drummed tune', !!LATE_TUNES[7] && LATE_TUNES[7].name !== TUNES[7].name && LATE_TUNES[7].bpm > TUNES[7].bpm && (LATE_TUNES[7].drums ?? []).some((d) => d.includes('B')));
ok('levels 1, 4 and 7: the flute keeps the melody, over warm strings', [TUNES[1], TUNES[4], TUNES[7], LATE_TUNES[7]].every((t) => t.lead === 'flute' && t.tone === 'warm' && t.alternate === false && !!t.pad));
ok('level 4 stays upbeat: drums and timbrels, quicker than the hushed levels', !!TUNES[4].drums && !!TUNES[4].jingles && TUNES[4].bpm >= TUNES[5].bpm);
ok('After Its Kind: calm (slow, no drums)', AFTER_ITS_KIND.bpm <= 72 && !AFTER_ITS_KIND.drums && !AFTER_ITS_KIND.jingles);
const sc = sceneTune(TUNES[4]);
ok('the scene tune: slower, no drums, on the flute', sc.bpm < TUNES[4].bpm && !sc.drums && !sc.jingles && sc.lead === 'flute' && sc.melody === TUNES[4].melody);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
