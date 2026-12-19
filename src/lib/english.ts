/**
 * O/L English Language: the content shapes and the answer checking shared by the browser (instant feedback in the
 * notes, quiz and past papers) and the server (scoring a quiz or past-paper set in awardActivity).
 *
 * The content is JSON in content/english-ol (units/, writing/, papers/), turned into chapter payloads by
 * scripts/build-content.mjs. New units, activities and papers are added there; the components draw any of them.
 */

export const ENGLISH_SUBJECT = "english-ol";
/** The Writing Skills section: covers Grade 10 and 11, listed like a grade (see catalog SECTION_GRADE_MIN). */
export const ENGLISH_WRITING = 21;

export type EnImage = { src: string; alt: string; w: number; h: number; caption?: string };

/** A chart or table for a writing task. Pie: one series. Bar: one or more series. Line: series over the categories. */
export type EnChart = {
  kind: "bar" | "pie" | "line" | "table";
  title: string;
  /** What it shows, as words that follow "The chart shows ..." (the builder's first sentence). */
  about?: string;
  /** The labels as they read inside a sentence, e.g. "the school bus" for "School bus". */
  labels?: string[];
  /** "%", "students", "Rs." … shown after the values. */
  unit?: string;
  categories: string[];
  series: { name: string; values: number[] }[];
  xLabel?: string;
  yLabel?: string;
};

// ── Interactive activities (Notes and Writing Skills) ──

type EnActivityBase = {
  id: string;
  title?: string;
  instructions: string;
  image?: EnImage;
  /** A passage or text the activity is about, shown above the items. */
  passage?: string;
};
/** Choose the answer. `why` gives the reason each option is wrong (null for the right one). */
export type EnChooseItem = { q: string; image?: EnImage; options: string[]; answer: number; why?: (string | null)[]; hint?: string; explain?: string };
/** Type or pick a word for the blank (___). `wrong` explains common wrong answers. */
export type EnFillItem = { text: string; answers: string[]; wrong?: Record<string, string>; hint?: string; explain?: string; options?: string[] };
export type EnRewriteItem = { prompt: string; cue?: string; answers: string[]; wrong?: Record<string, string>; hint?: string; explain?: string };
export type EnReadingQ =
  | { kind: "choose"; q: string; options: string[]; answer: number; why?: (string | null)[]; explain?: string; evidence?: string }
  | { kind: "tf"; q: string; answer: boolean; explain?: string; evidence?: string }
  /** A written answer: right when it has one word of every group in `keywords`; otherwise the student compares with the model. */
  | { kind: "short"; q: string; model: string; keywords?: string[][]; explain?: string; evidence?: string };

export type EnActivity =
  | (EnActivityBase & { type: "choose"; items: EnChooseItem[] })
  /** Fill in the blanks. With `bank`, the words are shown in a box and picked; otherwise they are typed. */
  | (EnActivityBase & { type: "fill"; bank?: string[]; items: EnFillItem[] })
  /** Sentence correction, transformation (active/passive, reported speech), word formation with a cue. */
  | (EnActivityBase & { type: "rewrite"; items: EnRewriteItem[] })
  | (EnActivityBase & { type: "match"; pairs: { left: string; right: string }[]; explain?: string; leftLabel?: string; rightLabel?: string })
  /** Put words (a sentence) or sentences (a paragraph) in order. `parts` are listed in the right order. */
  | (EnActivityBase & { type: "order"; mode: "words" | "sentences"; items: { parts: string[]; alt?: string[][]; hint?: string; explain?: string }[] })
  /** Tap the wrong word, then see the correction. */
  | (EnActivityBase & { type: "error"; items: { words: string[]; wrong: number; fix: string; explain: string }[] })
  | (EnActivityBase & { type: "truefalse"; items: { statement: string; answer: boolean; explain?: string; evidence?: string }[] })
  /** Sort words into groups (positive / negative qualities). */
  | (EnActivityBase & { type: "sort"; bins: string[]; items: { text: string; bin: number; explain?: string }[] })
  | (EnActivityBase & { type: "dialogue"; bank?: string[]; lines: { who: string; text: string; answers?: string[]; hint?: string }[]; explain?: string })
  | (EnActivityBase & { type: "reading"; title: string; text: string[]; source?: string; questions: EnReadingQ[] })
  /** Guided paragraph: complete each starter, see the sentences become a paragraph, then edit it. */
  | (EnActivityBase & { type: "build"; steps: { ask: string; starter: string; hint?: string; example?: string }[]; model?: string })
  /** Open writing: no exact answer; a model and a self-check list. */
  | (EnActivityBase & { type: "write"; prompt: string; words?: [number, number]; model?: string; checklist?: string[] });

