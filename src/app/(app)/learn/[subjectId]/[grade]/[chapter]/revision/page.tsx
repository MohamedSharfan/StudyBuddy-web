import { redirect } from "next/navigation";
import { LockedPanel } from "@/components/LockedPanel";
import { MathsRevision } from "@/components/MathsRevision";
import { ScienceRevision } from "@/components/ScienceRevision";
import { chapterHref } from "@/lib/catalog";
import { resolveChapter, type ChapterParams } from "@/lib/chapter";
import { canonicalUrl, chapterSeo } from "@/lib/seo";

export async function generateMetadata({ params }: { params: ChapterParams }) {
  const { subjectId, grade, chapter } = await params;
  const seo = chapterSeo(subjectId, Number(grade), Number(chapter), "/revision");
  if (!seo) return { title: "O/L Revision" };
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: canonicalUrl(seo.path), languages: seo.languages },
    openGraph: { type: "article", siteName: "StudyBuddy", title: seo.title, description: seo.description, url: canonicalUrl(seo.path), images: ["/studybuddy-logo.jpg"] },
  };
}

/** Mathematics and Science: one page to revise the chapter (key points, formulae, mistakes, past-paper questions). */
export default async function RevisionPage({ params }: { params: ChapterParams }) {
  const { subject, summary: c, viewer, open, content } = await resolveChapter(params, true);
  const m = content?.maths;
  const base = chapterHref(subject.id, c.grade, c.number);
  const lang = subject.lang === "ta" ? "ta" : "en";
  if (!subject.quickRevision || !m || !(m.revise || subject.revisionIncludesBank)) redirect(base);
  if (!open) return <LockedPanel chapter={c} viewer={viewer} />;
  if (m.revise) return <MathsRevision revise={m.revise} formulas={m.formulas} papers={m.papers} years={c.years} lang={lang} base={base} />;
  return (
    <ScienceRevision notes={m.notes.all ?? null} revision={m.revision ?? []} papers={m.papers} mcq={m.paperMcq ?? []} years={c.years} lang={lang} base={base} />
  );
}
