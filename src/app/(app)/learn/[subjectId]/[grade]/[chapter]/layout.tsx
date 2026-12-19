import Link from "@/components/ui/Link";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { AskTeacher } from "@/components/AskTeacher";
import { DoorTabs } from "@/components/DoorTabs";
import { chapterHref, chapterLabel, countsFor, formulaNames, gradeName, hasPastPapers } from "@/lib/catalog";
import { PathwaySwitch } from "@/components/PathwaySwitch";
import { mapSetsForChapter } from "@/lib/maps/sets";
import { resolveChapter, type ChapterParams } from "@/lib/chapter";
import { isFreeChapter } from "@/lib/progress";
import { canonicalUrl, chapterSeo } from "@/lib/seo";

export async function generateMetadata({ params }: { params: ChapterParams }) {
  const { subjectId, grade, chapter } = await params;
  const seo = chapterSeo(subjectId, Number(grade), Number(chapter));
  if (!seo) return { title: "Chapter" };
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: canonicalUrl(seo.path), languages: seo.languages },
    openGraph: { type: "article", siteName: "StudyBuddy", title: seo.title, description: seo.description, url: canonicalUrl(seo.path), images: ["/studybuddy-logo.jpg"] },
  };
}

export default async function ChapterLayout({ params, children }: { params: ChapterParams; children: React.ReactNode }) {
  const { subject, summary: c, viewer, access, open, steps, pathway } = await resolveChapter(params);
  const tracked = access.premium && Boolean(viewer);
  const grade = subject.grades.find((g) => g.grade === c.grade)!;
  const idx = grade.chapters.findIndex((x) => x.number === c.number);
  const prev = grade.chapters[idx - 1];
  const nextC = grade.chapters[idx + 1];
  const base = chapterHref(subject.id, c.grade, c.number);
  const doneCount = steps.filter(Boolean).length;
  const papers = hasPastPapers(c);
  const map = Boolean(subject.maps) && mapSetsForChapter(c.grade, c.number).length > 0;
  const pictures = Boolean(subject.pictures) && (c.counts.pictures ?? 0) + (c.counts.paperPictures ?? 0) > 0;
  const n = countsFor(c, pathway?.id);
  const formulas = Boolean(subject.formulas) && !subject.revisionIncludesBank && (n.formulas ?? 0) > 0;

  return (
    <div lang={subject.lang} className={pathway ? "chapter-content maths-subject" : "chapter-content"}>
      <div className="flex items-center justify-between gap-3 text-sm">
        <Link href={`/subjects/${subject.id}?grade=${c.grade}`} className="flex items-center gap-1 text-muted hover:text-white font-semibold">
          <ChevronLeft size={16} /> {subject.name} · {gradeName(subject, c.grade)}
        </Link>
        <div className="flex gap-1">
          {prev && (
            <Link href={chapterHref(subject.id, c.grade, prev.number)} className="chip hover:!text-white" aria-label="Previous chapter">
              <ChevronLeft size={14} /> {prev.number}
            </Link>
          )}
          {nextC && (
            <Link href={chapterHref(subject.id, c.grade, nextC.number)} className="chip hover:!text-white" aria-label="Next chapter">
              {nextC.number} <ChevronRight size={14} />
            </Link>
          )}
        </div>
      </div>

      <header className="mt-3 sm:mt-4">
        <p className="eyebrow">
          {chapterLabel(subject, c)} {isFreeChapter(c, access) && <span className="text-gold">· Free</span>}
          {!open && (
            <span className="text-gold">
              {" "}
              · <Lock size={11} className="inline -mt-0.5" /> Locked
            </span>
          )}
        </p>
        <h1 className="display text-[1.4rem] sm:text-[1.75rem] font-bold leading-snug mt-1">
          {c.title}
        </h1>
        <p className="text-[13px] sm:text-sm text-muted mt-1">
          {tracked && `${doneCount}/4 steps done · `}
          {n.minutes} min read · {n.quiz} quiz
          {papers && ` · ${c.counts.mcq + c.counts.structured} past-paper questions`}
          {formulas && (subject.formulaLabel ? ` · ${n.formulas} revision items` : ` · ${n.formulas} formulas`)}
          {pictures && ` · ${c.counts.pictures} pictures`}
          {map && " · map practice"}
        </p>
        {pathway && subject.pathways && subject.pathways.length > 1 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted">Pathway</span>
            <PathwaySwitch pathways={subject.pathways} current={pathway.id} />
          </div>
        )}
      </header>

      <div className="mt-3 mb-5 sm:mt-4 sm:mb-6 border-b border-line">
        <DoorTabs base={base} steps={steps} pastPapers={papers} map={map} pictures={pictures} formulas={formulas} formulasLabel={formulaNames(subject).tab} revision={Boolean(subject.quickRevision)} />
      </div>
      {children}
      <div className="mt-8">
        <AskTeacher context={`${subject.name} (${subject.medium} medium), ${chapterLabel(subject, c)}: ${c.title}`} />
      </div>
    </div>
  );
}
