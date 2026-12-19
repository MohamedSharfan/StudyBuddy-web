import { notFound, redirect } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import Link from "@/components/ui/Link";
import { LockedContent } from "@/components/LockedPanel";
import { PaperWorkbook } from "@/components/tamil/PaperWorkbook";
import { chapterHref, getSubject } from "@/lib/catalog";
import { loadChapter } from "@/lib/content";
import { isChapterOpen } from "@/lib/progress";
import { canSeeSubject, getViewer, subjectAccess } from "@/lib/session";
import { GRAMMAR, LITERATURE, matchesUnit, ownsQuestions, paperBase, paperQuestions, papers, paperYears, TAMIL_SUBJECT, WRITING } from "@/lib/tamil-papers";
import { paperUnits } from "@/lib/tamil-paper-notes";
import { PaperBrowser } from "@/components/english/PaperBrowser";
import { ENGLISH_SUBJECT } from "@/lib/english";

export async function generateMetadata({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = await params;
  return { title: subjectId === ENGLISH_SUBJECT ? "O/L English past papers" : "Tamil O/L · Paper revision", robots: { index: false } };
}

const sectionNames: Record<number, string> = { [GRAMMAR]: "இலக்கணம்", [LITERATURE]: "இலக்கியம்", [WRITING]: "எழுத்துத் திறன்" };

type Props = {
  params: Promise<{ subjectId: string; paper: string }>;
  searchParams: Promise<{ topic?: string; year?: string; lesson?: string }>;
};

export default async function TamilPaperPage({ params, searchParams }: Props) {
  const { subjectId, paper: key } = await params;
  // English: one year's exam, or one skill across the years.
  if (subjectId === ENGLISH_SUBJECT) return <PaperBrowser subjectId={subjectId} pick={key} />;
  const paper = papers.find((p) => p.id === key);
  const subject = getSubject(subjectId);
  if (subjectId !== TAMIL_SUBJECT || !paper || !subject) notFound();
  const viewer = await getViewer();
  if (!canSeeSubject(viewer, subject)) redirect("/subjects");
  const access = await subjectAccess(viewer, subjectId);
  const back = `/subjects/${subjectId}`;
  const { id } = paper;
  const base = `${paperBase}/${id}`;
  const units = paperUnits[id];
  const query = await searchParams;
  if (query.topic === undefined && query.year === undefined) redirect(`${base}?topic=${units[0].id}`);
  const year = query.year === undefined ? undefined : paperYears.find((y) => String(y) === query.year);
  const unit = units.find((u) => u.id === query.topic);
  if ((query.year !== undefined && !year) || (query.topic !== undefined && !unit) || (unit && year)) notFound();

  const included = subject.grades.flatMap((g) => g.chapters).filter((c) => (unit ? matchesUnit(id, unit, c) : ownsQuestions(id, c)));
  const available = included.filter((c) => isChapterOpen(c, access));
  if (!available.some((c) => ownsQuestions(id, c))) {
    return (
      <LockedContent viewer={viewer} title={`Tamil · ${paper.label} is part of StudyBuddy Premium`} backHref={back} backLabel="Back to Tamil">
        <p lang="ta" className="text-muted mt-3 leading-8">{paper.title} · <span lang="en">{paper.marks} marks</span></p>
        <p className="mt-3">Practise every past-paper question of this paper by skill or by year, and check your answers.</p>
      </LockedContent>
    );
  }

  // Do not send other grades or the other papers' answers to the client.
  const chapters = await Promise.all(available.map(async (c) => {
    const chapter = await loadChapter(subjectId, c.grade, c.number);
    if (!chapter?.notes?.review) notFound();
    return chapter;
  }));
  const questions = paperQuestions(id, chapters, unit, year);
  const lessons = chapters.map((c) => ({
    id: c.id, title: c.title, source: sectionNames[c.grade] ?? "", href: chapterHref(subjectId, c.grade, c.number, "notes"),
    review: unit ? c.notes?.review : undefined,
  }));
  // Lead with the lessons of the selected skill.
  if (unit?.lessons) {
    const order = [GRAMMAR, WRITING, LITERATURE].flatMap((g) => (unit.lessons?.[g] ?? []).map((n) =>
      chapters.find((c) => c.grade === g && c.number === n)?.id));
    lessons.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }
  const selected = lessons.find((c) => c.id === query.lesson)?.id;
  const next = unit && units[units.indexOf(unit) + 1];
  return (
    <div lang="ta" className="mx-auto max-w-[1100px] [overflow-wrap:anywhere] leading-[1.9]">
      <Link href={back} className="inline-flex gap-2 items-center text-sm font-semibold text-lilac hover:text-white">
        <ArrowLeft size={16} aria-hidden />Back to Tamil
      </Link>
      <nav lang="en" aria-label="Tamil exam papers" className="mt-4 grid grid-cols-3 gap-2 max-w-lg">
        {papers.map((p) => (
          <Link key={p.id} href={`${paperBase}/${p.id}`} aria-current={p.id === id ? "page" : undefined}
            className={`text-sm font-bold text-center py-3 border rounded-xl ${p.id === id ? "bg-electric border-electric text-white" : "bg-card border-line-strong hover:text-lilac"}`}>
            {p.label}
          </Link>
        ))}
      </nav>
      <header className="mt-5 mb-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <h1 className="display font-bold text-2xl">{paper.title}</h1>
          <span lang="en" className="text-gold font-bold">{paper.marks} marks</span>
          <span className="text-muted text-sm inline-flex gap-2 items-center"><Clock3 size={16} />{paper.time}</span>
        </div>
        <p className="mt-1">{paper.intro}</p>
        <p lang="en" className="mt-1 text-sm leading-6 text-muted">Time as in the 2025 paper; marks as in the 2022 scheme. In the exam, follow the instructions on the paper.</p>
        {available.length < included.length && <p lang="en" className="mt-2 text-sm text-gold">Only the lessons open to you are shown here.</p>}
      </header>

      <nav aria-label="Practice mode" className="mb-5 flex flex-wrap gap-2">
        {[
          { label: "By skill", href: `${base}?topic=${unit?.id ?? units[0].id}`, active: Boolean(unit) },
          { label: "By year", href: `${base}?year=${year ?? 2022}`, active: Boolean(year) },
        ].map((mode) => (
          <Link key={mode.label} href={mode.href} aria-current={mode.active ? "page" : undefined}
            className={`rounded-xl px-3 py-2 text-sm font-bold leading-7 border ${mode.active ? "bg-gold border-gold text-bg" : "border-line-strong text-lilac hover:text-white"}`}>
            {mode.label}
          </Link>
        ))}
      </nav>
      <div className={unit ? "grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)] items-start" : "max-w-3xl"}>
        {unit && <aside className="grid gap-4">
          <nav className="grid grid-cols-2 lg:grid-cols-1 gap-2" aria-label="Skills">
            {units.map((u) => (
              <Link key={u.id} href={`${base}?topic=${u.id}#study`} aria-current={unit === u ? "page" : undefined}
                className={`flex flex-wrap gap-x-2 items-center rounded-xl px-3 py-2 text-sm leading-6 border ${unit === u ? "border-gold bg-card-2" : "border-line bg-card hover:border-lilac"}`}>
                <b className="text-gold">{u.label}</b>
                <span className="font-semibold">{u.title}</span>
                {u.marks && <small lang="en" className="text-muted text-xs ml-auto">{u.marks} marks</small>}
              </Link>
            ))}
          </nav>
        </aside>}

        <div id="study" className="min-w-0 scroll-mt-32 space-y-5">
          {unit && (
            <section className="glass p-4 sm:p-6">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 items-center">
                <h2 className="text-xl font-bold leading-9"><span className="text-gold">{unit.label}</span> · {unit.title}</h2>
                <a href="#practice" className="inline-flex items-center gap-1 text-sm font-bold text-lilac py-2">Go to practice <ArrowDown size={15} /></a>
              </div>
              <ol className="mt-4 space-y-3">
                {unit.steps.map((step, i) => (
                  <li key={i} className="flex gap-3"><b className="text-gold shrink-0">{i + 1}.</b><span>{step}</span></li>
                ))}
              </ol>
              <div className="mt-5 border-t border-line-strong pt-4">
                <h3 lang="en" className="font-bold text-lilac">Try it yourself first</h3>
                <p className="mt-1">{unit.example}</p>
                <details key={unit.id} className="mt-3">
                  <summary lang="en" className="font-bold text-gold cursor-pointer py-2">StudyBuddy model answer</summary>
                  <p className="whitespace-pre-line">{unit.solution}</p>
                  <p className="mt-3 text-lilac">{unit.check}</p>
                </details>
              </div>
            </section>
          )}
          {year && (
            <section className="glass p-4 sm:p-6">
              <h2 className="text-lg font-bold">{year} · {paper.label}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {paperYears.map((y) => (
                  <Link key={y} href={`${base}?year=${y}#study`} aria-current={year === y ? "page" : undefined}
                    className={`rounded-lg px-3 py-2 text-sm font-bold border ${year === y ? "text-bg bg-gold border-gold" : "border-line-strong hover:border-lilac"}`}>{y}</Link>
                ))}
              </div>
              <p lang="en" className="mt-3 text-sm leading-7 text-muted">The 2020 and 2021 papers are not added yet. {id !== "1" && "Optional questions are also given separately for practice."}</p>
            </section>
          )}
          {id === "3" && (!year || year === 2024) && (!unit || unit.id === "recall") && (
            <p lang="en" className="text-sm text-gold leading-7">The 2024 copy is missing the page with Q1 (i)–(vi); only the parts available are included.</p>
          )}
          <PaperWorkbook key={`${id}-${year ?? unit?.id}-${selected}`} lessons={lessons} initialLesson={selected} questions={questions} student={viewer?.userId} />
          {unit && (
            <Link href={next ? `${base}?topic=${next.id}#study` : `${base}?year=2022#study`} className="glass glass-hover p-4 flex justify-between items-center gap-3 text-gold font-bold">
              {next ? <>Next · <span lang="ta">{next.title}</span></> : "Practise the 2022 paper"}<ArrowRight size={18} className="shrink-0" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