// ── Lesson (Notes) ──

export type EnWord = { word: string; pos?: string; meaning: string; example: string; synonyms?: string[]; antonyms?: string[]; usage?: string };
export type EnBlock =
  | { type: "text"; text: string }
  /** A highlighted grammar rule. */
  | { type: "rule"; title?: string; text: string }
  /** A sentence shown as its parts: Subject + Verb + Object. */
  | { type: "structure"; caption?: string; rows: { label: string; text: string }[][] }
  /** Example cards; ok: false shows it as a wrong sentence. */
  | { type: "examples"; items: { text: string; ok?: boolean; note?: string }[] }
  | { type: "table"; caption?: string; head: string[]; rows: string[][] }
  | { type: "mistakes"; items: { wrong: string; right: string; why: string }[] }
  | { type: "remember"; items: string[] }
  | { type: "tip"; text: string }
  | { type: "dialogue"; title?: string; lines: { who: string; text: string }[]; note?: string }
  | { type: "passage"; title?: string; text: string; source?: string }
  | { type: "vocab"; words: EnWord[] }
  | { type: "expressions"; items: { phrase: string; use: string; example?: string }[] }
  | { type: "image"; image: EnImage }
  | { type: "chart"; chart: EnChart }
  | { type: "activity"; activity: EnActivity };

export type EnSectionKind =
  | "intro"
  | "vocabulary"
  | "grammar"
  | "sentences"
  | "reading"
  | "expressions"
  | "writing"
  | "workbook"
  | "mistakes"
  | "takeaways"
  | "exam";

/**
 * A section of the lesson. A concept section teaches in steps: learn, see examples, try it yourself (with feedback)
 * and remember. Other sections are a list of blocks.
 */
export type EnSection = {
  id: string;
  kind: EnSectionKind;
  title: string;
  summary?: string;
  blocks?: EnBlock[];
  learn?: EnBlock[];
  examples?: EnBlock[];
  practice?: EnActivity[];
  remember?: string[];
};

export type EnLesson = {
  grade: number;
  unit: number;
  title: string;
  /** Where it is in the official books. */
  book: { pupil?: string; workbook?: string };
  intro: string;
  objectives: string[];
  sections: EnSection[];
};

// ── Quiz ──

export type EnLevel = "easy" | "intermediate" | "advanced";
export type EnQuizQ = {
  level: EnLevel;
  /** mcq, tf, fill, wordform, rewrite, order, match, error, reading, dialogue, picture */
  type: string;
  q: string;
  passage?: string;
  image?: EnImage;
  options?: string[];
  /** The right option (mcq, tf, reading, picture) or, for error, the place of the wrong word. */
  answer?: number;
  /** Error: the words of the sentence. Order: the parts in the right order. */
  words?: string[];
  /** Typed answers that count as right (fill, wordform, rewrite, dialogue, error correction). */
  answers?: string[];
  pairs?: { left: string; right: string }[];
  why?: (string | null)[];
  explain: string;
};

// ── Past papers ──

export type EnPaperItem = {
  n: string;
  /** Its place in the chapter's scored list (EnglishContent.paperItems); short answers have none. */
  idx?: number;
  text?: string;
  options?: string[];
  /** The marking scheme's answer: an option letter, a word or a short answer. */
  answer: string;
  /** Other answers the scheme accepts. */
  accepted?: string[];
  /** short: a written answer the student compares with the scheme (not marked automatically). */
  kind?: "letter" | "word" | "choose" | "tf" | "short";
  explain?: string;
};
export type EnCriterion = { name: string; marks: number; levels: [string, string][] };
export type EnWritingOption = {
  key: string;
  /** Writing Skills module id (formal-letter, pie-chart, …). */
  format: string;
  formatLabel: string;
  question: string;
  points?: string[];
  words: string;
  chart?: EnChart;
  opening?: string;
  model: string;
};
export type EnTest = {
  paper: "I" | "II";
  test: number;
  skill: string;
  task: string;
  marks: string;
  /** Skill tags that link the test to units and writing modules. */
  topics: string[];
  instructions: string;
  title?: string;
  passage?: string;
  box?: string[];
  image?: EnImage;
  table?: { head: string[]; rows: string[][] };
  example?: string;
  items?: EnPaperItem[];
  options?: EnWritingOption[];
  criteria?: EnCriterion[];
  /** StudyBuddy: how to answer this kind of test. */
  tip?: string;
  /** From the Department's evaluation report. */
  report?: string;
};
export type EnPaper = { year: number; label: string; source: string; scheme: string; tests: EnTest[] };

