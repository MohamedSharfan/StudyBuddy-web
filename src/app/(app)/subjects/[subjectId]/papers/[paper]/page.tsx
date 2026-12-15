import { notFound, redirect } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import Link from "@/components/ui/Link";
import { LockedContent } from "@/components/LockedPanel";
import { PaperWorkbook } from "@/components/tamil/PaperWorkbook";
import { TextbookStudy } from "@/components/tamil/TextbookStudy";
import { lessonSource, textbookSections, withTextbookLessons } from "@/lib/tamil-textbooks";
import { chapterHref, getSubject } from "@/lib/catalog";
import { loadChapter } from "@/lib/content";
import { isChapterOpen } from "@/lib/progress";
import { canSeeSubject, getViewer, subjectAccess } from "@/lib/session";
import { matchesUnit, ownsQuestions, paperBase, paperQuestions, papers, paperYears, TAMIL_SUBJECT } from "@/lib/tamil-papers";
import { paperUnits } from "@/lib/tamil-paper-notes";

export const metadata = { title: "Tamil O/L · Paper revision", robots: { index: false } };

type Props = {
  params: Promise<{ subjectId: string; paper: string }>;
  searchParams: Promise<{ topic?: string; year?: string; lesson?: string; section?: string }>;
};

export default async function TamilPaperPage({ params, searchParams }: Props) {
  const { subjectId, paper: key } = await params;
  const paper = papers.find((p) => p.id === key);
  const subject = getSubject(subjectId);
  if (subjectId !== TAMIL_SUBJECT || !paper || !subject) notFound();
  const viewer = await getViewer();
  if (!canSeeSubject(viewer, subject)) redirect("/subjects");
  const access = await subjectAccess(viewer, subjectId);
  const back = `/subjects/${subjectId}`;
  const { id } = paper;
  const base = `${paperBase}/${id}`;
  const units = paperUnits[id].map(withTextbookLessons);
  const query = await searchParams;
  const year = query.year === undefined ? undefined : paperYears.find((y) => String(y) === query.year);
  const unit = units.find((u) => u.id === query.topic);
  const reading = !year && !unit;
  if ((query.year !== undefined && !year) || (query.topic !== undefined && !unit) ||
      (unit && year) || (!reading && query.section !== undefined)) notFound();

  const sections = textbookSections.filter((s) => s.paper === id);
  if (query.section !== undefined && !sections.some((s) => s.id === query.section)) notFound();
  const included = subject.grades.flatMap((g) => g.chapters).filter((c) =>
    reading ? sections.some((s) => s.grade === c.grade && s.chapter === c.number)
      : unit ? matchesUnit(id, unit, c) : ownsQuestions(id, c));
  const available = included.filter((c) => isChapterOpen(c, access));
  const openSections = sections.filter((s) => available.some((c) => s.grade === c.grade && s.chapter === c.number));
  const section = reading && (query.section ? openSections.find((s) => s.id === query.section) : openSections[0]);
  if (reading ? !section : !available.some((c) => ownsQuestions(id, c))) {
    return (
      <LockedContent viewer={viewer} title={`Tamil · ${paper.label} is part of StudyBuddy Premium`} backHref={back} backLabel="Back to Tamil">
        <p lang="ta" className="text-muted mt-3 leading-8">{paper.title} · {paper.marks} புள்ளிகள்</p>
        <p className="mt-3">Study the textbook sections for this paper, practise by topic and check your answers.</p>
      </LockedContent>
    );
  }

  // Do not send other grades or the other papers' answers to the client.
  const chapters = reading ? [] : await Promise.all(available.map(async (c) => {
    const chapter = await loadChapter(subjectId, c.grade, c.number);
    if (!chapter?.notes?.review) notFound();
    return chapter;
  }));
  const questions = paperQuestions(id, chapters, unit, year);
  const lessons = chapters.map((c) => ({
    id: c.id, title: c.title, source: lessonSource(c, unit), href: chapterHref(subjectId, c.grade, c.number, "notes"),
    review: unit ? c.notes?.review : undefined,
  }));
  // Lead with the relevant skill, keeping the textbook chapters available for context.
  if (unit?.lessons) {
    const order = [20, 21, 10, 11].flatMap((g) => (unit.lessons?.[g] ?? []).map((n) =>
      chapters.find((c) => c.grade === g && c.number === n)?.id));
    lessons.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }
  const selected = lessons.find((c) => c.id === query.lesson)?.id;
  const next = unit && units[units.indexOf(unit) + 1];
  return (
    <div lang="ta" className="mx-auto max-w-[1100px] [overflow-wrap:anywhere] leading-[1.9]">
      <Link href={back} className="inline-flex gap-2 items-center text-sm font-semibold text-lilac hover:text-white">
        <ArrowLeft size={16} aria-hidden />தமிழ் மொழியும் இலக்கியமும்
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
          <span className="text-gold font-bold">{paper.marks} புள்ளிகள்</span>
          <span className="text-muted text-sm inline-flex gap-2 items-center"><Clock3 size={16} />{paper.time}</span>
        </div>
        <p className="mt-1">{paper.intro}</p>
        <p className="mt-1 text-sm leading-6 text-muted">நேரம் 2025 வினாத்தாளின்படி. புள்ளிப் பகிர்வு 2022 திட்டத்தின்படி. பரீட்சையில் தரப்படும் அறிவுறுத்தல்களைப் பின்பற்றுங்கள்.</p>
        {available.length < included.length && <p className="mt-2 text-sm text-gold">உங்களுக்குத் திறந்துள்ள பாடங்கள் மட்டுமே இங்கு காட்டப்படுகின்றன.</p>}
      </header>

      <nav aria-label="படிக்கும் முறை" className="mb-5 flex flex-wrap gap-2">
        {[
          { label: "பாடநூல் குறிப்புகள்", href: base, active: reading },
          { label: "திறன் பயிற்சி", href: `${base}?topic=${unit?.id ?? units[0].id}`, active: Boolean(unit) },
          { label: "ஆண்டு வாரியாக", href: `${base}?year=${year ?? 2022}`, active: Boolean(year) },
        ].map((mode) => (
          <Link key={mode.label} href={mode.href} aria-current={mode.active ? "page" : undefined}
            className={`rounded-xl px-3 py-2 text-sm font-bold leading-7 border ${mode.active ? "bg-gold border-gold text-bg" : "border-line-strong text-lilac hover:text-white"}`}>
            {mode.label}
          </Link>
        ))}
      </nav>
      {section ? (
        <TextbookStudy sections={openSections} selected={section} access={access} />
      ) : (
      <div className={unit ? "grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)] items-start" : "max-w-3xl"}>
        {unit && <aside className="grid gap-4">
          <nav className="grid grid-cols-2 lg:grid-cols-1 gap-2" aria-label="பயிற்சிப் பகுதிகள்">
            {units.map((u) => (
              <Link key={u.id} href={`${base}?topic=${u.id}#study`} aria-current={unit === u ? "page" : undefined}
                className={`flex flex-wrap gap-x-2 items-center rounded-xl px-3 py-2 text-sm leading-6 border ${unit === u ? "border-gold bg-card-2" : "border-line bg-card hover:border-lilac"}`}>
                <b className="text-gold">{u.label}</b>
                <span className="font-semibold">{u.title}</span>
                {u.marks && <small className="text-muted text-xs ml-auto">{u.marks} புள்ளிகள்</small>}
              </Link>
            ))}
          </nav>
        </aside>}

        <div id="study" className="min-w-0 scroll-mt-32 space-y-5">
          {unit && (
            <section className="glass p-4 sm:p-6">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 items-center">
                <h2 className="text-xl font-bold leading-9"><span className="text-gold">{unit.label}</span> · {unit.title}</h2>
                <a href="#practice" className="inline-flex items-center gap-1 text-sm font-bold text-lilac py-2">பயிற்சிக்குச் செல்ல <ArrowDown size={15} /></a>
              </div>
              <ol className="mt-4 space-y-3">
                {unit.steps.map((step, i) => (
                  <li key={i} className="flex gap-3"><b className="text-gold shrink-0">{i + 1}.</b><span>{step}</span></li>
                ))}
              </ol>
              <div className="mt-5 border-t border-line-strong pt-4">
                <h3 className="font-bold text-lilac">முதலில் நீங்களே முயலுங்கள்</h3>
                <p className="mt-1">{unit.example}</p>
                <details key={unit.id} className="mt-3">
                  <summary className="font-bold text-gold cursor-pointer py-2">StudyBuddy மாதிரி விடை</summary>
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
              <p className="mt-3 text-sm leading-7 text-muted">2020, 2021 தாள்கள் இத்தொகுப்பில் இல்லை. {id !== "1" && "பயிற்சிக்காக மாற்றுத் தெரிவுகளும் தனித்தனியாகத் தரப்பட்டுள்ளன."}</p>
            </section>
          )}
          {id === "3" && (!year || year === 2024) && (!unit || unit.id === "recall") && (
            <p className="text-sm text-gold leading-7">2024 பிரதியில் வினா 1 (i)–(vi) உள்ள பக்கம் இல்லை. கிடைத்த பகுதிகள் மட்டுமே சேர்க்கப்பட்டுள்ளன.</p>
          )}
          <PaperWorkbook key={`${id}-${year ?? unit?.id}-${selected}`} lessons={lessons} initialLesson={selected} questions={questions} student={viewer?.userId} />
          {unit && (
            <Link href={next ? `${base}?topic=${next.id}#study` : `${base}?year=2022#study`} className="glass glass-hover p-4 flex justify-between items-center gap-3 text-gold font-bold">
              {next ? `அடுத்து · ${next.title}` : "2022 வினாத்தாளைப் பயிற்சி செய்யுங்கள்"}<ArrowRight size={18} className="shrink-0" />
            </Link>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
