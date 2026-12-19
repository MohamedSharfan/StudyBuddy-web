import Link from "@/components/ui/Link";
import { notFound, redirect } from "next/navigation";
import { BookOpen, ChevronRight, Images, Languages, Lock, MapPinned, PenLine, ScrollText, Sigma } from "lucide-react";
import { AskTeacher } from "@/components/AskTeacher";
import { ChapterList } from "@/components/ChapterList";
import { PaperMenu } from "@/components/tamil/PaperMenu";
import { TAMIL_SUBJECT } from "@/lib/tamil-papers";
import { ENGLISH_SUBJECT } from "@/lib/english";
import { ExamWishes } from "@/components/ExamWishes";
import { FreeOffer } from "@/components/FreeOffer";
import { PathwaySwitch } from "@/components/PathwaySwitch";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { formulaNames, getSubject, gradeName, schoolGrades, subjectSections, subjectTotals, subjectVersions } from "@/lib/catalog";
import { OfferButton } from "@/components/premium/PremiumProvider";
import { MEDIUMS } from "@/lib/config";
import { examPhase, isExamSubject } from "@/lib/exam-wishes";
import { PAST_MAP_SETS, TEXTBOOK_MAP_SETS } from "@/lib/maps/sets";
import { getPathway } from "@/lib/prefs";
import { isChapterOpen, starItems, subjectProgress } from "@/lib/progress";
import { canonicalUrl, subjectSeo } from "@/lib/seo";
import { ALL_FREE } from "@/lib/premium";
import { canSeeSubject, completionSet, getViewer, subjectAccess } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params, searchParams }: { params: Promise<{ subjectId: string }>; searchParams: Promise<{ grade?: string }> }) {
  const s = getSubject((await params).subjectId);
  if (!s) return { title: "Subject" };
  const { grade: rawGrade } = await searchParams;
  const seo = subjectSeo(s.id, Number(rawGrade) || s.grades[0]?.grade || 10);
  if (!seo) return { title: "Subject" };
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: canonicalUrl(seo.path), languages: seo.languages },
    openGraph: { type: "website", siteName: "StudyBuddy", title: seo.title, description: seo.description, url: canonicalUrl(seo.path), images: ["/studybuddy-logo.jpg"] },
  };
}

