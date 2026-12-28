import voice from './davidVsSaulVoice.json';
import type { ChaseTuning, EscapeLevel } from '../schema';

/** Shown after every completed level. Echoes 1 Samuel 18:5, 14, 15, 30. */
export const LEVEL_COMPLETE_LINE = 'And David behaved wisely…';
export const LEVEL_COMPLETE_REF = '1 Samuel 18:14';
/** After every level from the second on. */
export const LEVEL_COMPLETE_AGAIN = 'And David behaved wisely again.';

export const OPENING_LINE = {
  text: ['Saul has slain his thousands,', 'and David his ten thousands.'],
  ref: '1 Samuel 18:7',
};

/** Shown with the opening cinematic. */
/** Required with NKJV quotations (Thomas Nelson's permission terms). */
export const SCRIPTURE_NOTICE =
  'Scripture taken from the New King James Version®. Copyright © 1982 by Thomas Nelson. Used by permission. All rights reserved.';

/** Credits for recorded sound effects (CC BY 4.0 asks for attribution). */
export const SOUND_CREDITS = '“Draw sword” by mokasza (freesound.org), CC BY 4.0';

/**
 * The end-of-level recap: in two short paragraphs, what Scripture tells, and how the game tells
 * it differently.
 */
export const LEVEL_RECAP: Record<number, { story: string; game: string }> = {
  1: {
    story: 'Saul threw his spear at David as he played the harp, and David fled by night. Michal let him down through a window, and he came to Samuel at Ramah; when Saul followed to Naioth, the Spirit of God came on him and he lay down before Samuel (1 Samuel 19:9–24).',
    game: 'The chase from Gibeah to Naioth and the spears thrown along the road are the game’s; Scripture tells of the spear in the house and Saul’s messengers sent after David.',
  },
  2: {
    story: 'Jonathan’s arrows told David he must go. At Nob, Ahimelech the priest gave him the holy bread and the sword of Goliath; at Gath, afraid of Achish, David pretended to be mad. Doeg told Saul, and Saul had the priests of Nob killed (1 Samuel 20–22).',
    game: 'The soldiers from Gibeah, Doeg’s pursuit and the sentries are the game’s, and the bread depends on your answers. The killing at Nob came after Gath; the game tells it as “Meanwhile”.',
  },
  3: {
    story: 'David escaped to the cave of Adullam, where his family and about four hundred men in distress, in debt or discontented gathered to him. He took his father and mother to the king of Moab at Mizpah to keep them safe (1 Samuel 22:1–4).',
    game: 'Saul’s scouts, the fire arrows and the crossing at the Lisan are the game’s; the Bible does not say which way David went to Moab.',
  },
  4: {
    story: 'At the word of the prophet Gad, David went into Judah. He saved Keilah from the Philistines; Abiathar came with the ephod, and by it David learned that Saul would come and the men of Keilah would hand him over, so he and about six hundred men left. Told he had escaped, Saul halted (1 Samuel 22:5–23:13).',
    game: 'The raids on single threshing floors, the scouts who chase the band and the ruses are the game’s ways of telling it.',
  },
  5: {
    story: 'Saul sought David every day in the wilderness of Ziph; Jonathan came to him at Horesh and strengthened his hand in God. The Ziphites betrayed him, and at Maon Saul’s men were closing round the mountain when word came that the Philistines had invaded, and Saul turned back: the Rock of Escape (1 Samuel 23:14–28).',
    game: 'The search parties on the road and the spears are the game’s; Scripture gives the hunt and the narrow escape at the mountain.',
  },
  6: {
    story: 'At En-gedi, Saul went alone into the cave where David and his men were hiding. David cut off a corner of his robe but would not harm the LORD’s anointed. Outside he called to Saul, who wept and said, “You are more righteous than I” (1 Samuel 24).',
    game: 'The chase across the cliffs, the questions in the cave and the choice to strike are the game’s; in Scripture David refused to harm Saul.',
  },
  7: {
    story: 'In the wilderness of Ziph again, David and Abishai went into Saul’s camp by night and took his spear and jug while all slept. From a hill afar off David called to Abner and to Saul, who blessed him. Then David went over to Achish at Gath, Saul sought him no more, and Achish gave him Ziklag (1 Samuel 26:1–27:7).',
    game: 'The chase in Ziph and the border posts on the road to Gath are the game’s; Scripture tells of the night in the camp and the words across the valley.',
  },
};

