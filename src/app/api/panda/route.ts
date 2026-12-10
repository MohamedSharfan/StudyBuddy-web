import { catalog, chapterHref, chapterLabel, getChapterSummary, getSubject, parseChapterId, subjectsFor } from "@/lib/catalog";
import { isChapterOpen } from "@/lib/progress";
import { getViewer, subjectAccess, type Access } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { canUsePanda } from "@/lib/panda/access";
import { ANSWER_VERSION, findCachedAnswer, normalizeQuestion } from "@/lib/panda/cache";
import { pandaDb } from "@/lib/panda/db";
import { retrieve as keywordRetrieve } from "@/lib/panda/keyword";
import { checkLimits } from "@/lib/panda/limits";
import { buildMessages, buildSources, chapterName, lockedNote, offTopicReply } from "@/lib/panda/prompt";
import { answerModels, chatStream, webSearch, type ChatMessage, type WebResult } from "@/lib/panda/providers";
import { searchNotes, selectNotes, understand, type LockedChapter, type NoteChunk, type Understanding } from "@/lib/panda/search";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Above this similarity the best note is clearly on topic: no need to have a model check the search results. */
const TRUST_SIMILARITY = Number(process.env.PANDA_TRUST_SIMILARITY) || 0.8;
/** Notes kept for the answer. */
const MAX_NOTES = 6;

/**
 * AI Panda's answer endpoint. The reply is a stream of JSON lines:
 *   {"type":"status","stage":"read"|"notes"|"check"|"web"|"write"}     what Panda is doing (sent while it works, so
 *                                                                       the student isn't left staring at a blank reply)
 *   {"type":"meta","id":…,"sources":[…],"web":true|false,"webError":…,"remaining":n|null}
 *                                                                       sources used (sent before the text); `remaining`:
 *                                                                       the student's questions left today, when few are left
 *   {"type":"text","text":"…"}                                          answer text, as it's written
 *   {"type":"done"} or {"type":"error","message":"…"}
 *
 * Limits (hourly and daily per student, daily for the whole site) are checked first and answered with a 429.
 * The stream then opens straight away, and the steps run inside it (each timed and logged to panda_logs):
 *   0. a recent good answer to the same first question → sent again (no AI calls)
 *   1. understand the question (language, follow-ups, Thanglish, subject)
 *   2. hybrid search of the notes, re-ranked for this question
 *   3. corrective check: unless the best note is clearly on topic, a fast model keeps only the notes that answer it
 *      and says whether they're enough; if not, a web search fills the gap
 *   4. the answer, streamed
 */