export default async function SubjectPage({ params, searchParams }: { params: Promise<{ subjectId: string }>; searchParams: Promise<{ grade?: string }> }) {
  const { subjectId } = await params;
  const subject = getSubject(subjectId);
  if (!subject) notFound();
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  if (!canSeeSubject(viewer, subject)) redirect("/subjects");
  // Accounts are on while Premium is on; progress is shown to signed-in students.
  const accounts = settings.premium.enabled;
  const tracked = accounts && Boolean(viewer);
  const done = completionSet(viewer);
  const access = await subjectAccess(viewer, subject.id);
  const preview = access.premium && !access.all && access.free < ALL_FREE;
  const grades = subject.grades.map((g) => g.grade);
  const requested = Number((await searchParams).grade);
  const grade = grades.includes(requested) ? requested : grades.includes(viewer?.profile?.grade ?? 0) ? viewer!.profile!.grade : grades[0];
  const items = starItems(subject, grade, done, access);
  const prog = subjectProgress(subject, done);
  const totals = subjectTotals(subject.id);
  const gradeDone = items.filter((i) => i.state === "done").length;
  // Tamil: Grammar and Writing cover both grades and are listed after the grades.
  const sections = subjectSections(subject);
  const section = sections.find((x) => x.grade === grade);
  const unit = section ? `${section.unit.toLowerCase()}s` : subject.unitName ? `${subject.unitName.toLowerCase()}s` : "chapters";

  // The same subject in the other medium(s), for the Tamil / English switch.
  const versions = subjectVersions(subject);
  const en = subject.lang === "en";
  // Islam exam wishes (the day before and the day of the exam): banner + a pop-up that opens once.
  const wishes = isExamSubject(subject.id) ? examPhase() : null;
  const gradeMaps = TEXTBOOK_MAP_SETS.filter((m) => m.grade === grade).length;
  // Mathematics: Foundation / Standard pathway, remembered on the phone.
  const pathway = await getPathway(subject);
  const gradeFormulas = subject.grades.find((g) => g.grade === grade)?.chapters.reduce((n, c) => n + (c.pathwayCounts?.[pathway?.id ?? ""]?.formulas ?? c.counts.formulas ?? 0), 0) ?? 0;

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-6 items-start">
      <div className={`min-w-0 ${subject.pathways ? "maths-subject" : ""}`} lang={subject.lang}>
        {wishes && <ExamWishes initialPhase={wishes} banner />}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="eyebrow">
              {subject.level} · Grade 10 &amp; 11 · {subject.oneMedium ? `In ${subject.medium} · for all mediums` : `${subject.medium} medium`}
            </p>
            <h1 className="display text-3xl font-bold mt-1">
              {subject.name} {subject.nameLocal && <span className="text-muted text-xl font-semibold">{subject.nameLocal}</span>}
            </h1>
          </div>
          {/* English / Tamil switch: always shown, full width on phones. A medium that isn't out yet is greyed out.
              Tamil (the language) is taught only in Tamil, to every medium's students, so it has none. */}
          {!subject.oneMedium && (
          <div className="grid grid-cols-2 w-full sm:w-auto rounded-xl border border-line p-1" role="group" aria-label="Medium">
            {MEDIUMS.map((m) => {
              const v = versions.find((x) => x.medium === m.name);
              const current = v?.id === subject.id;
              const cls = `text-center px-5 py-2 rounded-lg font-semibold text-sm whitespace-nowrap ${current ? "bg-electric text-white" : "text-muted hover:text-white"}`;
              if (!v)
                return (
                  <span key={m.code} aria-disabled="true" title={`${subject.name} in ${m.name} medium is coming soon`} className="text-center px-5 py-2 rounded-lg font-semibold text-sm whitespace-nowrap text-faint cursor-not-allowed">
                    {m.name} <span className="text-xs font-normal">· soon</span>
                  </span>
                );
              // Signed-in students switch directly; guests go through /choose, which remembers the medium.
              return tracked || current ? (
                <Link key={m.code} href={`/subjects/${v.id}?grade=${grade}`} aria-current={current ? "page" : undefined} className={cls}>
                  {m.name}
                </Link>
              ) : (
                <a key={m.code} href={`/choose?medium=${m.code}&subject=${encodeURIComponent(v.name)}&grade=${grade}`} className={cls}>
                  {m.name}
                </a>
              );
            })}
          </div>
          )}
        </div>

        <div className={`grid ${schoolGrades(subject).length + sections.length === 2 ? "grid-cols-2" : "grid-cols-3"} gap-2 mt-5`} role="tablist" aria-label={schoolGrades(subject).length ? "Grade" : "Section"}>
          {schoolGrades(subject).map((g) => (
            <Link
              key={g}
              href={`/subjects/${subject.id}?grade=${g}`}
              role="tab"
              aria-selected={g === grade}
              className={`text-center py-3 rounded-xl font-bold border ${g === grade ? "bg-electric border-electric text-white" : "border-line text-muted hover:text-white"}`}
            >
              Grade {g}
            </Link>
          ))}
          {sections.map((x) => {
            const I = x.id === "writing" ? PenLine : x.id === "literature" ? BookOpen : Languages;
            return (
              <Link
                key={x.grade}
                href={`/subjects/${subject.id}?grade=${x.grade}`}
                role="tab"
                aria-selected={x.grade === grade}
                className={`min-w-0 min-h-16 flex flex-col items-center justify-center gap-1 text-center py-2.5 px-1.5 rounded-xl font-bold border ${x.grade === grade ? "bg-gold border-gold text-bg" : "bg-card border-line-strong text-gold hover:border-gold"}`}
              >
                <span className="flex flex-col sm:flex-row items-center gap-1 sm:gap-1.5 leading-6 min-w-0">
                  <I size={18} className="shrink-0" aria-hidden /><span lang={x.nameLocal ? "ta" : undefined} className="text-sm sm:text-base [overflow-wrap:anywhere]">{x.nameLocal || x.name}</span>
                </span>
                <span className={`text-xs font-semibold ${x.grade === grade ? "text-bg" : "text-muted"}`}>{x.nameLocal ? x.name : "Grade 10 & 11"}</span>
              </Link>
            );
          })}
        </div>

        {section && (
          <div className="glass p-4 mt-4">
            <p className="font-bold">
              {section.nameLocal ? `${section.nameLocal} · ${section.name}` : `${section.name} · Grade 10 & 11`}
            </p>
            <p className="text-sm text-muted mt-1">
              {subject.id === ENGLISH_SUBJECT
                ? `${section.count} writing formats from Paper I and Paper II, from building a sentence to essays, letters and chart descriptions. Each module teaches the structure and useful phrases, builds an answer with you step by step, and gives model answers and practice with a self-check.`
                : section.id === "writing"
                ? `${section.count} writing skills (Paper II): essays, speeches, summaries, letters, reports and more, each with a page layout, model answers and practice.`
                : section.id === "literature"
                ? `All ${section.count} lessons of the literature anthology (Paper III), Grade 10 and 11: poems with meanings, stories as scenes, characters, quotations and past-paper questions.`
                : `${section.count} grammar topics (Paper I and Paper II Q1) from Grade 10 and 11, in ${new Set(items.map((i) => i.chapter.group?.name)).size} units: colour-coded examples, games, and the past-paper questions on each.`}
            </p>
          </div>
        )}


        <FreeOffer className="mt-4" />

        {pathway && subject.pathways && subject.pathways.length > 1 && (
          <section className="mt-5" aria-labelledby="pathway-heading">
            <h2 id="pathway-heading" className="font-bold mb-1">
              Choose your pathway
            </h2>
            <p className="text-sm text-muted mb-3">Notes, flashcards, quizzes and past-paper solutions follow the pathway you choose. You can change it any time.</p>
            <PathwaySwitch pathways={subject.pathways} current={pathway.id} full />
          </section>
        )}

        {subject.id === ENGLISH_SUBJECT && (
          <Link href={`/subjects/${subject.id}/papers`} className="glass glass-hover !border-gold/60 flex items-center gap-3.5 p-4 mt-4">
            <span className="grid place-items-center w-11 h-11 rounded-xl flex-none bg-gold text-bg">
              <ScrollText size={22} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-bold">Past papers by year and by skill</span>
              <span className="block text-sm text-muted">Official O/L English papers with marking-scheme answers · every test, Papers I and II</span>
            </span>
            <ChevronRight size={20} className="text-gold flex-none" />
          </Link>
        )}

        {subject.formulas && (
          <Link href={`/subjects/${subject.id}/formulas?grade=${grade}`} className="glass glass-hover !border-gold/60 flex items-center gap-3.5 p-4 mt-4">
            <span className="grid place-items-center w-11 h-11 rounded-xl flex-none bg-gold text-bg">
              <Sigma size={22} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-bold">{formulaNames(subject).label}</span>
              <span className="block text-sm text-muted">
                {subject.formulaLabel ? "Every formula, equation, definition and unit" : "Every formula, rule and theorem"} of Grade {grade} in one place ·{" "}
                {gradeFormulas} entries
              </span>
            </span>
            <ChevronRight size={20} className="text-gold flex-none" />
          </Link>
        )}

        {subject.maps && (
          <Link href={`/subjects/${subject.id}/maps?grade=${grade}`} className="glass glass-hover !border-gold/60 flex items-center gap-3.5 p-4 mt-4">
            <span className="grid place-items-center w-11 h-11 rounded-xl flex-none bg-gold text-bg">
              <MapPinned size={22} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-bold">{en ? "Map marking practice" : "தேசப்படம் குறித்தல் பயிற்சி"}</span>
              <span className="block text-sm text-muted">
                {en
                  ? `Tap the places on a real map · ${PAST_MAP_SETS.length / 2} past papers (2016–2025) · ${gradeMaps} Grade ${grade} maps`
                  : `உண்மையான தேசப்படத்தில் இடங்களைத் தொட்டுக் குறியுங்கள் · ${PAST_MAP_SETS.length / 2} கடந்தகால வினாத்தாள்கள் (2016–2025) · தரம் ${grade} – ${gradeMaps} படங்கள்`}
              </span>
            </span>
            <ChevronRight size={20} className="text-gold flex-none" />
          </Link>
        )}

        {subject.pictures && (
          <Link href={`/subjects/${subject.id}/pictures?grade=${grade}`} className="glass glass-hover !border-gold/60 flex items-center gap-3.5 p-4 mt-3">
            <span className="grid place-items-center w-11 h-11 rounded-xl flex-none bg-gold text-bg">
              <Images size={22} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-bold">{en ? "Picture questions" : "படம் சார்ந்த வினாக்கள்"}</span>
              <span className="block text-sm text-muted">
                {en
                  ? `Name the picture · ${subject.pictures.papers} past-paper pictures (2016–2025) · ${subject.pictures.textbook[grade] ?? 0} Grade ${grade} textbook pictures`
                  : `படத்தை அடையாளம் காணுங்கள் · ${subject.pictures.papers} கடந்தகாலப் படங்கள் (2016–2025) · தரம் ${grade} – ${subject.pictures.textbook[grade] ?? 0} பாடநூல் படங்கள்`}
              </span>
            </span>
            <ChevronRight size={20} className="text-gold flex-none" />
          </Link>
        )}

        <p className="text-muted mt-4 mb-3 text-sm">
          {tracked ? `${gradeDone} of ${items.length} ${unit} done` : `${items.length} ${items.length === 1 ? unit.replace(/s$/, "") : unit} · tap ${section ? `a ${section.unit.toLowerCase()}` : subject.unitName ? `a ${subject.unitName.toLowerCase()}` : "a chapter"} to start`}
        </p>
        <ChapterList items={items} showProgress={tracked} unit={section?.unit ?? subject.unitName} />
        {subject.id === TAMIL_SUBJECT && (
          <PaperMenu locked={!subject.grades.some((g) => g.chapters.some((c) => isChapterOpen(c, access)))} />
        )}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <AskTeacher context={`${subject.name} (${subject.medium} medium), ${gradeName(subject, grade)}`} />
        {tracked && (
          <div className="glass p-5 flex items-center gap-4">
            <ProgressRing value={prog.percent} size={70}>
              <span className="font-bold">{prog.percent}%</span>
            </ProgressRing>
            <div>
              <p className="font-bold">Whole subject</p>
              <p className="text-sm text-muted">
                {prog.completedChapters}/{prog.chapterCount} chapters done
              </p>
            </div>
          </div>
        )}
        {preview && (
          <div className="glass p-5 !border-gold/40">
            <p className="font-bold flex items-center gap-2">
              <Lock size={16} className="text-gold" /> {access.free === 0 ? "Premium subject" : "Free preview"}
            </p>
            <p className="text-sm text-muted mt-2">
              {access.grades
                ? `Grade ${access.grades.join(" & ")} is unlocked. `
                : access.free > 0 && `The first ${access.free === 1 ? "chapter" : `${access.free} chapters`} of each grade${sections.length ? ` and of ${sections.map((x) => x.name).join(" and ")}` : ""} ${access.free === 1 ? "is" : "are"} free. `}
              Unlock all {totals.chapters} chapters, {totals.quiz} quiz questions and every past paper with StudyBuddy Premium.
            </p>
            <OfferButton className="btn btn-gold btn-sm w-full mt-4">Unlock Premium</OfferButton>
          </div>
        )}
        <div className="glass p-5 text-sm space-y-2">
          <p className="font-bold mb-1">In this subject</p>
          {[
            ["Chapters", totals.chapters],
            ["Flashcards", totals.flashcards],
            ["Quiz questions", totals.quiz],
            ["Past-paper MCQs", totals.mcq],
            [subject.pathways ? "Past-paper questions" : "Structured questions", totals.structured],
          ]
            .filter(([, n]) => n)
            .map(([l, n]) => (
            <div key={l} className="flex justify-between">
              <span className="text-muted">{l}</span>
              <b>{n}</b>
            </div>
          ))}
        </div>
        {accounts && !viewer && (
          <div className="glass p-5 text-sm">
            <p className="font-bold">Save your progress</p>
            <p className="text-muted mt-1 mb-3">Sign in to track the chapters you finish.</p>
            <Link href={`/login?next=/subjects/${subject.id}`} className="btn btn-sm w-full">
              Sign in
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
