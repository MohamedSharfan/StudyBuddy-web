import Link from "@/components/ui/Link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeft, Lock } from "lucide-react";
import { FormulaList } from "@/components/FormulaList";
import { RevisionBank } from "@/components/RevisionBank";
import { PathwaySwitch } from "@/components/PathwaySwitch";
import { chapterHref, formulaNames, getSubject } from "@/lib/catalog";
import { loadChapter } from "@/lib/content";
import { getPathway } from "@/lib/prefs";
import { isChapterOpen } from "@/lib/progress";
import { canonicalUrl } from "@/lib/seo";
import { canSeeSubject, getViewer, subjectAccess } from "@/lib/session";

type Params = Promise<{ subjectId: string }>;
type Search = Promise<{ grade?: string }>;

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: Search }) {
  const s = getSubject((await params).subjectId);
  if (!s?.formulas) return { title: "Revision" };
  const grade = Number((await searchParams).grade) === 11 ? 11 : 10;
  const { label } = formulaNames(s);
  const revision = s.formulaLabel !== undefined;
  const title = `O/L ${s.name} ${label.replace(/\b\w/g, (x) => x.toUpperCase())} Grade ${grade} · ${s.medium} Medium`;
  const description = revision
    ? `Every O/L ${s.name} Grade ${grade} formula, equation, definition, unit, test and diagram in one place, chapter by chapter, with the common mistakes.`
    : `Every O/L ${s.name} Grade ${grade} formula, rule and theorem in one place, chapter by chapter, with what each letter means, when to use it, an example and the common mistake.`;
  const path = `/subjects/${s.id}/formulas?grade=${grade}`;
  return {
    title,
    description,
    alternates: { canonical: canonicalUrl(path) },
    openGraph: { type: "website", siteName: "StudyBuddy", title, description, url: canonicalUrl(path), images: ["/studybuddy-logo.jpg"] },
  };
}

/** Mathematics formula bank for one grade: every chapter's formulas on one page, for revision. */
export default async function FormulaBank({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { subjectId } = await params;
  const subject = getSubject(subjectId);
  if (!subject?.formulas) notFound();
  const viewer = await getViewer();
  if (!canSeeSubject(viewer, subject)) redirect("/subjects");
  const grades = subject.grades.map((g) => g.grade);
  const requested = Number((await searchParams).grade);
  const grade = grades.includes(requested) ? requested : grades[0];
  const pathway = await getPathway(subject);
  const names = formulaNames(subject);
  const access = await subjectAccess(viewer, subject.id);
  const chapters = subject.grades.find((g) => g.grade === grade)?.chapters.filter((c) => (c.counts.formulas ?? 0) > 0) ?? [];
  const loaded = await Promise.all(
    chapters.map(async (c) => ({ c, open: isChapterOpen(c, access), content: isChapterOpen(c, access) ? await loadChapter(subject.id, c.grade, c.number) : null })),
  );

  return (
    <div className="space-y-6 maths-subject" lang={subject.lang}>
      <Link href={`/subjects/${subject.id}?grade=${grade}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-white font-semibold">
        <ChevronLeft size={16} /> {subject.name} · Grade {grade}
      </Link>
      <div>
        <p className="eyebrow">
          {subject.level} · Grade {grade} · {subject.medium} medium
        </p>
        <h1 className="display text-3xl font-bold mt-1">
          {subject.name} {names.label.toLowerCase()}
        </h1>
        <p className="text-muted mt-2 max-w-[760px]">
          {subject.formulaLabel
            ? `Every formula, equation, definition, unit, test and diagram of Grade ${grade}, chapter by chapter. Revise them here before a test.`
            : `Every formula, rule and theorem of Grade ${grade}, chapter by chapter. Revise them here before a test.`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="grid grid-cols-2 gap-2 w-full sm:w-72" role="tablist" aria-label="Grade">
          {grades.map((g) => (
            <Link
              key={g}
              href={`/subjects/${subject.id}/formulas?grade=${g}`}
              role="tab"
              aria-selected={g === grade}
              className={`text-center py-2.5 rounded-xl font-bold border ${g === grade ? "bg-electric border-electric text-white" : "border-line text-muted hover:text-white"}`}
            >
              Grade {g}
            </Link>
          ))}
        </div>
        {pathway && subject.pathways && subject.pathways.length > 1 && <PathwaySwitch pathways={subject.pathways} current={pathway.id} />}
      </div>

      {/* Jump to a chapter: one swipeable row on phones and tablets, a tidy grid on computers. */}
      <nav className="fb-jump glass p-3 sm:p-4" aria-label="Chapters">
        <p className="eyebrow mb-2 px-1">Jump to a chapter</p>
        <div className="fb-jump-list">
          {chapters.map((c) => (
            <a key={c.id} href={`#chapter-${c.number}`} className="fb-jump-item" title={c.title}>
              <span className="fb-jump-num">{c.number}</span>
              <span className="fb-jump-title">{c.title}</span>
            </a>
          ))}
        </div>
      </nav>

      {loaded.map(({ c, open, content }) => (
        <section key={c.id} id={`chapter-${c.number}`} className="scroll-mt-20 sm:scroll-mt-24 space-y-3">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-2">
            <h2 className="display text-lg sm:text-xl font-bold flex items-center gap-2.5 min-w-0">
              <span className="fb-jump-num !w-8 !h-8 !text-sm flex-none" aria-hidden>
                {c.number}
              </span>
              <span className="min-w-0">
                <span className="sr-only">Chapter {c.number}: </span>
                {c.title}
              </span>
            </h2>
            <Link href={chapterHref(subject.id, c.grade, c.number)} className="flex-none text-xs sm:text-sm font-semibold text-lilac hover:text-white whitespace-nowrap">
              Open chapter →
            </Link>
          </div>
          {open && content?.maths?.revision ? (
            <RevisionBank sections={content.maths.revision} />
          ) : open && content?.maths && pathway ? (
            <FormulaList entries={content.maths.formulas} pathway={pathway.id} />
          ) : (
            <p className="glass p-4 text-sm text-muted flex items-center gap-2">
              <Lock size={15} className="text-gold" /> Unlock the subject to see this chapter&apos;s {names.tab.toLowerCase()}.
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
