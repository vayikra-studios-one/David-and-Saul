/**
 * Vayikra content schema.
 *
 * One shared knowledge graph feeds every section of the app.
 * People, places and events are the three core entity types. Events are the
 * joins: an event links the people involved to the places where it happened,
 * and games reference events and places rather than duplicating them.
 *
 * Rule of thumb: store each fact once. Anything that can be derived
 * (children, siblings, distance from Jerusalem, backlinks) is computed in
 * `repository.ts`, never typed by hand.
 */

export type Id = string;

/** A scripture reference, kept as a structured string for now ("1 Samuel 24:4"). */
export interface VerseRef {
  ref: string;
  /** Short context note in our own words (no translation text stored yet). */
  note?: string;
}

// ─────────────────────────────────────────────────────────────── People

export type PersonCategory = 'apostle' | 'judge' | 'king' | 'priest' | 'prophet' | 'other';
export type Gender = 'm' | 'f';

/** Where a record comes from. Research records are imported from the chart and list PDFs. */
export type RecordSource = 'curated' | 'research' | 'both';

/** One column of a register list row ("Reign (approx.)": "c. 1010–970"). */
export interface RegisterFact {
  label: string;
  value: string;
  register: PersonCategory;
}

export interface Person {
  id: Id;
  name: string;
  /** Primary category: the first register the person belongs to. */
  category: PersonCategory;
  /** Other registers the person also belongs to (Samuel: prophet and judge). */
  roles?: PersonCategory[];
  /** Every register list the person appears in. */
  registers?: PersonCategory[];
  /** Position in each register's source list (biblical order). */
  listOrder?: Partial<Record<PersonCategory, number>>;
  /** False for people who appear only on family trees (unnamed wives, clan groups). */
  listed?: boolean;
  altNames?: string[];
  /** One-line identifier shown under the name ("son of Jesse"). */
  epithet?: string;
  gender?: Gender;
  /** "Wife", "Manoah's wife", "Thirty sons": kept on trees, never in lists. */
  unnamed?: boolean;
  group?: boolean;

  /** Canonical family edges. Children and siblings are derived from these. */
  parents: Id[];
  spouses: Id[];
  /** A union drawn without marriage (Judah and Tamar). */
  partners?: Id[];
  /** Joined on a chart by a side line captioned as a brother, cousin, uncle or relative. */
  kin?: Id[];
  /** Descent with generations not named in the Bible (dashed lines on the charts). */
  ancestors?: Id[];
  /** Only for sibling links that can't be derived from shared parents. */
  extraSiblings?: Id[];

  /** Editorial overview. Empty for research records that have none yet. */
  overview: string;
  /** The chart's subtitle ("Second King of Israel, of the tribe of Judah"). */
  subtitle?: string;
  /** Register list columns. */
  facts?: RegisterFact[];
  /** Numbered notes from the person's research chart, verbatim. */
  sourceNotes?: string[];
  /** Family charts the person appears on; their own chart first. */
  chartIds?: Id[];
  /** A parent named only by an alternative line in a second chart. */
  altParents?: Id[];
  /** Captions from the chart boxes ("Wife, 1 Sam 25:43"). */
  captions?: string[];
  /** Event ids, in narrative order. */
  significantEvents: Id[];
  verses: VerseRef[];

  /** Set for minimal entries that exist mainly to complete a family tree. */
  stub?: boolean;
  source?: RecordSource;
}

/**
 * A family chart exactly as drawn in the research PDF: box positions, text
 * and connecting lines in the PDF's own units (points). The app redraws it;
 * nothing is laid out again or added.
 */
export interface ChartText {
  t: string;
  /** Baseline offset from the box top. */
  y: number;
  /** Horizontal centre offset from the box left. */
  cx: number;
  /** Font size. */
  s: number;
  b: boolean;
}

export interface ChartBox {
  /** Person id, or null for "Generations not named" placeholders. */
  id: Id | null;
  x: number;
  y: number;
  w: number;
  h: number;
  g: Gender | null;
  /** The chart's subject (heavy outline in the PDF). */
  subject: boolean;
  ph: boolean;
  dash: boolean;
  text: ChartText[];
}

export interface FamilyChart {
  id: Id;
  register: PersonCategory;
  folder: string;
  /** 1 for the PDF's main chart; 2 for a second chart in the same PDF (an alternative line). */
  part: number;
  title: string;
  subtitle: string;
  subject: Id | null;
  w: number;
  h: number;
  /** [x1, y1, x2, y2, dashed] */
  lines: [number, number, number, number, number][];
  boxes: ChartBox[];
}

// ─────────────────────────────────────────────────────────────── Places

export type PlaceType =
  | 'City'
  | 'Town'
  | 'Settlement'
  | 'Region'
  | 'Territory'
  | 'Kingdom'
  | 'Province'
  | 'Wilderness'
  | 'River'
  | 'Spring'
  | 'Pool'
  | 'Sea'
  | 'Lake'
  | 'Island'
  | 'Mountain'
  | 'Valley'
  | 'Forest'
  | 'Garden'
  | 'Cave'
  | 'Oasis'
  | 'Fortress'
  | 'Encampment'
  | 'Site';

export type Confidence = 'secure' | 'probable' | 'debated' | 'unknown';

/**
 * How the map point was obtained.
 * - site: a located site or its most commonly proposed identification
 * - area: a representative point inside a region, territory or sea
 * - disputed: the location itself is unknown or contested; the point is a placeholder
 * - estimated: no identification; placed from the table's distance and direction from Jerusalem
 */
export type PositionKind = 'site' | 'area' | 'disputed' | 'estimated';

