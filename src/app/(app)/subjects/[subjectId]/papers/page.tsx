import { notFound } from "next/navigation";
import { PaperBrowser } from "@/components/english/PaperBrowser";
import { ENGLISH_SUBJECT } from "@/lib/english";

export const metadata = { title: "O/L English past papers", robots: { index: false } };

/** English: past papers by year and by skill. (Tamil's papers are under /papers/[paper].) */
export default async function PapersPage({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = await params;
  if (subjectId !== ENGLISH_SUBJECT) notFound();
  return <PaperBrowser subjectId={subjectId} />;
}