export const OPENING_NOTE =
  'The song, Saul’s anger and the spear are from 1 Samuel 18–19. The chase itself is dramatised for the game.';

const tuning = (t: Partial<ChaseTuning> & Pick<ChaseTuning, 'theme' | 'seed'>): ChaseTuning => ({
  length: 4200,
  baseSpeed: 150,
  startLead: 150,
  strikes: 3,
  ...t,
});

export const davidVsSaulLevels: EscapeLevel[] = [
  {
    id: 'dvs-1',
    number: 1,
    title: 'Gibeah to Naioth',
    route: ['gibeah', 'ramah', 'naioth'],
    routeProgress: [0, 0.8, 1],
    events: ['ev-saul-javelin', 'ev-michal-window', 'ev-naioth'],
    refs: [{ ref: '1 Samuel 19:9–24' }],
    difficulty: 1,
    setting: 'Night over Gibeah, then the ridge road north to Ramah.',
    mechanic: 'chase',
    mechanicSummary: 'Saul throws his spear at every question. Answer right and David leaps clear; answer wrong and Saul closes in.',
    gameplayNote:
      'In the text Saul first sends messengers to Naioth and then goes himself (1 Samuel 19:19–23). The game compresses this into one pursuit. Spoken lines are the Bible’s words, two taken from other moments: David’s question to Jonathan after Naioth (20:1) and Samuel’s words to Israel (12:22).',
    questionCount: 10,
    playable: true,
    tuning: tuning({ theme: 'gibeah-night', seed: 1901, length: 7200 }),
  },
  {
    id: 'dvs-2',
    number: 2,
    title: 'Nob to Gath',
    route: ['gibeah', 'nob', 'gath'],
    routeProgress: [0, 0.5, 1],
    events: ['ev-jonathan-arrows', 'ev-nob-bread', 'ev-gath-madness'],
    refs: [{ ref: '1 Samuel 20:1–21:15' }, { ref: '1 Samuel 22:9–19' }],
    difficulty: 2,
    setting: 'The new moon feast at Gibeah and Jonathan’s arrows at dawn, the priests’ town of Nob, then down through the lowlands into Philistine Gath.',
    mechanic: 'chase',
    mechanicSummary:
      'Two chases with Nob between them. At Nob, Ahimelech gives David the sword of Goliath, which strikes the Philistine sentries aside; answer at least three of the five questions on the road there right, and he gives him the showbread too (a life back, or an extra one).',
    gameplayNote:
      'Scripture does not say that soldiers chased David from Gibeah or that Doeg pursued him toward Gath; those chases, the sentries and the lives are game devices. Doeg’s report and the killing of the priests (1 Samuel 22:9–19) happened after David had left Gath; the game tells it as “Meanwhile”, out of order.',
    questionCount: 10,
    playable: true,
    tuning: tuning({ theme: 'nob-morning', seed: 2101, pursuer: 'soldier' }),
  },
  {
    id: 'dvs-3',
    number: 3,
    title: 'Adullam to Moab',
    route: ['adullam', 'en-gedi', 'moab'],
    routeProgress: [0, 0.5, 1],
    events: ['ev-cave-adullam', 'ev-parents-moab'],
    refs: [{ ref: '1 Samuel 22:1–4' }],
    difficulty: 3,
    setting: 'The cave of Adullam, down through the wilderness of Judah to the Dead Sea, across the Lisan ford, and up into Moab.',
    mechanic: 'chase',
    mechanicSummary:
      'David leads his father and mother on donkeys and guards them with his bow. Each right answer brings one of his men back to the road; each man takes a spear meant for David.',
    gameplayNote:
      'Scripture says only that David went from Adullam to Mizpah of Moab (1 Samuel 22:3). The pursuit by Saul’s scouts, the men rejoining on the road, the donkeys and the crossing of the Dead Sea by the Lisan ford (a shallow strait passable at low water in some periods) are the game’s telling of one possible route.',
    questionCount: 10,
    playable: true,
    tuning: tuning({ theme: 'judah-day', seed: 2201, pursuer: 'scouts' }),
  },
  {
    id: 'dvs-4',
    number: 4,
    title: 'Hereth to Keilah',
    route: ['hereth', 'keilah', 'ziph'],
    routeProgress: [0, 0.5, 1],
    events: ['ev-gad-hereth', 'ev-keilah-rescue'],
    refs: [{ ref: '1 Samuel 22:5–23:13' }],
    difficulty: 4,
    setting: 'The stronghold in Moab, the forest of Hereth, the threshing floors of Keilah under raid, then a run from the walled town into the hills.',
    mechanic: 'chase',
    mechanicSummary:
      'Defend Keilah: each right answer and David’s men shoot down a raiding party, and more men rally to David. In Keilah, two questions at the ephod: answer them well, and it will help on the road out.',
    gameplayNote:
      'The battle is told as raids on single threshing floors. Saul set out to besiege Keilah (1 Samuel 23:8) and halted when he was told David had escaped (23:13); the scouts who chase the band from the town are dramatised. The band growing toward six hundred and the ruses that draw the pursuit off are game devices built on “about six hundred” and “went wherever they could go”.',
    questionCount: 10,
    playable: true,
    tuning: tuning({ theme: 'keilah-harvest', seed: 2401, pursuer: 'none' }),
  },
  {
    id: 'dvs-5',
    number: 5,
    title: 'Wilderness of Ziph to Maon',
    route: ['ziph', 'maon'],
    routeProgress: [0, 0.55],
    events: ['ev-ziph-jonathan', 'ev-maon-escape'],
    refs: [{ ref: '1 Samuel 23:14–28' }],
    difficulty: 5,
    setting: 'The bare ridges and wadis of the wilderness of Ziph, the woods of Horesh, then the plain of Maon below Jeshimon and the mountain where Saul closes in.',
    mechanic: 'chase',
    mechanicSummary:
      'Saul searches the wilderness of Ziph: his search parties, with Ziphite guides, come up the road while he throws from behind. A right answer and David’s band hides in a stronghold as they pass. Then hold out round the mountain of Maon, Saul throwing from behind and his men coming round ahead, until word comes. Jonathan’s visit gives David courage: one life more.',
    gameplayNote:
      'Scripture tells of Jonathan’s visit, the Ziphites’ betrayal, and Saul and David on either side of the mountain until a messenger called Saul away (1 Samuel 23:14–28). The search parties on the road, the troops coming round the mountain and the life that Jonathan’s courage gives are game devices.',
    questionCount: 10,
    playable: true,
    tuning: tuning({ theme: 'ziph-ridges', seed: 2501, pursuer: 'saul' }),
  },
  {
    id: 'dvs-6',
    number: 6,
    title: 'En-gedi',
    route: ['maon', 'en-gedi'],
    routeProgress: [0, 1],
    events: ['ev-engedi-robe'],
    refs: [{ ref: '1 Samuel 24:1–22' }],
    difficulty: 6,
    setting: 'The pale cliffs of the Rocks of the Wild Goats above the Dead Sea, the sheepfolds by the road, and the dark recesses of a cave.',
    mechanic: 'decision',
    mechanicSummary:
      'Saul hunts David across the cliffs with three thousand chosen men: he throws from behind while his search parties come up the road, and a right answer hides the band in a stronghold. Then the cave: Saul walks in alone, and each right answer keeps David’s men silent in the dark. Then the choice: strike Saul, or cut off the corner of his robe. Mercy gives one life more for the next level.',
    gameplayNote:
      'Scripture tells of the three thousand men, the cave where Saul went in, the corner of the robe, David’s words and Saul’s weeping (1 Samuel 24). The chase, the questions in the cave, the choice to strike (David stops himself with his own words from 24:6) and the life that mercy gives are game devices.',
    questionCount: 10,
    playable: true,
    tuning: tuning({ theme: 'engedi-cliffs', seed: 2601, pursuer: 'saul' }),
  },
  {
    id: 'dvs-7',
    number: 7,
    title: 'Wilderness of Ziph to Gath',
    route: ['ziph', 'gath', 'ziklag'],
    routeProgress: [0, 0.92, 1],
    events: ['ev-spear-jug', 'ev-ziklag'],
    refs: [{ ref: '1 Samuel 26:1–27:7' }],
    difficulty: 7,
    setting: 'The wilderness of Ziph at dusk, Saul’s sleeping camp on the hill of Hachilah by night, then the long last run west at dawn to Gath and Ziklag.',
    mechanic: 'stealth',
    mechanicSummary:
      'Saul hunts David through the wilderness of Ziph again: right answers take the band up into the rocks as the searchers pass below. By night David and Abishai go down into the sleeping camp: each right answer keeps the sleepers asleep. Then the choice: let Abishai strike, or take the spear and the jug. Taking them, the jug of water gives every life back. Then the road west into Philistine land, where Achish’s border posts let the band through on a right answer.',
    gameplayNote:
      'Scripture tells of the Ziphites, the camp on the hill of Hachilah, the spear and the jug of water, David’s words to Abner and to Saul, and his going to Achish and to Ziklag (1 Samuel 26:1–27:7). The chases, the questions in the camp, the choice to let Abishai strike (David stops him with his own words from 26:9–11), the water that restores lives and the border posts on the road to Gath are game devices.',
    questionCount: 10,
    playable: true,
    tuning: tuning({ theme: 'ziph-dusk', seed: 2701, pursuer: 'saul' }),
  },
];

