import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { FormulaList } from "@/components/FormulaList";
import { LockedPanel } from "@/components/LockedPanel";
import { chapterHref } from "@/lib/catalog";
import { resolveChapter, type ChapterParams } from "@/lib/chapter";
import { canonicalUrl, chapterSeo } from "@/lib/seo";

export async function generateMetadata({ params }: { params: ChapterParams }) {
  const { subjectId, grade, chapter } = await params;
  const seo = chapterSeo(subjectId, Number(grade), Number(chapter), "/formulas");
  if (!seo) return { title: "O/L Formula Bank" };
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: canonicalUrl(seo.path), languages: seo.languages },
    openGraph: { type: "article", siteName: "StudyBuddy", title: seo.title, description: seo.description, url: canonicalUrl(seo.path), images: ["/logo.jpg"] },
  };
}

export default async function FormulasPage({ params }: { params: ChapterParams }) {
  const { subject, summary: c, viewer, open, content, pathway } = await resolveChapter(params, true);
  if (!subject.formulas || !c.counts.formulas) redirect(chapterHref(subject.id, c.grade, c.number));
  if (!open || !content) return <LockedPanel chapter={c} viewer={viewer} />;
  if (!content.maths || !pathway) redirect(chapterHref(subject.id, c.grade, c.number));

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted max-w-[760px]">
        Learn these before the exam: each one shows what the letters mean, when to use it, a quick example and the mistake students most often make.
      </p>
      <FormulaList entries={content.maths.formulas} pathway={pathway.id} />
      <div className="flex flex-wrap gap-3 pt-2">
        <Link href={`/subjects/${subject.id}/formulas?grade=${c.grade}`} className="btn btn-ghost">
          All Grade {c.grade} formulas
        </Link>
        <Link href={`/subjects/${subject.id}?grade=${c.grade}`} className="btn btn-gold">
          Back to chapters <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
