import { chapterHref, isSectionGrade, type ChapterSummary, type SubjectSummary } from "./catalog";
import type { StarItem, StarState } from "@/components/ChapterList";
import { ALL_FREE } from "./premium";
import type { Access } from "./session";

export const STEP_KINDS = ["lesson", "flashcards", "quiz", "pastpaper"] as const;
export const STEP_LABELS = ["Notes", "Flashcards", "Quiz", "Past papers"] as const;

export function chapterSteps(chapter: ChapterSummary, done: Set<string>) {
  return STEP_KINDS.map((k) => done.has(`${chapter.id}:${k}`) || (k === "pastpaper" && chapter.counts.mcq === 0 && done.has(`${chapter.id}:quiz`)));
}

/** Can this chapter be opened with this access? (See subjectAccess.) */
export function isChapterOpen(chapter: ChapterSummary, access: Access) {
  // A section (Tamil Grammar, Writing) covers both grades, so unlocking either grade opens it.
  return access.all || chapter.number <= access.free || Boolean(access.grades?.includes(chapter.grade)) || (isSectionGrade(chapter.grade) && Boolean(access.grades?.length));
}

/**
 * History past-paper map questions (Q1 a) and picture questions (Q1 b): the newest FREE_PAST_YEARS papers are
 * free; older papers open with Premium (or any unlock of the subject). While Premium is off everything is open.
 */
export const FREE_PAST_YEARS = 3;

export function freePastYears(years: Iterable<number>) {
  return [...new Set(years)].sort((a, b) => b - a).slice(0, FREE_PAST_YEARS);
}

export function isPastYearOpen(year: number | undefined, years: Iterable<number>, access: Access) {
  if (access.all || Boolean(access.grades?.length)) return true;
  return year != null && freePastYears(years).includes(year);
}

/** Show a "Free" label: Premium is on, the student hasn't unlocked the subject, the chapter is in the free range and the subject isn't free throughout. */
export function isFreeChapter(chapter: ChapterSummary, access: Access) {
  return access.premium && !access.all && chapter.number <= access.free && access.free < ALL_FREE;
}

export function subjectProgress(subject: SubjectSummary, done: Set<string>) {
  const chapters = subject.grades.flatMap((g) => g.chapters);
  const total = chapters.length * STEP_KINDS.length;
  const finished = chapters.reduce((n, c) => n + chapterSteps(c, done).filter(Boolean).length, 0);
  const completedChapters = chapters.filter((c) => chapterSteps(c, done).every(Boolean)).length;
  return { percent: total ? Math.round((finished / total) * 100) : 0, finished, total, completedChapters, chapterCount: chapters.length };
}

/** First open chapter that isn't fully complete. */
export function nextChapter(subject: SubjectSummary, done: Set<string>, access: Access, preferGrade?: number) {
  const grades = [...subject.grades].sort((a, b) => (a.grade === preferGrade ? -1 : b.grade === preferGrade ? 1 : a.grade - b.grade));
  for (const g of grades)
    for (const c of g.chapters) if (isChapterOpen(c, access) && !chapterSteps(c, done).every(Boolean)) return c;
  return null;
}

export function starItems(subject: SubjectSummary, grade: number, done: Set<string>, access: Access): StarItem[] {
  const chapters = subject.grades.find((g) => g.grade === grade)?.chapters ?? [];
  let nextMarked = false;
  return chapters.map((c) => {
    const steps = chapterSteps(c, done);
    const open = isChapterOpen(c, access);
    const state: StarState = !open ? "locked" : steps.every(Boolean) ? "done" : steps.some(Boolean) ? "progress" : "open";
    const next = open && state !== "done" && !nextMarked;
    if (next) nextMarked = true;
    return { chapter: c, href: chapterHref(subject.id, c.grade, c.number), state, steps, next, free: isFreeChapter(c, access) };
  });
}