/**
 * Spoken lines, kept in davidVsSaulVoice.json so the voice generator can read
 * them. Lines with a `ref` are the Bible's words (NKJV, sometimes shortened;
 * the song matches the opening subtitle). Lines without one are dramatised
 * and are captioned "Dramatised".
 */
export type VoiceLineKey = keyof typeof voice.lines;
export interface VoiceLine {
  key: VoiceLineKey;
  who: 'narrator' | 'women' | 'saul' | 'david' | 'samuel' | 'jonathan' | 'priest' | 'doeg' | 'achish' | 'servant' | 'gad' | 'man' | 'ziphite' | 'messenger' | 'abishai' | 'abner';
  text: string;
  ref?: string;
}
const line = (key: VoiceLineKey): VoiceLine => ({ key, ...(voice.lines[key] as Omit<VoiceLine, 'key'>) });

export const VOICE_LINES = {
  song: line('song'),
  /** The narrator, as Saul's anger rises. */
  narratorAngry: line('narratorAngry'),
  /** Saul, as he draws back the spear in the opening. */
  saulThrow: line('saulThrow'),
  davidCaught: line('davidCaught'),
  samuel: line('samuel'),
  /** The narrator reads the closing captions at Naioth. */
  narratorNaioth: line('narratorNaioth'),
  narratorWisely: line('narratorWisely'),
  narratorWiselyAgain: line('narratorWiselyAgain'),
  /** The narrator names a place on the route as David nears it (by place id). */
  approach: { ramah: line('approach_ramah'), nob: line('approach_nob'), gath: line('approach_gath'), 'en-gedi': line('approach_engedi'), moab: line('approach_moab'), keilah: line('approach_keilah'), ziph: line('approach_ziph'), maon: line('approach_maon') } as Record<
    string,
    VoiceLine | undefined
  >,
};

/** Any spoken line by its key (the level 2 scenes name their lines directly). */
export const voiceLine = (key: string): VoiceLine | undefined =>
  key in voice.lines ? line(key as VoiceLineKey) : undefined;
