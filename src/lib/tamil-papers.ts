import type { ChapterContent, PastMcq, PastStructured } from "./content";

export const TAMIL_SUBJECT = "tamil-ol";
export const paperBase = "/subjects/tamil-ol/papers";
export const paperYears = [2025, 2024, 2023, 2022, 2019, 2018, 2017, 2016];

export const papers = [
  { id: "1", label: "Paper I", title: "பல்தேர்வு", marks: 40, intro: "40 வினாக்கள். ஒவ்வொன்றுக்கும் ஒரு விடையைத் தெரிவுசெய்க.", time: "I + II · 3 மணி" },
  { id: "2", label: "Paper II", title: "மொழியும் எழுத்தும்", marks: 80, intro: "ஐந்து வினாக்களுக்கும் விடையளிக்கவும். 2, 5 ஆகியவற்றில் தலா ஒரு தெரிவை மட்டும் எழுதுக.", time: "I + II · 3 மணி" },
  { id: "3", label: "Paper III", title: "இலக்கியம்", marks: 80, intro: "1 முதல் 4 வரை கட்டாயம். 3, 4 ஆகியவற்றில் தலா ஒரு தெரிவை எழுதுக. 5, 6, 7 இல் ஒன்றை மட்டும் தெரிவுசெய்க.", time: "2 மணி" },
] as const;
export type PaperId = typeof papers[number]["id"];

export type Unit = {
  id: string;
  title: string;
  label: string;
  /** Textbook lessons, grammar and writing skills. Literature uses the whole anthology. */
  lessons?: Record<number, number[]>;
  questions?: number[];
  marks?: number;
  steps: string[];
  example: string;
  solution: string;
  check: string;
};

type Lesson = Pick<ChapterContent, "grade" | "number">;

/** The sections (catalog "grades") of Tamil: Grammar, Writing and Literature. */
export const GRAMMAR = 20;
export const WRITING = 21;
export const LITERATURE = 22;

export function matchesUnit(paper: PaperId, unit: Unit, { grade, number }: Lesson) {
  if (paper === "3") return grade === LITERATURE;
  return Boolean(unit.lessons?.[grade]?.includes(number));
}

// Paper III questions come from the literature lessons; Papers I and II from grammar and writing.
// (A few Paper I questions are listed under a literature lesson too: only the grammar topic's copy is used.)
export function ownsQuestions(paper: PaperId, { grade }: Lesson) {
  return paper === "3" ? grade === LITERATURE : grade === GRAMMAR || grade === WRITING;
}

export type PaperQuestion = {
  id: string;
  paper: PaperId;
  lesson: string;
  year: number;
  number: number;
  label: string;
  data: PastMcq | PastStructured;
};
const parts = ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "அ", "ஆ"];

export function paperQuestions(paper: PaperId, chapters: ChapterContent[], unit?: Unit, year?: number) {
  const expected = papers.find((p) => p.id === paper)!.label;
  const rows: PaperQuestion[] = [];
  for (const chapter of chapters) {
    if (!ownsQuestions(paper, chapter) || (unit && !matchesUnit(paper, unit, chapter))) continue;
    const questions = paper === "1" ? chapter.pastPapers.mcq : chapter.pastPapers.structured;
    for (const data of questions) {
      if (!data.year || (year && data.year !== year)) continue;
      const match = /^(Paper I{1,3}) · (Q(\d+)(?: \(([^)]+)\))?)$/.exec(data.reference);
      if (!match || match[1] !== expected) continue;
      const number = Number(match[3]);
      if (unit?.questions && !unit.questions.includes(number)) continue;
      rows.push({ id: `${data.year}-${data.reference}`, paper, year: data.year, label: match[2], lesson: chapter.id, number, data });
    }
  }
  const order = (q: PaperQuestion) => parts.indexOf(q.label.match(/\((.+)\)/)?.[1] ?? "");
  return rows.sort((a, b) => b.year - a.year || a.number - b.number || order(a) - order(b));
}
