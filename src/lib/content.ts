import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { chapterId } from "./catalog";

export type QuizOption = { key: string; text: string };
export type QuizQuestion = { prompt: string; options: QuizOption[]; answer: string; explanation: string; difficulty: string };
export type Flashcard = { front: string; back: string; image?: { src: string; alt: string; w: number; h: number } };
export type PastMcq = QuizQuestion & {
  year: number | null;
  yearLabel: string;
  reference: string;
  answerText: string;
  status: string;
  alsoRelevant: string;
  verification: string;
};
export type WebImage = { src: string; w: number; h: number };
export type PastStructured = {
  heading: string;
  year: number | null;
  question: string;
  reference: string;
  marks: string;
  answer: string;
  explanation: string;
  guidance: string;
  status: string;
  verification: string;
  alsoRelevant: string;
  /** History Part II Q1 (b): the picture the question is about. */
  image?: WebImage;
  /** Tamil: where the answer comes from ("Official Marking Scheme", "StudyBuddy Suggested Answer") and the marking guide's name. */
  answerLabel?: string;
  guidanceLabel?: string;
};
// ── Mathematics ──
export type MathsDiagram = { src: string; alt: string; w: number; h: number };
export type MathsBlock =
  | { type: "diagram"; src: string; alt: string; w: number; h: number }
  | { type: "worked_example"; label: string; question: string; steps: { step: string; reason?: string }[]; answer: string; table?: string[][] }
  | { type: "practice"; label: string; question: string; answer: string; solution?: string; hint?: string }
  | {
      type: "experiment";
      label: string;
      aim: string;
      materials: string[];
      safety: string[];
      steps: string[];
      observations: string;
      conclusion: string;
      explanation?: string;
      precautions?: string[];
      tip?: string;
      image?: MathsDiagram;
    }
  | { type: "widget"; widget: Record<string, unknown> }
  | { type: string; label: string; text?: string; math?: string; items?: string[]; table?: string[][]; head?: string[]; caption?: string };
