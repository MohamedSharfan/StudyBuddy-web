import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, Lock, Tags } from "lucide-react";
import Link from "@/components/ui/Link";
import { getSubject } from "@/lib/catalog";
import { ENGLISH_SKILLS, englishPapers, skillLabel, testsForSkill } from "@/lib/english-papers";
import { freePastYears, isPastYearOpen } from "@/lib/progress";
import { canSeeSubject, getViewer, subjectAccess } from "@/lib/session";
import { EnglishPapers, PaperLegend } from "./EnglishPapers";

/**
 * O/L English past papers outside the chapters: the whole exam of one year (Papers I and II, every test), or every
 * test on one skill across the years. The newest papers are free; older ones open with Premium.
 * `pick` is a year ("2024"), "skill-<tag>" or undefined for the menu.
 */
export async function PaperBrowser({ subjectId, pick }: { subjectId: string; pick?: string }) {
  const subject = getSubject(subjectId);
  if (!subject) notFound();
  const viewer = await getViewer();
  if (!canSeeSubject(viewer, subject)) redirect("/subjects");
  const access = await subjectAccess(viewer, subjectId);
  const { papers } = await englishPapers();
  const years = papers.map((p) => p.year);
  const free = freePastYears(years);
  const open = (y: number) => isPastYearOpen(y, years, access);
  const base = `/subjects/${subjectId}/papers`;

  const year = pick && /^\d{4}$/.test(pick) ? papers.find((p) => String(p.year) === pick) : undefined;
  const skill = pick?.startsWith("skill-") ? pick.slice(6) : undefined;
  if (pick && !year && !(skill && ENGLISH_SKILLS.some((g) => g.items.some((s) => s.id === skill)))) notFound();

  const entries = year
    ? open(year.year)
      ? year.tests.map((test) => ({ year: year.year, label: year.label, test }))
      : null
    : skill
      ? testsForSkill(papers.filter((p) => open(p.year)), skill)
      : null;
  const lockedYears = years.filter((y) => !open(y));
  const available = new Set(papers.flatMap((p) => p.tests.flatMap((t) => [...t.topics, ...(t.options ?? []).map((o) => o.format)])));

  return (
    <div className="mx-auto max-w-[900px]">
      <Link href={pick ? base : `/subjects/${subjectId}`} className="inline-flex gap-2 items-center text-sm font-semibold text-lilac hover:text-white">
        <ArrowLeft size={16} aria-hidden /> {pick ? "All past papers" : "Back to English"}
      </Link>
      <h1 className="display text-2xl sm:text-3xl font-bold mt-3">
        {year ? `O/L English ${year.label}` : skill ? `O/L English past papers: ${skillLabel(skill)}` : "O/L English past papers"}
      </h1>
      <p className="text-muted mt-1 text-sm">{subject.pastPaperNote}</p>
      <div className="mt-3">
        <PaperLegend />
      </div>

      {!pick && (
        <>
          <section className="mt-6" aria-labelledby="by-year">
            <h2 id="by-year" className="font-bold flex items-center gap-2">
              <CalendarDays size={18} className="text-gold" aria-hidden /> By year
            </h2>
            <p className="text-sm text-muted">Do a whole exam: Paper I (40 marks) and Paper II (60 marks).</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-3">
              {papers.map((p) => (
                <Link key={p.year} href={`${base}/${p.year}`} className="glass glass-hover p-4">
                  <span className="block font-bold text-gold">
                    {p.year} {!open(p.year) && <Lock size={13} className="inline -mt-0.5" aria-label="Premium" />}
                  </span>
                  <span className="block text-sm text-muted">{p.tests.length} tests{free.includes(p.year) && access.premium && !access.all ? " · free" : ""}</span>
                </Link>
              ))}
            </div>
          </section>
          <section className="mt-7" aria-labelledby="by-skill">
            <h2 id="by-skill" className="font-bold flex items-center gap-2">
              <Tags size={18} className="text-gold" aria-hidden /> By skill
            </h2>
            <p className="text-sm text-muted">Practise one kind of test from every year.</p>
            {ENGLISH_SKILLS.map((g) => {
              const items = g.items.filter((s) => available.has(s.id));
              if (!items.length) return null;
              return (
                <div key={g.group} className="mt-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">{g.group}</p>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {items.map((s) => (
                      <Link key={s.id} href={`${base}/skill-${s.id}`} className="chip hover:!text-white min-h-11">
                        {s.label}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}

      {pick && (
        <div className="mt-6">
          {year && !entries ? (
            <div className="glass p-6">
              <p className="font-bold flex items-center gap-2">
                <Lock size={16} className="text-gold" /> The {year.year} paper is part of StudyBuddy Premium
              </p>
              <p className="text-sm text-muted mt-2">The newest {free.length} papers ({free.join(", ")}) are free. Unlock English to practise every year.</p>
            </div>
          ) : (
            <>
              {skill && lockedYears.length > 0 && (
                <p className="text-sm text-muted mb-3">
                  <Lock size={13} className="inline -mt-0.5 text-gold" /> Questions from {lockedYears.join(", ")} open with Premium.
                </p>
              )}
              <EnglishPapers papers={entries ?? []} scored={0} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