export interface Place {
  id: Id;
  name: string;
  altNames?: string[];
  type: PlaceType;
  latitude: number;
  longitude: number;
  /** How confident scholarship is in the modern identification. */
  identification: Confidence;
  position: PositionKind;
  representativeReference: VerseRef;
  biblicalReferences: VerseRef[];
  /** The name exactly as the place table lists it ("Elah, Valley of"). */
  tableName?: string;
  /** The place table's own "Type / Identification" text, verbatim. */
  summary?: string;
  /** The place table's own distance text ("~9 km S"), verbatim. */
  listedDistance?: string;
  testament?: 'Old' | 'New';
  /** Other table rows that name the same spot ("Jebus (Jerusalem)"). */
  sameAs?: Id[];
  modernLocation?: string;
  description?: string;
  /** Map label priority: 1 always labelled, 2 labelled when zoomed or selected. */
  tier: 1 | 2;
  source?: RecordSource;
}

// ─────────────────────────────────────────────────────────────── Tribal territories

export type LonLat = [number, number];

/** A tribe's territory, or a neighbouring kingdom drawn as an area. */
export interface TerritoryInfo {
  id: Id;
  name: string;
  kind: 'tribe' | 'nation';
  /** Territories that are one tribe (the two halves of Manasseh). */
  group?: string;
  /** The passage that describes the territory. */
  allotment: string;
  /** Where the name sits on the map. */
  label: LonLat;
  /**
   * The territory this one was carved out of (Simeon from Judah, Joshua 19:1, 9).
   * Until it is allotted, its land is drawn as part of that territory.
   */
  within?: Id;
}

/** A traced outline: polygons, each an outer ring followed by any holes. */
export interface TerritoryShape {
  id: Id;
  polygons: LonLat[][][];
}

/** One point on the Maps time slider. Every step must cite its verses. */
export interface TimelineStep {
  id: Id;
  /** Approximate date, as shown. */
  date: string;
  title: string;
  summary: string;
  refs: string[];
  /** Territory ids that have been allotted by this step. */
  allotted: Id[];
  /** Territories whose people have been carried into exile. */
  exiled?: Id[];
  kingdoms?: { name: string; tribes: Id[]; at: LonLat }[];
  /** A town the step is about, shown as a marker. */
  marker?: { name: string; at: LonLat; /** Place labels the marker stands in for (hidden while it shows). */ replaces?: Id[] };
}

// ─────────────────────────────────────────────────────────────── Events

export interface HistoricalEvent {
  id: Id;
  title: string;
  summary: string;
  refs: VerseRef[];
  people: Id[];
  places: Id[];
}

// ─────────────────────────────────────────────────────────────── Games

export type GameStatus = 'playable' | 'prototype' | 'in-development' | 'planned';

export interface GameDefinition {
  id: Id;
  title: string;
  kicker: string;
  summary: string;
  status: GameStatus;
  /** Entities featured in the game — used for cross-links from Genealogy and Maps. */
  people: Id[];
  places: Id[];
  /** A game made in its own repository (Vayikra Studios on GitHub), played from this address. */
  url?: string;
  /** Its cover picture (Admin → Content). */
  cover?: string;
}

// ─────────────────────────────────────────────── Questions (shared by all games)

export type QuestionDifficulty = 'easy' | 'normal' | 'hard';
export type QuestionType = 'mcq' | 'true-false' | 'fill-blank';

/** A question from a supplied question bank (see content/questions). */
export interface QuizQuestion {
  id: Id;
  difficulty: QuestionDifficulty;
  type: QuestionType;
  /** Fill-in-the-blank questions mark the blank with "------". */
  question: string;
  options: string[];
  /** Index into `options`; -1 if the bank's answer matches no option (the validator fails the build). */
  answer: number;
}

// ─────────────────────────────────────────────── David and Saul levels

export type LevelMechanic = 'chase' | 'decision' | 'stealth';

/** Gameplay tuning. Units are world units; the world is 180 units tall. */
export interface ChaseTuning {
  /** Track length from start to finish. */
  length: number;
  /** Running speed, units per second. David and Saul run at the same pace. */
  baseSpeed: number;
  /** Saul's distance behind David at the start. */
  startLead: number;
  /** Wrong answers that bring Saul all the way to David. */
  strikes: number;
  /** Visual theme key for the renderer. */
  theme: string;
  /** Deterministic seed for scenery. */
  seed: number;
  /** Who gives chase (default Saul). */
  pursuer?: 'saul' | 'soldier' | 'doeg' | 'scouts' | 'none';
  /** Extra pursuers running behind the first, for show. */
  escort?: number;
}

export interface EscapeLevel {
  id: Id;
  number: number;
  title: string;
  /** Ordered route through the map. */
  route: Id[];
  /** Where each route place falls along the track (0–1). Defaults to evenly spaced. */
  routeProgress?: number[];
  events: Id[];
  refs: VerseRef[];
  /** 1–7. */
  difficulty: number;
  /** Gameplay description (not a historical claim). */
  setting: string;
  mechanic: LevelMechanic;
  mechanicSummary: string;
  /** Where the game departs from or compresses the text. */
  gameplayNote?: string;
  /** How many questions (spear throws) a run of the level has, drawn from the chosen difficulty. */
  questionCount: number;
  /** True once the level can be played. */
  playable: boolean;
  tuning: ChaseTuning;
}

export const CATEGORY_LABELS: Record<PersonCategory, string> = {
  apostle: 'Apostles',
  judge: 'Judges',
  king: 'Kings',
  priest: 'Priests',
  prophet: 'Prophets',
  other: 'Other Characters',
};

/** Register order in the Genealogy section. */
export const CATEGORY_ORDER: PersonCategory[] = ['king', 'prophet', 'priest', 'judge', 'apostle', 'other'];
