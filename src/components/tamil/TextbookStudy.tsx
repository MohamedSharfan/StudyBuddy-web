import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { Markdown } from "@/components/Markdown";
import Link from "@/components/ui/Link";
import { chapterHref, getChapterSummary } from "@/lib/catalog";
import { loadChapter } from "@/lib/content";
import { isChapterOpen } from "@/lib/progress";
import type { Access } from "@/lib/session";
import { paperBase, paperQuestions, TAMIL_SUBJECT } from "@/lib/tamil-papers";
import { paperUnits } from "@/lib/tamil-paper-notes";
import { bookNames, studyTasks, type TextbookSection } from "@/lib/tamil-textbooks";
import { TextbookContents } from "./TextbookContents";
import { TextbookPages } from "./TextbookPages";
import { VerseStudy } from "./VerseStudy";

function linkReferences(text: string) {
  return text.replace(/\b(GR|WS|G10-CH|G11-CH)(\d{2})\b/g, (code, prefix: string, digits: string) => {
    const grade = prefix === "GR" ? 20 : prefix === "WS" ? 21 : Number(prefix.slice(1, 3));
    const lesson = getChapterSummary(TAMIL_SUBJECT, grade, Number(digits));
    if (!lesson) return code;
    return `[${lesson.title}](${chapterHref(TAMIL_SUBJECT, grade, lesson.number, "notes")})`;
  });
}

function entry(s: TextbookSection) {
  const chapter = getChapterSummary(TAMIL_SUBJECT, s.grade, s.chapter)!;
  return {
    book: s.book, id: s.id, chapter: chapter.title, title: s.title || chapter.title,
    pages: s.start === s.end ? String(s.start) : `${s.start}–${s.end}`,
    href: `${paperBase}/${s.paper}?section=${s.id}#study`,
  };
}

// One section per request. A language chapter can contain grammar, writing
// and reading exercises belonging to different papers. Literary works stay intact.
export async function TextbookStudy({ sections, selected, access }: {
  sections: TextbookSection[]; selected: TextbookSection; access: Access;
}) {
  const entries = sections.map(entry);
  const index = sections.indexOf(selected);
  const current = entries[index];
  const prev = entries[index - 1];
  const next = entries[index + 1];
  const { grade, chapter, book, start, end, paper, topic } = selected;
  const content = await loadChapter(TAMIL_SUBJECT, grade, chapter);
  if (!content?.notes) notFound();
  const notes = content.notes;
  const literature = book === "anthology";
  const passages = selected.sections.map((n) => {
    const text = notes.textbook?.[n - 1];
    if (!text) notFound();
    // Preserve the lesson text while removing its old position in the mixed chapter.
    const passage = text.replace(/^## (?:\d+\. )?([^\n]+)/, (_, heading: string) => {
      const title = heading.replace(/\s*\((?:(?:WS|GR)\d\d[, ]*)+\)/g, "");
      return title === current.title ? "" : "## " + title;
    }).trim();
    return linkReferences(passage);
  });
  const body = literature ? notes.studyBody : passages.join("\n\n");
  if (!body) notFound();

  const related = [
    ...selected.grammar.map((n) => getChapterSummary(TAMIL_SUBJECT, 20, n)),
    ...selected.writing.map((n) => getChapterSummary(TAMIL_SUBJECT, 21, n)),
  ].filter((c) => c && isChapterOpen(c, access));
  const practice = paperUnits[paper].filter((unit) =>
    literature ? paperQuestions(paper, [content], unit).length > 0 : unit.id === topic);
  return (
    <div id="study" className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)] scroll-mt-32">
      <TextbookContents entries={entries} current={current.id} />
      <article className="glass min-w-0 p-4 sm:p-7" key={current.id}>
        <div className="flex items-center justify-between flex-wrap gap-2 text-sm font-bold text-lilac">
          <span>{bookNames[book]} · பக். {current.pages}</span>
          <span className="text-muted tabular-nums">{index + 1} / {entries.length}</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold display mt-2">{current.title}</h2>
        {!literature && <p className="mt-1 text-sm text-muted leading-7">பாடம் {chapter} · {current.chapter}</p>}
        <TextbookPages key={current.id} book={book} start={start} end={end} />
        <div className="mb-5 border-l-2 border-gold pl-4">
          <p className="font-bold text-gold">{literature ? "இலக்கியப் பயிற்சி" : practice[0].title}</p>
          <p className="mt-1">{studyTasks[topic]}</p>
        </div>
        {notes.verses && <VerseStudy verses={notes.verses} />}
        <Markdown className="[&>h2:first-child]:!mt-0">{body}</Markdown>
        <div className="mt-7 pt-5 border-t border-line-strong">
          <h3 className="text-lg font-bold mb-3">தொடர்ந்து பயில</h3>
          {!literature && (
            <div className="grid gap-1">
              {[{ grade, number: chapter, title: current.chapter }, ...related].map((c) => c && (
                <Link key={c.grade + "-" + c.number} href={chapterHref(TAMIL_SUBJECT, c.grade, c.number, "notes")}
                  className="flex items-start gap-2 py-2 text-lilac font-semibold leading-7 hover:text-white">
                  <BookOpen className="shrink-0 mt-1" size={17} />
                  {c.grade === 20 ? "இலக்கணம்" : c.grade === 21 ? "எழுத்துத் திறன்" : "முழுப் பாடம்"} · {c.title}
                </Link>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2 mt-3">
            {practice.map((u) => {
              const skill = related.find((c) => c && u.lessons?.[c.grade]?.includes(c.number));
              return <Link key={u.id} href={`${paperBase}/${paper}?topic=${u.id}&lesson=${skill?.id ?? content.id}#study`}
                className="inline-flex items-center gap-2 rounded-xl bg-electric text-white font-bold text-sm leading-6 px-3 py-2.5 hover:bg-royal">
                {literature ? u.label : "பயிற்சி"} · {u.title}<ArrowRight size={16} className="shrink-0" />
              </Link>;
            })}
          </div>
        </div>
        <nav aria-label="பாடநூலைத் தொடர்க" className="mt-6 pt-4 border-t border-line-strong grid sm:grid-cols-2 gap-3 text-sm leading-7">
          {prev && <Link className="block py-2" href={prev.href}><span className="flex gap-2 items-center font-bold text-lilac"><ArrowLeft size={16} />முந்தைய பகுதி</span>{prev.title}</Link>}
          {next && <Link className="block py-2 sm:text-right sm:col-start-2" href={next.href}><span className="flex gap-2 items-center sm:justify-end font-bold text-gold">அடுத்த பகுதி<ArrowRight size={16} /></span>{next.title}</Link>}
        </nav>
      </article>
    </div>
  );
}
