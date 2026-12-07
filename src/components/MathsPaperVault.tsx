"use client";

import Link from "@/components/ui/Link";
import { useMemo, useState } from "react";
import { ArrowRight, CalendarDays, ChevronDown, Crosshair, Eye, EyeOff, Info, Languages, Link2, Shapes, Target, Users } from "lucide-react";
import type { MathsPaper } from "@/lib/content";
import { MathText } from "@/components/MathText";
import { MathsFigure } from "@/components/MathsNotes";

export type PaperLink = { href: string; label: string };

const sectionOf = (q: MathsPaper) => `Paper ${q.paper} · Part ${q.part}`;
const SECTION_NOTE: Record<string, string> = {
  "Paper I · Part A": "Short-answer questions",
  "Paper I · Part B": "Structured questions",
  "Paper II · Part A": "Structured questions",
  "Paper II · Part B": "Structured questions",
};

function PaperCard({ q, n, pathway, also }: { q: MathsPaper; n: number; pathway: string; also: PaperLink[] }) {
  const [open, setOpen] = useState(false);
  const steps = q.steps[pathway]?.length ? q.steps[pathway] : (Object.values(q.steps).find((s) => s.length) ?? []);
  return (
    <li className="glass p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="chip !text-gold !border-gold/40">
          <CalendarDays size={14} /> {q.yearLabel ?? q.year}
        </span>
        <span className="chip">
          {sectionOf(q)} · Q{q.number}
          {q.subsection ? ` ${q.subsection.startsWith("(") ? q.subsection : `(${q.subsection})`}` : ""}
        </span>
        {q.marks ? (
          <span className="chip">
            <Target size={14} /> {q.marks} {q.marks === 1 ? "mark" : "marks"}
          </span>
        ) : null}
      </div>
      {q.skill && (
        <div className="mb-3 rounded-2xl border border-line bg-card-2 p-3.5 text-[0.95rem]">
          <p className="text-xs font-bold text-lilac flex items-center gap-1.5 mb-1">
            <Crosshair size={14} /> Skill tested
          </p>
          <MathText text={q.skill} block className="text-white" />
        </div>
      )}
      <p className="text-xs font-bold text-muted mb-1">
        Q{n}
        {q.variant && " · Practice question"}
      </p>
      {q.context && <MathText text={q.context} block className="text-muted mb-2 leading-[1.8]" />}
      <MathText text={q.question} block className="font-semibold text-white text-[1.02rem] leading-[1.85]" />
      {q.images?.map((d, k) => (
        <div key={k} className="maths-notes mt-3">
          <MathsFigure d={d} />
        </div>
      ))}
      {q.note && (
        <p className="mt-2 text-xs text-muted flex gap-1.5">
          <Languages size={14} className="flex-none mt-0.5 text-lilac" /> {q.note}
        </p>
      )}

      {q.figure && (
        <div className="mt-3 rounded-2xl border border-line bg-card-2 p-3.5 text-[0.95rem]">
          <p className="text-xs font-bold text-lilac flex items-center gap-1.5 mb-1">
            <Shapes size={14} /> The figure in the paper
          </p>
          <MathText text={q.figure} block className="text-muted" />
        </div>
      )}

      <button onClick={() => setOpen((o) => !o)} className={`btn btn-sm mt-4 ${open ? "btn-ghost" : ""}`} aria-expanded={open}>
        {open ? <EyeOff size={15} /> : <Eye size={15} />} {open ? "Hide answer" : "Show answer and working"}
      </button>

      {open && (
        <div className="mt-4 space-y-3">
          <div className="rounded-2xl p-4 bg-card-2 border border-gold/60">
            <p className="text-xs font-bold text-gold mb-1">Answer</p>
            <MathText text={q.answer} block className="font-bold text-white" />
            {q.answerImage && (
              <div className="maths-notes mt-3">
                <MathsFigure d={q.answerImage} />
              </div>
            )}
            {q.answerNote && <p className="mt-2 text-xs text-muted">{q.answerNote}</p>}
          </div>
          {q.explanation && (
            <div className="rounded-2xl p-4 bg-card-2 border border-line">
              <p className="text-xs font-bold text-lilac mb-1">Why</p>
              <MathText text={q.explanation} block className="text-[0.97rem] leading-[1.8]" />
            </div>
          )}
          {steps.length > 0 && (
            <div className="rounded-2xl p-4 bg-card-2 border border-lilac/60">
              <p className="text-xs font-bold text-lilac mb-1">Step-by-step working</p>
              <ol className="m-steps list-decimal pl-6 text-[0.97rem] leading-[1.8]">
                {steps.map((s, i) => (
                  <li key={i}>
                    <MathText text={s} />
                  </li>
                ))}
              </ol>
            </div>
          )}
          {q.marking.length > 0 && (
            <details className="rounded-2xl p-4 bg-card border border-line group">
              <summary className="text-xs font-bold text-gold cursor-pointer list-none flex items-center gap-1.5">
                <ChevronDown size={14} className="transition-transform group-open:rotate-180" /> How marks are awarded
              </summary>
              <ul className="mt-2 space-y-1.5 text-[0.93rem] text-muted">
                {q.marking.map((m, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-gold">•</span>
                    <MathText text={m} />
                  </li>
                ))}
              </ul>
              {q.markingNote && <p className="mt-2 text-xs text-faint">{q.markingNote}</p>}
            </details>
          )}
          {typeof q.facility === "number" && (
            <p className="text-sm text-muted flex gap-2">
              <Users size={16} className="text-lilac flex-none mt-0.5" />
              In the exam, {q.facility}% of students answered this correctly.
            </p>
          )}
          {also.length > 0 && (
            <p className="text-sm text-muted flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link2 size={15} className="text-lilac" /> Also uses:
              {also.map((a) => (
                <Link key={a.href} href={a.href} className="text-lilac underline underline-offset-4 hover:text-white">
                  {a.label}
                </Link>
              ))}
            </p>
          )}
          {q.source && (
            <p className="text-xs text-faint flex gap-1.5">
              <Info size={13} className="flex-none mt-0.5" /> {q.source}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

/** A chapter's Mathematics past-paper questions, grouped by paper and part, with the working for the student's pathway. */
export function MathsPaperVault({
  papers,
  pathway,
  also,
  nextHref,
  nextLabel,
}: {
  papers: MathsPaper[];
  pathway: string;
  /** "Also uses" links for each question, in the same order as papers. */
  also: PaperLink[][];
  nextHref: string;
  nextLabel: string;
}) {
  const sections = useMemo(() => [...new Set(papers.map(sectionOf))], [papers]);
  const [tab, setTab] = useState<string | null>(null);
  const shown = papers.map((q, i) => ({ q, i })).filter(({ q }) => !tab || sectionOf(q) === tab);

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6" role="tablist">
        {[null, ...sections].map((s) => (
          <button
            key={s ?? "all"}
            role="tab"
            aria-selected={tab === s}
            onClick={() => setTab(s)}
            className={`chip flex-none !py-2 !px-4 !text-sm ${tab === s ? "chip-active" : "hover:!text-white"}`}
          >
            {s ?? "All questions"}
            <span className="opacity-70">{s ? papers.filter((q) => sectionOf(q) === s).length : papers.length}</span>
          </button>
        ))}
      </div>
      {tab && SECTION_NOTE[tab] && <p className="text-sm text-muted -mt-3 mb-4">{SECTION_NOTE[tab]}</p>}
      <ol className="space-y-4 max-w-[860px]">
        {shown.map(({ q, i }, k) => (
          <PaperCard key={`${tab}-${i}`} q={q} n={k + 1} pathway={pathway} also={also[i] ?? []} />
        ))}
      </ol>
      <div className="max-w-[860px] mt-8 rounded-2xl p-6 text-center border border-line bg-card">
        <p className="display text-xl font-bold">Finished these questions?</p>
        <p className="text-sm text-muted mt-1">Try them again on paper before the exam, without looking at the answers.</p>
        <Link href={nextHref} className="btn btn-gold mt-4">
          {nextLabel} <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