// ── Writing Skills ──

export type EnLayout = "formal-letter" | "informal-letter" | "email" | "notice" | "note" | "invitation" | "announcement" | "speech" | "dialogue" | "article";
export type EnBuilder =
  | {
      kind: "sentence";
      levels: { title: string; text: string; slots: { label: string; options: { text: string; n?: "s3" | "pl" }[]; free?: boolean }[] }[];
    }
  | { kind: "steps"; topic: string; paragraphs: { heading: string; steps: { ask: string; starter: string; hint?: string; example?: string }[] }[] }
  | { kind: "template"; layout: EnLayout; task: string; fields: { id: string; label: string; hint?: string; example: string; multiline?: boolean; starters?: string[] }[] }
  | {
      kind: "chart";
      chart: EnChart;
      steps: ("intro" | "highest" | "lowest" | "second" | "compare" | "same" | "trend" | "conclusion")[];
    };
export type EnPractice = { id: string; question: string; points?: string[]; words: number; marks?: number; chart?: EnChart; opening?: string; model?: string };
export type EnWritingModule = {
  number: number;
  id: string;
  title: string;
  where: string;
  /** Formats in the past-paper writing index that this module teaches. */
  formats: string[];
  intro: string;
  exam: { where: string; words: string; marks: string; pattern: string };
  structure: { part: string; what: string; example?: string }[];
  vocabulary: { word: string; meaning: string; example?: string }[];
  patterns: { pattern: string; use: string; example?: string }[];
  guided: EnActivity[];
  builder: EnBuilder;
  models: { title: string; question: string; answer: string; notes?: string[]; chart?: EnChart }[];
  practice: EnPractice[];
  marking: { name: string; marks: number; look: string }[];
  mistakes: { wrong: string; right: string; why: string }[];
  checklist: string[];
  /** Every time this format was set in 2016–2025 (from the pack's writing index; added by the build). */
  asked?: { year: number; paper: string; option: string; topic: string; words: string; marks: number; selection: string }[];
};

/** What the chapter payload carries for English (content.english). */
export type EnglishContent = {
  lesson?: EnLesson;
  writing?: EnWritingModule;
  quiz: EnQuizQ[];
  /** The past-paper tests for this chapter (objective tests for a unit, writing tasks for a writing module). */
  papers: { year: number; label: string; test: EnTest }[];
  /** Every objective past-paper item of the chapter, in order: scored when the student submits (awardActivity). */
  paperItems: { answer: string; accepted?: string[]; kind?: EnPaperItem["kind"] }[];
};

// ── Checking answers ──

