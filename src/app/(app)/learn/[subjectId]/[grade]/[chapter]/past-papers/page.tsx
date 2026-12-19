import { ExamRadar } from "@/components/ExamRadar";
import { ExamVault } from "@/components/ExamVault";
import { LockedPanel } from "@/components/LockedPanel";
import { MathsPaperVault } from "@/components/MathsPaperVault";
import { SciencePapers } from "@/components/SciencePapers";
import { Markdown } from "@/components/Markdown";
import { EnglishPapers, PaperLegend } from "@/components/english/EnglishPapers";
import Link from "@/components/ui/Link";
import { redirect } from "next/navigation";
import { chapterHref, chapterLabel, formulaNames, getChapterSummary, hasPastPapers } from "@/lib/catalog";
import { resolveChapter, type ChapterParams } from "@/lib/chapter";
import { canonicalUrl, chapterSeo } from "@/lib/seo";

export async function generateMetadata({ params }: { params: ChapterParams }) {
  const { subjectId, grade, chapter } = await params;
  const seo = chapterSeo(subjectId, Number(grade), Number(chapter), "/past-papers");
  if (!seo) return { title: "O/L Past Papers" };
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: canonicalUrl(seo.path), languages: seo.languages },
    openGraph: { type: "article", siteName: "StudyBuddy", title: seo.title, description: seo.description, url: canonicalUrl(seo.path), images: ["/studybuddy-logo.jpg"] },
  };
}

export default async function PastPapersPage({ params }: { params: ChapterParams }) {
  const { subject, summary: c, viewer, open, content, steps, pathway } = await resolveChapter(params, true);
  if (!hasPastPapers(c)) redirect(chapterHref(subject.id, c.grade, c.number));
  if (!open || !content) return <LockedPanel chapter={c} viewer={viewer} />;

  // English: the official tests on this unit's skills (or this module's writing format), with the scheme's answers.
  if (content.english) {
    const en = content.english;
    return (
      <div className="space-y-6">
        <div className="grid lg:grid-cols-[1fr_360px] gap-5 items-start">
          <div className="glass p-5 sm:p-6">
            <h2 className="display text-xl font-bold">O/L English {chapterLabel(subject, c)} past-paper questions</h2>
            <p className="text-sm text-muted mt-2">
              {subject.pastPaperNote}{" "}
              {en.paperItems.length
                ? "Try each test first, then check your answers. Mark all your answers at the end: 80% completes this step."
                : "Plan and write your answer, then compare it with the model answer and the marking criteria."}
            </p>
            <div className="mt-3">
              <PaperLegend />
            </div>
            <Link href={`/subjects/${subject.id}/papers`} className="inline-flex mt-3 text-sm font-bold text-gold hover:underline">
              All papers by year and by skill
            </Link>
          </div>
          <ExamRadar years={c.years} compact />
        </div>
        <EnglishPapers
          papers={en.papers}
          scored={en.paperItems.length}
          itemId={c.id}
          done={steps[3]}
          nextHref={`/subjects/${subject.id}?grade=${c.grade}`}
          nextLabel="Back to the chapters"
        />
      </div>
    );
  }

  if (content.maths && pathway) {
    const papers = content.maths.papers;
    const also = papers.map((q) =>
      q.also
        .map((a) => ({ a, s: getChapterSummary(subject.id, a.grade, a.number) }))
        .filter(({ s }) => s)
        .map(({ a, s }) => ({ href: chapterHref(subject.id, a.grade, a.number), label: `Grade ${a.grade} · ${s!.title}` })),
    );
    const formulas = (c.counts.formulas ?? 0) > 0;
    const nextHref = formulas ? chapterHref(subject.id, c.grade, c.number, "formulas") : `/subjects/${subject.id}?grade=${c.grade}`;
    const nextLabel = formulas ? `Next: ${formulaNames(subject).label}` : "Back to chapters";
    const mcq = content.maths.paperMcq ?? [];
    return (
      <div className="space-y-6">
        <div className="grid lg:grid-cols-[1fr_360px] gap-5 items-start">
          <div className="glass p-5 sm:p-6">
            <h2 className="display text-xl font-bold">
              O/L {subject.name} {chapterLabel(subject, c)} past-paper questions
            </h2>
            <p className="text-sm text-muted mt-2">
              {subject.pastPaperNote}{" "}
              {mcq.length
                ? "Score 80% in the MCQ practice to complete this step. Try the structured questions on paper first, then check the answer."
                : `Try each question on paper first, then check the answer and the working.`}
            </p>
          </div>
          <ExamRadar years={c.years} compact />
        </div>
        {content.maths.paperMcq ? (
          <SciencePapers
            mcq={mcq}
            papers={papers}
            pathway={pathway.id}
            also={also}
            itemId={c.id}
            done={steps[3]}
            nextHref={nextHref}
            nextLabel={nextLabel}
          />
        ) : (
          <MathsPaperVault key={pathway.id} papers={papers} pathway={pathway.id} also={also} nextHref={nextHref} nextLabel={nextLabel} />
        )}
      </div>
    );
  }
  const pp = content.pastPapers;
  const pattern = [pp.pattern, pp.related ? `## ${subject.relatedHeading}\n\n${pp.related}` : ""].filter(Boolean).join("\n\n---\n\n");

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-[1fr_360px] gap-5 items-start">
        <div className="glass p-5 sm:p-6">
          <h2 className="display text-xl font-bold">
            O/L {subject.name} {chapterLabel(subject, c)} past-paper questions
          </h2>
          <p className="text-sm text-muted mt-2">
            {subject.pastPaperNote} Score 80% in the MCQ practice to complete this step.
          </p>
        </div>
        <ExamRadar years={c.years} compact />
      </div>
      <ExamVault
        mcq={pp.mcq}
        structured={pp.structured}
        itemId={c.id}
        done={steps[3]}
        nextHref={`/subjects/${subject.id}?grade=${c.grade}`}
        pattern={pattern ? <Markdown>{pattern}</Markdown> : null}
      />
    </div>
  );
}
