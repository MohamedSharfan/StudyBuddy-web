import { redirect } from "next/navigation";
import { LockedPanel } from "@/components/LockedPanel";
import { MathsRevision } from "@/components/MathsRevision";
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

/** Mathematics: one page to revise the chapter (key points, rules, formulas, common mistakes, past-paper questions). */
export default async function RevisionPage({ params }: { params: ChapterParams }) {
  const { subject, summary: c, viewer, open, content } = await resolveChapter(params, true);
  if (!subject.quickRevision || !content?.maths?.revise) redirect(chapterHref(subject.id, c.grade, c.number));
  if (!open) return <LockedPanel chapter={c} viewer={viewer} />;
  const m = content.maths;
  return (
    <MathsRevision
      revise={m.revise!}
      formulas={m.formulas}
      papers={m.papers}
      years={c.years}
      lang={subject.lang === "ta" ? "ta" : "en"}
      base={chapterHref(subject.id, c.grade, c.number)}
    />
  );
}
