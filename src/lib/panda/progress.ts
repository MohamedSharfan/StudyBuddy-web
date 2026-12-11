import "server-only";
import { chapterHref, getChapterSummary, parseChapterId } from "@/lib/catalog";
import type { pandaDb } from "./db";
import { chapterName } from "./prompt";

type Db = NonNullable<ReturnType<typeof pandaDb>>;

/** Quiz answers from this far back count. */
const DAYS = 30;

export type WeakTopic = {
  chapter_id: string;
  /** "Science · Grade 10 · Ch 3" */
  label: string;
  title: string;
  href: string;
  /** Lesson language: what to ask Panda in. */
  lang: "ta" | "en";
  wrong: number;
  right: number;
};

/**
 * "Topics to revise": the lessons where this student got more of Panda's quiz questions wrong than right in the last
 * 30 days, worst first (at most 3). Read from panda_logs, where each marked quiz answer is saved with its lesson
 * (see `quiz` in route.ts), so it needs no table of its own. Only lessons the student can still open.
 */
export async function weakTopics(db: Db, userId: string, canRead: (chapterId: string) => boolean): Promise<WeakTopic[]> {
  const { data, error } = await db
    .from("panda_logs")
    .select("rewrites")
    .eq("user_id", userId)
    .gte("created_at", new Date(Date.now() - DAYS * 86_400_000).toISOString())
    .not("rewrites->quiz", "is", null)
    .order("created_at", { ascending: false })
    .limit(400);
  if (error || !data) return [];

  const tally = new Map<string, { wrong: number; right: number }>();
  for (const row of data) {
    const quiz = (row.rewrites as { quiz?: { result?: string; chapter?: string } | null } | null)?.quiz;
    if (!quiz?.chapter || !quiz.result) continue;
    const t = tally.get(quiz.chapter) ?? { wrong: 0, right: 0 };
    if (quiz.result === "right") t.right += 1;
    else t.wrong += quiz.result === "partly" ? 0.5 : 1;
    tally.set(quiz.chapter, t);
  }

  const out: WeakTopic[] = [];
  for (const [chapterId, t] of tally) {
    if (t.wrong < 1 || t.wrong <= t.right || !canRead(chapterId)) continue;
    const p = parseChapterId(chapterId);
    const c = p && getChapterSummary(p.subjectId, p.grade, p.number);
    if (!p || !c) continue;
    out.push({
      chapter_id: chapterId,
      label: chapterName({ subject_id: p.subjectId, grade: p.grade, chapter: p.number }),
      title: c.title,
      href: chapterHref(p.subjectId, p.grade, p.number),
      lang: p.subjectId.endsWith("-en") ? "en" : "ta",
      wrong: Math.ceil(t.wrong),
      right: t.right,
    });
  }
  return out.sort((a, b) => b.wrong - b.right - (a.wrong - a.right)).slice(0, 3);
}