const CONTRACTIONS: [RegExp, string][] = [
  [/\bwon't\b/g, "will not"],
  [/\bcan't\b/g, "cannot"],
  [/\bshan't\b/g, "shall not"],
  [/\b(\w+)n't\b/g, "$1 not"],
  [/\bi'm\b/g, "i am"],
  [/\b(\w+)'re\b/g, "$1 are"],
  [/\b(\w+)'ve\b/g, "$1 have"],
  [/\b(\w+)'ll\b/g, "$1 will"],
  [/\b(he|she|it|that|there|what|who)'s\b/g, "$1 is"],
  [/\b(i|you|he|she|we|they)'d\b/g, "$1 would"],
];

/**
 * An answer as it is compared: lower case, curly quotes and dashes made plain, spaces collapsed, the full stop at
 * the end and any surrounding quotes dropped, contractions written out (don't = do not), "cannot" = "can not".
 */
export function normalize(s: string, keepCase = false) {
  let t = String(s ?? "")
    .replace(/[‘’ʼ`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  if (!keepCase) t = t.toLowerCase();
  t = t.replace(/^["'(]+|["')]+$/g, "").replace(/\s*([.!?])+$/, "").replace(/\s+([,.;:!?])/g, "$1").trim();
  if (!keepCase) for (const [re, to] of CONTRACTIONS) t = t.replace(re, to);
  return t.replace(/\bcan not\b/g, "cannot");
}

/** Is a typed answer one of the accepted ones? */
export function isAccepted(answer: string | undefined, accepted: string[]) {
  if (answer == null || !answer.trim()) return false;
  const a = normalize(answer);
  return accepted.some((x) => normalize(x) === a);
}

/** The explanation for a known wrong answer, if the content has one. */
export function wrongReason(answer: string, wrong?: Record<string, string>) {
  if (!wrong) return null;
  const a = normalize(answer);
  const hit = Object.entries(wrong).find(([k]) => normalize(k) === a);
  return hit ? hit[1] : null;
}

/** A written answer that names one word of every keyword group. */
export function hasKeywords(answer: string, groups: string[][]) {
  const a = ` ${normalize(answer).replace(/[^a-z0-9' ]/g, " ")} `;
  return groups.every((g) => g.some((k) => a.includes(` ${normalize(k)} `) || a.includes(` ${normalize(k)}s `)));
}

/** Option letters "a", "(a)", "A" all mean the same. */
const letter = (s: string) => normalize(s).replace(/[()\s]/g, "");

/** Is this the right answer to a past-paper item? (Short written answers are not marked automatically.) */
export function checkPaperItem(item: { answer: string; accepted?: string[]; kind?: EnPaperItem["kind"] }, answer: string | undefined) {
  if (answer == null || !answer.trim()) return false;
  if (item.kind === "letter" || item.kind === "choose" || item.kind === "tf") {
    return [item.answer, ...(item.accepted ?? [])].some((x) => letter(x) === letter(answer));
  }
  return isAccepted(answer, [item.answer, ...(item.accepted ?? [])]);
}

/**
 * Is this the right answer to a quiz question? The answer is a string:
 *   mcq / tf / reading / picture / error: the option (or word) number;
 *   fill / wordform / rewrite / dialogue: the typed text;
 *   order: the parts in the student's order, joined with " | ";
 *   match: for each left item in order, the number of the right item it was matched with, joined with ",".
 */
export function checkQuiz(q: EnQuizQ, answer: string | undefined) {
  if (answer == null || answer === "") return false;
  if (q.type === "order") {
    const parts = answer.split(" | ").map((p) => normalize(p));
    const want = (q.words ?? []).map((p) => normalize(p));
    return parts.length === want.length && parts.every((p, i) => p === want[i]);
  }
  if (q.type === "match") {
    const picks = answer.split(",").map(Number);
    const pairs = q.pairs ?? [];
    // Pairs are listed matched (left i goes with right i); two right items with the same text are interchangeable.
    return picks.length === pairs.length && picks.every((r, i) => pairs[r] && normalize(pairs[r].right) === normalize(pairs[i].right));
  }
  if (q.answers?.length && q.answer == null) return isAccepted(answer, q.answers);
  return Number(answer) === q.answer;
}

/** Words in a piece of writing (for the word counter and the marking scheme's length rules). */
export function countWords(text: string) {
  return (text.match(/[A-Za-z0-9À-ɏ]+(?:['’-][A-Za-z0-9]+)*/g) ?? []).length;
}

/** A fixed shuffle (the same on the server and in the browser, so the page doesn't change after it loads). */
export function mixedOrder(n: number, seed: number) {
  const order = Array.from({ length: n }, (_, i) => i);
  let s = (seed * 9301 + 49297) % 233280 || 1;
  for (let i = n - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  // Never leave everything in the right place.
  if (n > 1 && order.every((v, i) => v === i)) order.push(order.shift()!);
  return order;
}

export const LEVEL_LABEL: Record<EnLevel, string> = { easy: "Easy", intermediate: "Intermediate", advanced: "Advanced" };
export const QUIZ_TYPE_LABEL: Record<string, string> = {
  mcq: "Choose the answer",
  tf: "True or false",
  fill: "Fill in the blank",
  wordform: "Word formation",
  rewrite: "Rewrite the sentence",
  order: "Put in order",
  match: "Match",
  error: "Find the mistake",
  reading: "Reading",
  dialogue: "Complete the dialogue",
  picture: "Picture question",
  vocab: "Vocabulary",
};
