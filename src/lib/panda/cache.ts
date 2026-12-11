import "server-only";
import { pandaDb } from "./db";
import type { NoteChunk } from "./search";

/**
 * Panda's caches. On Vercel each server instance lives for a while between requests, so a small in-memory cache
 * already saves a lot of free-tier calls (the same suggestion card tapped by many students, the same follow-up
 * understood twice). Nothing here is needed for correctness: a miss just does the work again.
 *
 *   query embeddings   in memory, kept until pushed out (the same text always gives the same vector)
 *   understanding      in memory, 1 hour
 *   whole answers      panda_logs, 7 days, first questions of a chat only (see findCachedAnswer)
 */
export class LruCache<T> {
  private map = new Map<string, { value: T; expires: number }>();
  constructor(
    private max: number,
    private ttlMs = Infinity,
  ) {}
  get(key: string): T | undefined {
    const hit = this.map.get(key);
    if (!hit) return undefined;
    if (hit.expires < Date.now()) {
      this.map.delete(key);
      return undefined;
    }
    // most recently used goes to the end
    this.map.delete(key);
    this.map.set(key, hit);
    return hit.value;
  }
  set(key: string, value: T) {
    this.map.delete(key);
    this.map.set(key, { value, expires: Date.now() + this.ttlMs });
    while (this.map.size > this.max) this.map.delete(this.map.keys().next().value!);
  }
}

/**
 * Bump when the prompts, the search or the index change in a way that makes earlier answers worse: answers logged
 * with an older version are never reused.
 */
export const ANSWER_VERSION = "4";
const ANSWER_TTL_DAYS = 7;

/** Same question, ignoring case, spacing and a trailing question mark. */
export const normalizeQuestion = (q: string) => q.toLowerCase().replace(/\s+/g, " ").replace(/[?？!.\s]+$/, "").trim();

/**
 * A recent good answer to the same question, or null. Looked up twice:
 *   - before any AI call, by the question as typed (`q`: "same words"),
 *   - after Panda has understood it, by its clear English form (`qe`) in the same reply language, so the same
 *     question in other words ("what's photosynthesis" / "what is photosynthesis?") is answered once.
 * Only the first question of a chat (nothing earlier changes its meaning), asked with the same lesson open, answered
 * from the notes only (web answers can go out of date), with no error and no thumbs-down, not a request for practice
 * questions (those should differ each time), and only if this student may open all the notes it used.
 */
export async function findCachedAnswer(
  key: { field: "q" | "qe"; value: string; chapter: string | null; lang?: string },
  canRead: (chapterId: string) => boolean,
): Promise<{ answer: string; lang: string; chunks: NoteChunk[]; from: string; model: string | null; hint: boolean } | null> {
  const db = pandaDb();
  if (!db) return null;
  const since = new Date(Date.now() - ANSWER_TTL_DAYS * 86_400_000).toISOString();
  if (!key.value) return null;
  let query = db
    .from("panda_logs")
    .select("id, lang, answer, chunk_ids, model, feedback, rewrites")
    .eq("rewrites->>v", ANSWER_VERSION)
    .eq(`rewrites->>${key.field}`, key.value)
    .eq("rewrites->>first", "true")
    .eq("rewrites->>practice", "false")
    .eq("used_web", false)
    .is("error", null)
    .gte("created_at", since);
  query = key.chapter ? query.eq("rewrites->>chapter", key.chapter) : query.is("rewrites->>chapter", null);
  if (key.lang) query = query.eq("lang", key.lang);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(5);
  if (error || !data?.length) return null;
  const row = data.find(
    (r) =>
      r.feedback !== -1 &&
      typeof r.answer === "string" &&
      r.answer.length > 40 &&
      !String(r.model ?? "").startsWith("offtopic") &&
      Array.isArray(r.chunk_ids) &&
      r.chunk_ids.length > 0 &&
      (r.chunk_ids as string[]).every((id) => canRead(id.split(":")[0])),
  );
  if (!row) return null;
  const ids = row.chunk_ids as string[];
  const { data: rows } = await db
    .from("panda_chunks")
    .select("id, chapter_id, subject_id, grade, chapter, chapter_title, kind, year, heading, context, content, href")
    .in("id", ids);
  // the notes changed since (re-indexed): answer afresh
  if (!rows || rows.length !== ids.length) return null;
  const byId = new Map(rows.map((r) => [r.id as string, r]));
  const chunks = ids.map((id) => ({ ...(byId.get(id) as Omit<NoteChunk, "similarity">), similarity: null }));
  const hint = (row.rewrites as { hint?: unknown } | null)?.hint === true;
  return { answer: row.answer as string, lang: row.lang as string, chunks, from: row.id as string, model: (row.model as string) ?? null, hint };
}
