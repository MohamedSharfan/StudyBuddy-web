import { readFile } from "node:fs/promises";
import path from "node:path";
import { getChapterSummary, getSubject } from "@/lib/catalog";
import { isChapterOpen } from "@/lib/progress";
import { canSeeSubject, getViewer, subjectAccess } from "@/lib/session";
import { TAMIL_SUBJECT } from "@/lib/tamil-papers";
import { pageOwner } from "@/lib/tamil-textbooks";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex",
};

export async function GET(_request: Request, { params }: { params: Promise<{ book: string; page: string }> }) {
  const { book, page } = await params;
  const section = /^[1-9]\d{0,2}$/.test(page) && pageOwner(book, Number(page));
  const subject = getSubject(TAMIL_SUBJECT);
  if (!section || !subject) return new Response(null, { status: 404, headers });
  const chapter = getChapterSummary(TAMIL_SUBJECT, section.grade, section.chapter);
  const viewer = await getViewer();
  if (!chapter || !canSeeSubject(viewer, subject) || !isChapterOpen(chapter, await subjectAccess(viewer, TAMIL_SUBJECT))) {
    return new Response(null, { status: 403, headers });
  }

  const file = path.join(process.cwd(), "content", "tamil-ol", "textbooks", section.book, `${Number(page)}.webp`);
  const bytes = await readFile(file);
  return new Response(new Uint8Array(bytes), { headers: { ...headers, "Content-Type": "image/webp" } });
}
