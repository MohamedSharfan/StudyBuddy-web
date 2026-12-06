import catalogJson from "@/generated/catalog.json";
import { AL_ENABLED } from "./config";

export type ChapterSummary = {
  id: string;
  grade: number;
  number: number;
  title: string;
  objectives: string[];
  minutes: number;
  /** pictures: textbook pictures (History); paperPictures: past-paper picture questions in this chapter. */
  counts: { flashcards: number; quiz: number; mcq: number; structured: number; pictures?: number; paperPictures?: number; formulas?: number };
  /** Mathematics: reading time and counts for each pathway (Foundation / Standard). */
  pathwayCounts?: Record<string, { minutes: number; flashcards: number; quiz: number; formulas: number }>;
  years: Record<string, number>;
  free: boolean;
};

export type GradeSummary = { grade: number; chapters: ChapterSummary[] };

export type SubjectSummary = {
  id: string;
  name: string;
  nameLocal: string;
  level: string;
  /** A/L only: streams that take this subject. Empty = every stream. */
  streams?: string[];
  icon?: string;
  medium: string;
  tagline: string;
  color: string;
  freeChapters: number;
  /** Language of the study content: "ta" or "en". */
  lang: string;
  /** Shown above the past-paper questions (where the questions come from). */
  pastPaperNote: string;
  relatedHeading: string;
  /** History: has map-marking practice. */
  maps?: boolean;
  /** History: picture study — past-paper picture questions (Part II Q1 (b)) and textbook pictures per grade. */
  pictures?: { papers: number; years: number[]; textbook: Record<string, number> };
  /** Mathematics: the study pathways (Foundation, Standard), in display order. */
  pathways?: { id: string; name: string; description: string }[];
  /** Mathematics: has a formula bank. */
  formulas?: boolean;
  /** Name of that page: "Formula bank" (Mathematics) or "Revision bank" (Science). */
  formulaLabel?: string;
  /** Chapter tab for it: "Formulas" or "Revision". */
  formulaTab?: string;
  grades: GradeSummary[];
};

export const catalog = catalogJson as unknown as { generatedAt: string; subjects: SubjectSummary[] };

type StudentLevel = { education_level: string; stream?: string | null; medium?: string } | null | undefined;

/** Every live subject for a student's level (A/L subjects can also be limited to streams), in any medium.
 *  While A/L is off, A/L students use the O/L lessons. */
export function subjectsForLevel(profile: StudentLevel) {
  if (!profile || !AL_ENABLED) return catalog.subjects.filter((s) => s.level === "O/L");
  return catalog.subjects.filter(
    (s) => s.level === profile.education_level && (!s.streams?.length || Boolean(profile.stream && s.streams.includes(profile.stream))),
  );
}

/**
 * The subjects a student studies: their level, in their medium.
 * If nothing is available in their medium yet (e.g. Sinhala), they see every medium.
 */
export function subjectsFor(profile: StudentLevel) {
  const forLevel = subjectsForLevel(profile);
  if (!profile?.medium) return forLevel;
  const mine = forLevel.filter((s) => s.medium === profile.medium);
  return mine.length ? mine : forLevel;
}

/**
 * Every subject of a level once (Islam, History, …), whatever the medium, with its versions in each medium.
 * `main` is the version in the preferred medium, or the first one there is (e.g. Science is English only).
 */
export function subjectGroups(profile: StudentLevel, preferredMedium?: string | null) {
  const names = [...new Set(subjectsForLevel(profile).map((s) => s.name))];
  return names.map((name) => {
    const versions = subjectsForLevel(profile).filter((s) => s.name === name);
    const main = versions.find((v) => v.medium === preferredMedium) ?? versions[0];
    return { name, main, versions };
  });
}

/** "History O/L · English medium" — distinguishes the same subject in different mediums. */
export function subjectLabel(s: Pick<SubjectSummary, "name" | "level" | "medium">) {
  return `${s.name} ${s.level} · ${s.medium} medium`;
}

/** The same subject in the other medium(s), e.g. History Tamil ↔ History English. */
export function subjectVersions(s: Pick<SubjectSummary, "name" | "level">) {
  return catalog.subjects.filter((v) => v.name === s.name && v.level === s.level);
}

/** Does this chapter have past-paper questions? (English-medium History has none yet.) */
/** "Formula bank" / "Formulas" for Mathematics, "Revision bank" / "Revision" for Science. */
export const formulaNames = (s: Pick<SubjectSummary, "formulaLabel" | "formulaTab">) => ({
  label: s.formulaLabel ?? "Formula bank",
  tab: s.formulaTab ?? "Formulas",
});

export function hasPastPapers(c: Pick<ChapterSummary, "counts">) {
  return c.counts.mcq + c.counts.structured > 0;
}

export function getSubject(id: string) {
  return catalog.subjects.find((s) => s.id === id) ?? null;
}

export function getChapterSummary(subjectId: string, grade: number, number: number) {
  return getSubject(subjectId)?.grades.find((g) => g.grade === grade)?.chapters.find((c) => c.number === number) ?? null;
}

export function chapterId(subjectId: string, grade: number, number: number) {
  return `${subjectId}-${grade}-${String(number).padStart(2, "0")}`;
}

export function parseChapterId(id: string) {
  const m = id.match(/^(.+)-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { subjectId: m[1], grade: Number(m[2]), number: Number(m[3]) };
}

export function chapterHref(subjectId: string, grade: number, number: number, tab?: string) {
  const base = `/learn/${subjectId}/${grade}/${number}`;
  return tab ? `${base}/${tab}` : base;
}

export function allChapters(subjectId: string) {
  return getSubject(subjectId)?.grades.flatMap((g) => g.chapters) ?? [];
}

/** Chapter counts for the student's pathway (Mathematics), or the chapter's own counts. */
export function countsFor(c: ChapterSummary, pathway?: string | null) {
  const p = pathway ? c.pathwayCounts?.[pathway] : undefined;
  return p ? { ...c.counts, ...p, minutes: p.minutes } : { ...c.counts, minutes: c.minutes };
}

export function subjectTotals(subjectId: string) {
  const chapters = allChapters(subjectId);
  return chapters.reduce(
    (acc, c) => ({
      chapters: acc.chapters + 1,
      quiz: acc.quiz + c.counts.quiz,
      flashcards: acc.flashcards + c.counts.flashcards,
      mcq: acc.mcq + c.counts.mcq,
      structured: acc.structured + c.counts.structured,
    }),
    { chapters: 0, quiz: 0, flashcards: 0, mcq: 0, structured: 0 },
  );
}