export async function POST(req: Request) {
  const started = Date.now();
  const t: Record<string, number> = {};
  const lap = (name: string, since: number) => (t[name] = Date.now() - since);

  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  if (!viewer) return new Response("Please sign in to chat with Panda.", { status: 401 });
  if (!(await canUsePanda(viewer, settings))) return new Response("Not found", { status: 404 });

  /** fresh: "Try again" (no reused answer). full: the student asked for the full working, so no hint-first. */
  let body: { messages?: ChatMessage[]; chapterId?: string; fresh?: boolean; full?: boolean };
  try {
    body = await req.json();
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const turns = (body.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  const last = turns.at(-1);
  if (!last || last.role !== "user") return new Response("Ask me something!", { status: 400 });
  const history = turns.slice(0, -1);
  const question = last.content.trim();
  const db = pandaDb();

  // Which chapters this person may read: admins everything; students their own subjects and open chapters only.
  // Worked out at the same time as the limits (counted from the log, no extra service needed).
  const subjects = viewer.isAdmin ? catalog.subjects.map((s) => s.id) : subjectsFor(viewer.profile).map((s) => s.id);
  const [limits, access] = await Promise.all([
    checkLimits(db, viewer, settings.panda),
    Promise.all(subjects.map(async (id) => [id, await subjectAccess(viewer, id)] as const)).then((pairs) => new Map<string, Access>(pairs)),
  ]);
  if (limits.blocked) return new Response(limits.blocked, { status: 429 });
  /** Only shown when few questions are left today. */
  const remaining = limits.remainingToday != null && limits.remainingToday <= 5 ? limits.remainingToday : null;

  const canRead = (chapterId: string) => {
    if (viewer.isAdmin) return true;
    const p = parseChapterId(chapterId);
    const s = p && getChapterSummary(p.subjectId, p.grade, p.number);
    const a = p && access.get(p.subjectId);
    return Boolean(s && a && isChapterOpen(s, a));
  };
  const lessonHref = (chapterId: string) => {
    const p = parseChapterId(chapterId);
    return p && getChapterSummary(p.subjectId, p.grade, p.number) ? chapterHref(p.subjectId, p.grade, p.number) : null;
  };
  const boost = body.chapterId && parseChapterId(body.chapterId) && canRead(body.chapterId) ? body.chapterId : null;
  const firstQuestion = history.length === 0;
  /** The lesson open in the app, so "explain this chapter" means it. */
  const lesson = (() => {
    const p = boost && parseChapterId(boost);
    const c = p && getChapterSummary(p.subjectId, p.grade, p.number);
    return p && c ? `${chapterName({ subject_id: p.subjectId, grade: p.grade, chapter: p.number })} "${c.title}"` : null;
  })();

  const id = crypto.randomUUID();
  const encoder = new TextEncoder();
  /** What Panda knows about the question; until it is understood (or if that fails), the question as asked. */
  let u: Understanding = { lang: "en", standalone: question, search_ta: "", search_en: "", keywords: [], smalltalk: false, offtopic: false, subject: null, practice: false, homework: false, model: null };
  let cached: Awaited<ReturnType<typeof findCachedAnswer>> = null;
  let notes: NoteChunk[] = [];
  let topSimilarity: number | null = null;
  let web: WebResult[] = [];
  let webError: string | null = null;
  let usedWeb = false;
  let locked: LockedChapter[] = [];
  let graded: string | null = null;
  let hint = false;
  let answer = "";
  let model: string | null = null;
  let failure: string | null = null;

  // The stream opens straight away: the steps below take a few seconds, and the student sees what Panda is doing
  // ("status" lines) instead of a blank reply.
  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      /** Sends one line, unless the student has already closed the answer. */
      const push = (o: object) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(o)}\n`));
        } catch {}
      };
      const status = (stage: "read" | "notes" | "check" | "web" | "write") => push({ type: "status", stage });
      status("read");
      let a0 = Date.now();
      try {
        // 0. The same first question answered well recently: send that answer again.
        const reuse = firstQuestion && !body.fresh;
        if (reuse) {
          const s0 = Date.now();
          cached = await findCachedAnswer({ field: "q", value: normalizeQuestion(question), chapter: boost }, canRead).catch(() => null);
          lap("cache", s0);
        }

        if (cached) {
          notes = cached.chunks;
          const lang = (["ta", "en", "thanglish", "mixed"] as const).find((l) => l === cached!.lang) ?? "en";
          u = { ...u, lang };
        } else {
          // 1. Understand the question.
          let s0 = Date.now();
          u = await understand(history, question, lesson);
          lap("understand", s0);

          // The same question in other words, answered well recently: send that answer again (no search, no answer call).
          if (reuse && !u.smalltalk && !u.offtopic && !u.practice) {
            s0 = Date.now();
            cached = await findCachedAnswer({ field: "qe", value: normalizeQuestion(u.search_en), chapter: boost, lang: u.lang }, canRead).catch(() => null);
            lap("cache_similar", s0);
            if (cached) notes = cached.chunks;
          }

          if (!cached && !u.smalltalk && !u.offtopic) {
            // 2. Search our notes.
            status("notes");
            s0 = Date.now();
            const found = await searchNotes(u, { subjects, canRead, boostChapter: boost, chapterHref: lessonHref });
            lap("search", s0);
            let enough: boolean;
            if (found) {
              topSimilarity = found.topSimilarity;
              locked = found.locked;
              // 3. Corrective check: keep only the notes that answer it, and decide whether they're enough.
              // (A fast model reads them unless the best note is clearly on topic.)
              if (found.topSimilarity == null || found.topSimilarity < TRUST_SIMILARITY) status("check");
              s0 = Date.now();
              const pick = await selectNotes(u, found, { trustSimilarity: TRUST_SIMILARITY, minSimilarity: settings.panda.minSimilarity, max: MAX_NOTES });
              lap("select", s0);
              notes = pick.notes;
              enough = pick.enough;
              graded = pick.decision;
            } else {
              // Index not set up yet: the old keyword search over the notes.
              const snippets = await keywordRetrieve([u.standalone, u.search_en, u.search_ta, ...u.keywords].join(" "), canRead, 5);
              notes = snippets.map((s) => {
                const p = parseChapterId(s.chapterId)!;
                return {
                  id: `${s.chapterId}:legacy:${s.heading}`,
                  chapter_id: s.chapterId,
                  subject_id: p.subjectId,
                  grade: s.grade,
                  chapter: s.number,
                  chapter_title: s.title,
                  kind: s.heading === "Flashcards" ? "flashcards" : "notes",
                  year: null,
                  heading: s.heading,
                  context: `${chapterLabel(getSubject(p.subjectId) ?? { grades: [] }, s)}: ${s.title} › ${s.heading}`,
                  content: s.text,
                  href: chapterHref(p.subjectId, s.grade, s.number, s.heading === "Flashcards" ? "flashcards" : "notes"),
                  similarity: null,
                };
              });
              enough = notes.length > 0 && snippets[0].score >= 6;
            }
            if (enough) locked = [];
            else {
              // The notes don't cover it (well enough): search the web.
              status("web");
              usedWeb = true;
              s0 = Date.now();
              const res = await webSearch(u.search_en || u.standalone);
              lap("web", s0);
              web = res.results;
              webError = res.error ?? null;
            }
          }
        }

        // Hint first for "solve this for me", unless they asked for the full working.
        hint = cached ? cached.hint : u.homework && !body.full && !u.offtopic;
        push({ type: "meta", id, sources: buildSources(notes, web, locked), web: usedWeb, webError, remaining, hint });

        // 4. The answer.
        a0 = Date.now();
        if (cached) {
          answer = cached.answer;
          model = `cache:${cached.model ?? "?"}`;
          push({ type: "text", text: answer });
        } else if (u.offtopic) {
          // Not about their studies: a fixed, polite reply, with no AI answer (and no free quota) spent on it.
          answer = offTopicReply(u.lang);
          model = "offtopic";
          push({ type: "text", text: answer });
        } else {
          status("write");
          const messages = buildMessages({
            history,
            question: u.standalone !== question ? `${question}\n(Meaning: ${u.standalone})` : question,
            lang: u.lang,
            notes,
            web,
            webNote: webError ? `Web search wasn't available (${webError}). Use the notes you have, or teach it yourself as the rules above say.` : null,
            lockedNote: lockedNote(locked),
            lesson,
            hint,
          });
          for await (const ev of chatStream(answerModels(), messages, req.signal)) {
            if ("ref" in ev) model = `${ev.ref.provider}:${ev.ref.model}`;
            else {
              if (!answer) lap("first_token", a0);
              answer += ev.text;
              push({ type: "text", text: ev.text });
            }
          }
          if (!answer) push({ type: "text", text: "…" });
        }
        push({ type: "done" });
      } catch (e) {
        failure = (e as Error).message;
        console.error("panda answer:", failure);
        push({ type: "error", message: answer ? "Panda got cut off. Please ask again." : "Panda is very busy right now (the free AI limit may be reached). Please try again in a little while. 🐼" });
      } finally {
        lap("answer", a0);
        t.total = Date.now() - started;
        // Logged before the stream closes: a serverless function may be stopped once the response ends.
        await db
          ?.from("panda_logs")
          .insert({
            id,
            user_id: viewer.userId,
            question,
            lang: u.lang,
            rewrites: {
              v: ANSWER_VERSION,
              q: normalizeQuestion(question),
              first: firstQuestion,
              standalone: u.standalone,
              search_ta: u.search_ta,
              search_en: u.search_en,
              keywords: u.keywords,
              subject: u.subject,
              practice: u.practice,
              homework: u.homework,
              hint,
              chapter: boost,
              // the question's clear English form, for reusing this answer for the same question in other words
              qe: firstQuestion && !u.offtopic && !u.smalltalk ? normalizeQuestion(u.search_en) : null,
              smalltalk: u.smalltalk,
              offtopic: u.offtopic,
              model: u.model,
              graded,
              locked: locked.map((c) => c.chapter_id),
              cache_of: cached?.from ?? null,
              t,
            },
            chunk_ids: notes.map((n) => n.id),
            top_similarity: topSimilarity,
            used_web: usedWeb,
            web_query: usedWeb ? u.search_en || u.standalone : null,
            web_error: webError,
            provider: model === "offtopic" || model?.startsWith("cache:") ? null : (model?.split(":")[0] ?? null),
            model,
            answer: answer.slice(0, 8000),
            latency_ms: t.total,
            error: failure,
          })
          .then(({ error }) => error && console.warn("panda_logs:", error.message));
        try {
          controller.close();
        } catch {}
      }
    },
  });

  return new Response(readable, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