export type MathsNotes = {
  intro: string;
  remember: string;
  /** Full chapter Markdown from the English Mathematics notes package. */
  markdown?: string;
  /** Science: "Before you begin" blocks, shown before the first topic. */
  before?: MathsBlock[];
  /** number: the textbook's topic number ("2.1"), when the package gives it. */
  concepts: {
    title: string;
    number?: string;
    blocks: MathsBlock[];
    /** Science: the exam-level blocks of the Standard notes for this topic (a collapsible "Go deeper" box). */
    deeper?: MathsBlock[];
    extra?: boolean;
  }[];
  /** Science: exam-level extras for "Before you begin". */
  beforeDeeper?: MathsBlock[];
  /** Science: the chapter summary at the end of the notes. */
  summary?: { points: string[]; formulae: string[]; exam: string[]; checklist: string[] };
};
export type MathsQuestion = {
  /** mcq, true_false, numeric, fill_blank, short_answer */
  type: string;
  typeLabel: string;
  difficulty: string;
  question: string;
  options?: { key: string; text: string }[];
  /** Correct option key (mcq, true_false). */
  answer?: string;
  /** Every option key that is marked right, when the scheme accepts more than one (Science past papers). */
  answers?: string[];
  /** Correct answer as text. */
  correct: string;
  /** Typed answers that count as correct (numeric, fill_blank, short_typed). */
  accepted?: string[];
  /** Numeric answers: how far from an accepted value still counts as correct. */
  tolerance?: number;
  hint?: string;
  steps: string[];
  explanation: string;
  diagram?: MathsDiagram;
  /** Figures for the question (Science past papers). */
  images?: MathsDiagram[];
};
export type MathsPaper = {
  year: number;
  /** Exam session when it differs from the year, e.g. "2021 (2022)". */
  yearLabel?: string;
  /** Tamil medium: an original practice question on the same skill as the official one (the official wording isn't shown). */
  variant?: boolean;
  /** What the official question tests (Tamil medium). */
  skill?: string;
  /** A note shown on the question, e.g. that it is based on a translated paper. */
  note?: string;
  paper: string;
  part: string;
  number: number;
  subsection?: string;
  marks: number | null;
  /** Science: the introduction of the whole question, shown above this part. */
  context?: string;
  question: string;
  /** Science: figures from the paper. */
  images?: MathsDiagram[];
  /** Science: a figure that is part of the answer. */
  answerImage?: MathsDiagram;
  /** Science: where the answer comes from, when it isn't the official English scheme. */
  answerNote?: string;
  /** Science: a note from the marking scheme (all-or-nothing, handwritten additions, …). */
  markingNote?: string;
  /** Science: StudyBuddy's short explanation of the answer. */
  explanation?: string;
  /** Words describing the original figure (the figure itself isn't included). */
  figure?: string;
  answer: string;
  steps: Record<string, string[]>;
  marking: string[];
  /** Where the wording and answer come from (translation note). */
  source?: string;
  /** % of candidates who answered correctly (official evaluation reports). */
  facility?: number;
  also: { grade: number; number: number }[];
};
export type MathsFormula = {
  type: string;
  name: string;
  formula: string;
  pathways: string[];
  symbols?: string[];
  when?: string;
  conditions?: string;
  units?: string;
  example?: string;
  mistake?: string;
  /** Important note / remember (Tamil medium). */
  note?: string;
  notes?: Record<string, string>;
};
/** The Revision page of a Mathematics chapter (markdown, drawn with maths): what to remember before the exam. */
export type MathsRevise = { keyPoints: string; rules: string[]; mistakes: string[]; tips: string[] };
export type MathsContent = {
  /** Mathematics: the chapter's one-page revision (built from the notes). */
  revise?: MathsRevise;
  subtopics: string[];
  notes: Record<string, MathsNotes | null>;
  cards: Flashcard[];
  cardOrder: Record<string, number[]>;
  quiz: MathsQuestion[];
  quizOrder: Record<string, number[]>;
  papers: MathsPaper[];
  papersNote: string;
  formulas: MathsFormula[];
  /** Science: Paper I questions, as a scored MCQ practice. */
  paperMcq?: MathsQuestion[];
  /** Science: the revision bank (formulae, definitions, units, diagrams, …), in sections. */
  revision?: RevisionSection[];
};
export type RevisionItem = { heading: string; math?: string; image?: MathsDiagram; lines: { label: string; text: string }[] };
export type RevisionSection = { type: string; title: string; items: RevisionItem[] };

export type TamilReview = {
  principle: string;
  points: string[];
  recall: { question: string; answer: string } | null;
};

export type TamilVerse = {
  unit: string;
  source_work: string;
  poet: string;
  original_text: string;
  text_note?: string;
  word_split: string;
  word_meanings: { term: string; meaning: string }[];
  line_by_line: { line: string; meaning: string }[];
  overall_meaning: string;
  literary_devices: { device: string; example: string }[];
  explanation: string;
  appreciation: string;
};

export type ChapterContent = {
  id: string;
  subjectId: string;
  grade: number;
  number: number;
  title: string;
  notes: {
    title: string;
    body: string;
    studyBody?: string;
    review?: TamilReview;
    textbook?: string[];
    verses?: TamilVerse[];
    objectives: string[];
    headings: { depth: number; text: string }[];
    minutes: number;
  } | null;
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
  pastPapers: { mcq: PastMcq[]; structured: PastStructured[]; related: string; pattern: string; years: Record<string, number> };
  /** Mathematics and Science: content for both pathways. */
  maths?: MathsContent;
};

const cache = new Map<string, ChapterContent>();

export async function loadChapter(subjectId: string, grade: number, number: number): Promise<ChapterContent | null> {
  const id = chapterId(subjectId, grade, number);
  if (!/^[a-z0-9-]+$/.test(id)) return null;
  const hit = cache.get(id);
  if (hit) return hit;
  try {
    const raw = await fs.readFile(path.join(process.cwd(), "generated", "chapters", `${id}.json`), "utf8");
    const data = JSON.parse(raw) as ChapterContent;
    cache.set(id, data);
    return data;
  } catch {
    return null;
  }
}
