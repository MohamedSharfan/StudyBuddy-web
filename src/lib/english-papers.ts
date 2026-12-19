import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import type { EnPaper } from "./english";

/** Skill tags on the tests, grouped the way the exam is: what each one tests. */
export const ENGLISH_SKILLS: { group: string; items: { id: string; label: string }[] }[] = [
  {
    group: "Reading",
    items: [
      { id: "reading-signs", label: "Signs and short notices" },
      { id: "info-transfer", label: "Transferring information" },
      { id: "reading-mcq", label: "A story: choose the answer" },
      { id: "text-types", label: "Matching texts to headings" },
      { id: "reading-comprehension", label: "Reading comprehension" },
      { id: "cloze", label: "Cloze passage" },
    ],
  },
  {
    group: "Vocabulary",
    items: [
      { id: "vocab-gap", label: "Words in context" },
      { id: "picture-vocab", label: "Picture description words" },
      { id: "word-forms", label: "Word forms" },
    ],
  },
  {
    group: "Grammar",
    items: [
      { id: "conjunctions", label: "Conjunctions" },
      { id: "prepositions", label: "Prepositions" },
      { id: "tenses", label: "Tenses and verb forms" },
      { id: "conditionals", label: "Conditionals" },
      { id: "reported-speech", label: "Reported speech" },
      { id: "passive", label: "Active and passive" },
      { id: "question-formation", label: "Making questions" },
      { id: "phrasal-verbs", label: "Phrasal verbs" },
    ],
  },
  {
    group: "Writing",
    items: [
      { id: "notice", label: "Notices and messages" },
      { id: "paragraph", label: "Paragraphs" },
      { id: "formal-letter", label: "Formal letters" },
      { id: "informal-letter", label: "Informal letters" },
      { id: "bar-graph", label: "Bar graphs" },
      { id: "pie-chart", label: "Pie charts" },
      { id: "table", label: "Tables" },
      { id: "essay", label: "Essays" },
      { id: "article", label: "Articles" },
      { id: "speech", label: "Speeches" },
      { id: "story", label: "Stories" },
      { id: "dialogue", label: "Dialogues" },
    ],
  },
];

export type EnglishPaperBook = {
  papers: EnPaper[];
  modules: Record<string, { number: number; title: string }>;
  units: { grade: number; unit: number; title: string; skills: string[] }[];
};

let cache: EnglishPaperBook | null = null;

export async function englishPapers(): Promise<EnglishPaperBook> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(path.join(process.cwd(), "generated", "english", "papers.json"), "utf8")) as EnglishPaperBook;
  } catch {
    cache = { papers: [], modules: {}, units: [] };
  }
  return cache;
}

export const skillLabel = (id: string) => ENGLISH_SKILLS.flatMap((g) => g.items).find((s) => s.id === id)?.label ?? id;

/** Tests with this skill tag (writing: only the options of that format). */
export function testsForSkill(papers: EnPaper[], skill: string) {
  return papers.flatMap((p) =>
    p.tests.flatMap((t) => {
      if (t.options?.length) {
        const options = t.options.filter((o) => o.format === skill || (skill === "notice" && ["note", "announcement"].includes(o.format)));
        return options.length ? [{ year: p.year, label: p.label, test: { ...t, options } }] : [];
      }
      return t.topics.includes(skill) ? [{ year: p.year, label: p.label, test: t }] : [];
    }),
  );
}
