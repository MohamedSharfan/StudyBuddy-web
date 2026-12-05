import { LockedPanel } from "@/components/LockedPanel";
import { Markdown, slugify } from "@/components/Markdown";
import { MathsNotes, conceptId } from "@/components/MathsNotes";
import { NoteReader } from "@/components/NoteReader";
import { chapterHref } from "@/lib/catalog";
import { resolveChapter, type ChapterParams } from "@/lib/chapter";
import { canonicalUrl, chapterSeo } from "@/lib/seo";

export async function generateMetadata({ params }: { params: ChapterParams }) {
  const { subjectId, grade, chapter } = await params;
  const seo = chapterSeo(subjectId, Number(grade), Number(chapter), "/notes");
  if (!seo) return { title: "O/L Notes" };
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: canonicalUrl(seo.path), languages: seo.languages },
    openGraph: { type: "article", siteName: "StudyBuddy", title: seo.title, description: seo.description, url: canonicalUrl(seo.path), images: ["/studybuddy-logo.jpg"] },
  };
}

export default async function NotesPage({ params }: { params: ChapterParams }) {
  const { subject, summary: c, viewer, open, content, steps, pathway } = await resolveChapter(params, true);
  if (!open || !content) return <LockedPanel chapter={c} viewer={viewer} />;

  // Mathematics: structured notes for the student's pathway.
  if (content.maths && pathway) {
    const notes = content.maths.notes[pathway.id];
    if (!notes) return <p className="text-muted">Notes for this chapter are coming soon.</p>;
    const headings = [
      ...(notes.before?.length ? [{ depth: 2, text: "Before you begin", id: "before-you-begin" }] : []),
      ...notes.concepts.map((k, i) => ({ depth: 2, text: `${k.number ?? `${c.number}.${i + 1}`} ${k.title}`, id: conceptId(k.title) })),
      ...(notes.summary ? [{ depth: 2, text: "Chapter summary", id: "chapter-summary" }] : []),
    ];
    return (
      <NoteReader itemId={c.id} headings={headings} done={steps[0]} nextHref={chapterHref(subject.id, c.grade, c.number, "flashcards")}>
        <MathsNotes notes={notes} chapter={c.number} />
      </NoteReader>
    );
  }

  const notes = content.notes;
  if (!notes) return <p className="text-muted">Notes for this chapter are coming soon.</p>;

  // The "what you'll learn" list is already on the overview page.
  const body = notes.body.replace(/^##\s*🎯[\s\S]*?(?=\n---|\n## )/m, "").replace(/^\s*---\s*/, "");
  const headings = notes.headings.filter((h) => !h.text.startsWith("🎯")).map((h) => ({ ...h, id: slugify(h.text) }));

  return (
    <NoteReader itemId={c.id} headings={headings} done={steps[0]} nextHref={chapterHref(subject.id, c.grade, c.number, "flashcards")}>
      <Markdown>{body}</Markdown>
    </NoteReader>
  );
}
