import { catalog, chapterHref, chapterLabel, getChapterSummary, getSubject, parseChapterId, subjectsFor } from "@/lib/catalog";
import { isChapterOpen } from "@/lib/progress";
import { getViewer, subjectAccess, type Access } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { canUsePanda } from "@/lib/panda/access";
import { pandaDb } from "@/lib/panda/db";
import { retrieve as keywordRetrieve } from "@/lib/panda/keyword";
import { buildMessages, buildSources, offTopicReply } from "@/lib/panda/prompt";
import { answerModels, chatStream, webSearch, type ChatMessage, type WebResult } from "@/lib/panda/providers";
import { searchNotes, understand, type NoteChunk } from "@/lib/panda/search";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * AI Panda's answer endpoint. The reply is a stream of JSON lines:
 *   {"type":"meta","id":…,"sources":[…],"web":true|false,"webError":…}  sources used (sent before the text)
 *   {"type":"text","text":"…"}                                          answer text, as it's written
 *   {"type":"done"} or {"type":"error","message":"…"}
 */
export async function POST(req: Request) {
  const started = Date.now();
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  if (!viewer) return new Response("Please sign in to chat with Panda.", { status: 401 });
  if (!canUsePanda(viewer, settings)) return new Response("Not found", { status: 404 });

  let body: { messages?: ChatMessage[]; chapterId?: string };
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
  const question = last.content;

  // Which chapters this person may read: admins everything; students their own subjects and open chapters only.
  const subjects = viewer.isAdmin ? catalog.subjects.map((s) => s.id) : subjectsFor(viewer.profile).map((s) => s.id);
  const access = new Map<string, Access>(await Promise.all(subjects.map(async (id) => [id, await subjectAccess(viewer, id)] as const)));
  const canRead = (chapterId: string) => {
    if (viewer.isAdmin) return true;
    const p = parseChapterId(chapterId);
    const s = p && getChapterSummary(p.subjectId, p.grade, p.number);
    const a = p && access.get(p.subjectId);
    return Boolean(s && a && isChapterOpen(s, a));
  };
  const boost = body.chapterId && parseChapterId(body.chapterId) && canRead(body.chapterId) ? body.chapterId : null;

  // 1. Understand the question (language, follow-ups, Thanglish → Tamil script + English).
  const u = await understand(history, question);

  // 2. Search our notes. 3. Only if they don't answer it well enough, search the web.
  let notes: NoteChunk[] = [];
  let topSimilarity: number | null = null;
  let web: WebResult[] = [];
  let webError: string | null = null;
  let usedWeb = false;
  if (!u.smalltalk && !u.offtopic) {
    const found = await searchNotes(u, { subjects, canRead, boostChapter: boost });
    let enough: boolean;
    if (found) {
      notes = found.chunks;
      topSimilarity = found.topSimilarity;
      enough = found.usedVectors ? (topSimilarity ?? 0) >= settings.panda.minSimilarity : notes.length > 0;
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
    if (!enough) {
      usedWeb = true;
      notes = notes.slice(0, 3); // keep the closest notes; the web fills the gaps
      const res = await webSearch(u.search_en || u.standalone);
      web = res.results;
      webError = res.error ?? null;
    }
  }

  const sources = buildSources(notes, web);
  const messages = buildMessages({
    history,
    question: u.standalone !== question ? `${question}\n(Meaning: ${u.standalone})` : question,
    lang: u.lang,
    notes,
    web,
    webNote: webError ? `Web search wasn't available (${webError}). Answer from the notes you have, or say you couldn't find it.` : null,
  });

  const id = crypto.randomUUID();
  const encoder = new TextEncoder();
  const line = (o: object) => encoder.encode(`${JSON.stringify(o)}\n`);
  let answer = "";
  let model: string | null = null;
  let failure: string | null = null;

  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(line({ type: "meta", id, sources, web: usedWeb, webError }));
      try {
        if (u.offtopic) {
          // Not about their studies: a fixed, polite reply, with no AI answer (and no free quota) spent on it.
          answer = offTopicReply(u.lang);
          model = "offtopic";
          controller.enqueue(line({ type: "text", text: answer }));
          controller.enqueue(line({ type: "done" }));
          return;
        }
        for await (const ev of chatStream(answerModels(), messages, req.signal)) {
          if ("ref" in ev) model = `${ev.ref.provider}:${ev.ref.model}`;
          else {
            answer += ev.text;
            controller.enqueue(line({ type: "text", text: ev.text }));
          }
        }
        if (!answer) controller.enqueue(line({ type: "text", text: "…" }));
        controller.enqueue(line({ type: "done" }));
      } catch (e) {
        failure = (e as Error).message;
        console.error("panda answer:", failure);
        controller.enqueue(
          line({ type: "error", message: answer ? "Panda got cut off. Please ask again." : "Panda is very busy right now (the free AI limit may be reached). Please try again in a little while. 🐼" }),
        );
      } finally {
        // Logged before the stream closes: a serverless function may be stopped once the response ends.
        await pandaDb()
          ?.from("panda_logs")
          .insert({
            id,
            user_id: viewer.userId,
            question,
            lang: u.lang,
            rewrites: { standalone: u.standalone, search_ta: u.search_ta, search_en: u.search_en, keywords: u.keywords, smalltalk: u.smalltalk, offtopic: u.offtopic, model: u.model },
            chunk_ids: notes.map((n) => n.id),
            top_similarity: topSimilarity,
            used_web: usedWeb,
            web_query: usedWeb ? u.search_en || u.standalone : null,
            web_error: webError,
            provider: model === "offtopic" ? null : (model?.split(":")[0] ?? null),
            model,
            answer: answer.slice(0, 8000),
            latency_ms: Date.now() - started,
            error: failure,
          })
          .then(({ error }) => error && console.warn("panda_logs:", error.message));
        controller.close();
      }
    },
  });

  return new Response(readable, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
