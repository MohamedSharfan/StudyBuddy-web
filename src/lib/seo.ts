import { catalog, getChapterSummary, getSubject, gradeName } from "@/lib/catalog";

/** Use the working apex host as canonical; the www hostname currently redirects here. */
export const SITE_URL = "https://studybuddy.com.lk";

export function canonicalUrl(path: string) {
  return new URL(path, SITE_URL).toString();
}

function languageAlternates(subjectId: string, grade: number, suffix: string) {
  const subject = getSubject(subjectId);
  if (!subject) return {};
  const siblings = catalog.subjects.filter((s) => s.name === subject.name && s.level === subject.level);
  const languages: Record<string, string> = {};
  for (const sibling of siblings) {
    const locale = sibling.lang === "ta" ? "ta-LK" : sibling.lang === "en" ? "en-LK" : null;
    if (locale) languages[locale] = canonicalUrl(`${suffix.replace("{subjectId}", sibling.id).replace("{grade}", String(grade))}`);
  }
  return languages;
}

export function subjectSeo(subjectId: string, grade: number) {
  const subject = getSubject(subjectId);
  if (!subject) return null;
  const availableGrade = subject.grades.some((g) => g.grade === grade) ? grade : subject.grades[0]?.grade ?? 10;
  const path = `/subjects/${subjectId}?grade=${availableGrade}`;
  const where = gradeName(subject, availableGrade);
  const title = `O/L ${subject.name} ${where} · ${subject.medium} Medium`;
  const description = `Study Sri Lankan O/L ${subject.name} ${where} in ${subject.medium}. Free chapter-wise notes, flashcards, quizzes${subject.grades.some((g) => g.chapters.some((c) => c.counts.mcq + c.counts.structured)) ? " and past-paper questions" : ""}${subject.maps ? ", plus map-marking practice" : ""}${subject.pictures ? " and picture questions" : ""}${subject.formulas ? `, plus a ${(subject.formulaLabel ?? "formula bank").toLowerCase()}` : ""}.`;
  return {
    title,
    description: subject.freeChapters === 0
      ? `Study Sri Lankan O/L ${subject.name} ${where} with StudyBuddy Premium. Get chapter notes, flashcards, quizzes and past-paper practice.`
      : description,
    path,
    languages: languageAlternates(subjectId, availableGrade, "/subjects/{subjectId}?grade={grade}"),
  };
}

export function chapterSeo(subjectId: string, grade: number, chapter: number, suffix = "") {
  const subject = getSubject(subjectId);
  const summary = getChapterSummary(subjectId, grade, chapter);
  if (!subject || !summary) return null;
  const path = `/learn/${subjectId}/${grade}/${chapter}${suffix}`;
  const lang = subject.medium === "Tamil" ? "Tamil" : "English";
  const s = `O/L ${subject.name}`;
  // "Grade 10, Chapter 3", or "Grammar, Topic 3" in a section (Tamil).
  const sec = subject.grades.find((g) => g.grade === grade)?.section;
  const at = sec ? `${sec.name}, ${sec.unit} ${chapter}` : `Grade ${grade}, ${subject.unitName ?? "Chapter"} ${chapter}`;
  const title = suffix === "/past-papers"
    ? `${s} Past Papers ${at} · ${lang}`
    : suffix === "/notes"
      ? `${s} Notes ${at} · ${lang}`
      : suffix === "/quiz"
        ? `${s} Quiz ${at} · ${lang}`
        : suffix === "/flashcards"
          ? `${s} Flashcards ${at} · ${lang}`
          : suffix === "/map"
            ? `${s} Map Practice ${at} · ${lang}`
            : suffix === "/pictures"
              ? `${s} Picture Questions ${at} · ${lang}`
              : suffix === "/formulas"
                ? `${s} ${subject.formulaTab === "Revision" ? "Revision" : "Formulas"} ${at}: ${summary.title}`
                : `${s} ${at}: ${summary.title}`;
  const section = suffix === "/past-papers"
    ? `Practice chapter-wise MCQs and structured questions from Sri Lankan ${s} past papers (2016–2025).`
    : suffix === "/notes"
      ? `Read chapter-wise ${lang} medium notes for Sri Lankan ${s}.`
      : suffix === "/quiz"
        ? `Test your knowledge with a free chapter-wise ${lang} medium ${s} quiz.`
        : suffix === "/flashcards"
          ? `Revise ${s} ${at} with free ${lang} medium flashcards.`
          : suffix === "/map"
            ? `Practise marking the places of ${s} ${at} on an interactive map.`
            : suffix === "/pictures"
              ? `Learn the textbook pictures of ${s} ${at} and practise the past-paper picture questions.`
              : suffix === "/formulas"
                ? subject.formulaTab === "Revision"
                  ? `The formulae, equations, definitions, units and diagrams of ${s} ${at} (${summary.title}), with common mistakes.`
                  : `Every formula and rule of ${s} ${at} (${summary.title}) with examples and common mistakes.`
                : `Free ${s} ${lang} medium study resources for ${at}: ${summary.title}.`;
  return {
    title,
    description: subject.freeChapters === 0
      ? `Study ${s} ${at} with StudyBuddy Premium. Explore ${summary.title} with notes, flashcards and practice questions.`
      : `${section} StudyBuddy has free notes, flashcards, quizzes and past-paper practice for Grade 10 and 11 students.`,
    path,
    languages: languageAlternates(subjectId, grade, `/learn/{subjectId}/{grade}/${chapter}${suffix}`),
  };
}
