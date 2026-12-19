import { LockedPanel } from "@/components/LockedPanel";
import { MathsQuizRunner } from "@/components/MathsQuizRunner";
import { QuizRunner } from "@/components/QuizRunner";
import { EnglishQuiz } from "@/components/english/EnglishQuiz";
import { chapterHref, formulaNames, hasPastPapers } from "@/lib/catalog";
import { resolveChapter, type ChapterParams } from "@/lib/chapter";
import { canonicalUrl, chapterSeo } from "@/lib/seo";

const DIFFICULTY: Record<string, string> = { Easy: "Easy", Medium: "Medium", Hard: "Hard" };

export async function generateMetadata({ params }: { params: ChapterParams }) {
  const { subjectId, grade, chapter } = await params;
  const seo = chapterSeo(subjectId, Number(grade), Number(chapter), "/quiz");
  if (!seo) return { title: "O/L Quiz" };
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: canonicalUrl(seo.path), languages: seo.languages },
    openGraph: { type: "article", siteName: "StudyBuddy", title: seo.title, description: seo.description, url: canonicalUrl(seo.path), images: ["/studybuddy-logo.jpg"] },
  };
}

export default async function QuizPage({ params }: { params: ChapterParams }) {
  const { subject, summary: c, viewer, open, content, steps, pathway } = await resolveChapter(params, true);
  if (!open || !content) return <LockedPanel chapter={c} viewer={viewer} />;
  // English: every level and question type, marked with the shared checker.
  if (content.english) {
    return (
      <EnglishQuiz
        questions={content.english.quiz}
        itemId={c.id}
        done={steps[2]}
        nextHref={chapterHref(subject.id, c.grade, c.number, hasPastPapers(c) ? "past-papers" : "notes")}
        nextLabel={hasPastPapers(c) ? "Next: Past papers" : "Back to the notes"}
      />
    );
  }
  // Mathematics: the pathway's questions, easy → advanced.
  if (content.maths && pathway) {
    const questions = (content.maths.quizOrder[pathway.id] ?? []).map((i) => ({ ...content.maths!.quiz[i], index: i })).filter((q) => q.question);
    return (
      <MathsQuizRunner
        key={pathway.id}
        itemId={c.id}
        done={steps[2]}
        nextHref={chapterHref(subject.id, c.grade, c.number, hasPastPapers(c) ? "past-papers" : "formulas")}
        nextLabel={hasPastPapers(c) ? "Next: Past papers" : `Next: ${formulaNames(subject).label}`}
        questions={questions}
      />
    );
  }
  return (
    <QuizRunner
      kind="quiz"
      itemId={c.id}
      done={steps[2]}
      nextHref={chapterHref(subject.id, c.grade, c.number, "past-papers")}
      nextLabel="Next: Past papers"
      questions={content.quiz.map((q) => ({ ...q, meta: [DIFFICULTY[q.difficulty] ?? q.difficulty] }))}
    />
  );
}
