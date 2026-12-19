import { LockedPanel } from "@/components/LockedPanel";
import { Markdown, slugify } from "@/components/Markdown";
import { MathsNotes, conceptId } from "@/components/MathsNotes";
import { NoteReader } from "@/components/NoteReader";
import { PaperLinks } from "@/components/tamil/PaperMenu";
import { TamilLesson, lessonHeadings } from "@/components/tamil/TamilLesson";
import { EnglishLesson, lessonHeadings as englishHeadings } from "@/components/english/EnglishLesson";
import { WritingModule, moduleHeadings } from "@/components/english/WritingModule";
import { TAMIL_SUBJECT } from "@/lib/tamil-papers";
import { chapterHref } from "@/lib/catalog";
import { resolveChapter, type ChapterParams } from "@/lib/chapter";
import { canonicalUrl, chapterSeo } from "@/lib/seo";
import { ArrowDown } from "lucide-react";

const tamilShortcuts = new Map([
  ["முக்கிய பகுதிகள்", "பாடப் பகுதிகள்"],
  ["சரியானதும் தவறானதும்", "பிழை திருத்தம்"],
  ["முக்கிய சொற்கள்", "சொற்பொருள்"],
  ["நீங்களே முயலுங்கள்", "சுய பயிற்சி"],
  ["அமைப்பு", "எழுத்துத் திட்டம்"],
  ["எழுத்துப் பயிற்சிகள்", "எழுத்துப் பயிற்சி"],
  ["எழுதிப் பழகுங்கள் — மாதிரி விடைகளுடன்", "மாதிரி விடைகள்"],
]);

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

  // English: an interactive lesson (a textbook unit) or a Writing Skills module.
  if (content.english?.lesson) {
    return (
      <NoteReader itemId={c.id} headings={englishHeadings(content.english.lesson)} done={steps[0]} nextHref={chapterHref(subject.id, c.grade, c.number, "flashcards")}>
        <EnglishLesson lesson={content.english.lesson} chapterId={c.id} />
      </NoteReader>
    );
  }
  if (content.english?.writing) {
    return (
      <NoteReader itemId={c.id} headings={moduleHeadings(content.english.writing)} done={steps[0]} nextHref={chapterHref(subject.id, c.grade, c.number, "flashcards")}>
        <WritingModule module={content.english.writing} />
      </NoteReader>
    );
  }

  // Tamil: a structured, visual lesson (Grammar, Literature, Writing).
  if (content.tamil) {
    return (
      <NoteReader itemId={c.id} headings={lessonHeadings(content.tamil, notes.verses)} done={steps[0]} nextHref={chapterHref(subject.id, c.grade, c.number, "flashcards")}>
        <PaperLinks chapter={c} />
        <TamilLesson lesson={content.tamil} verses={notes.verses} />
      </NoteReader>
    );
  }

  // The "what you'll learn" list is already on the overview page.
  const body = notes.body.replace(/^##\s*🎯[\s\S]*?(?=\n---|\n## )/m, "").replace(/^\s*---\s*/, "");
  const headings = notes.headings.filter((h) => !h.text.startsWith("🎯")).map((h) => ({ ...h, id: slugify(h.text) }));
  const practice = notes.studyBody ? headings.filter((h) => h.depth === 2 && tamilShortcuts.has(h.text)) : [];

  return (
    <NoteReader itemId={c.id} headings={headings} done={steps[0]} nextHref={chapterHref(subject.id, c.grade, c.number, "flashcards")}>
      {subject.id === TAMIL_SUBJECT && <PaperLinks chapter={c} />}
      {practice.length > 0 && (
        <nav lang="ta" aria-label="பயிற்சிகளுக்குச் செல்ல" className="mx-auto mb-5 flex max-w-[42em] flex-wrap gap-2">
          {practice.map(({ text, id }) => (
            <a key={id} href={`#${id}`} className="inline-flex items-center gap-1 rounded-xl border border-line-strong bg-card-2 px-3 py-2.5 text-sm font-semibold text-lilac hover:border-current">
              <ArrowDown size={14} aria-hidden />{tamilShortcuts.get(text)}
            </a>
          ))}
        </nav>
      )}
      <Markdown key={c.id}>{notes.studyBody ?? body}</Markdown>
    </NoteReader>
  );
}
