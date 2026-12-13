import Link from "@/components/ui/Link";
import { AlertTriangle, BookMarked, Brain, ChevronRight, Layers, Lightbulb, ScrollText, Sigma, Sparkles, Target } from "lucide-react";
import "katex/dist/katex.min.css";
import { ExamRadar } from "@/components/ExamRadar";
import { Markdown } from "@/components/Markdown";
import { MathText } from "@/components/MathText";
import type { MathsFormula, MathsPaper, MathsRevise } from "@/lib/content";

const T = {
  en: {
    intro: "The most important parts of this chapter on one page. Read it the night before the exam, then test yourself.",
    keyPoints: "Remember these",
    rules: "Rules and theorems",
    formulas: "Formulas",
    formulasAll: "Formulas with examples",
    mistakes: "Watch out: common mistakes",
    tips: "Quick tips",
    papers: "In past papers",
    papersSub: (n: number, marks: number) => `${n} past-paper questions (${marks} marks in total). Try them, then open the answer.`,
    answer: "Show answer",
    paper: "Paper",
    part: "Part",
    marks: "marks",
    more: (n: number) => `${n} more questions in the Past papers tab`,
    test: "Now test yourself",
    notes: "Read the notes",
    flashcards: "Flashcards",
    quiz: "Quiz",
    past: "All past papers",
  },
  ta: {
    intro: "இப்பாடத்தின் மிக முக்கியமான பகுதிகள் ஒரே பக்கத்தில். பரீட்சைக்கு முந்தைய இரவு வாசித்துவிட்டு, உங்களையே சோதித்துப் பாருங்கள்.",
    keyPoints: "இவற்றை நினைவில் வையுங்கள்",
    rules: "விதிகளும் தேற்றங்களும்",
    formulas: "சூத்திரங்கள்",
    formulasAll: "எடுத்துக்காட்டுடன் சூத்திரங்கள்",
    mistakes: "கவனம்: பொதுவான தவறுகள்",
    tips: "விரைவு உதவிக் குறிப்புகள்",
    papers: "கடந்தகால வினாத்தாள்களில்",
    papersSub: (n: number, marks: number) => `${n} கடந்தகால வினாக்கள் (மொத்தம் ${marks} புள்ளிகள்). முயன்று பார்த்துவிட்டு விடையைத் திறவுங்கள்.`,
    answer: "விடையைக் காட்டு",
    paper: "வினாத்தாள்",
    part: "பகுதி",
    marks: "புள்ளிகள்",
    more: (n: number) => `மேலும் ${n} வினாக்கள் கடந்தகால வினாத்தாள் தத்தலில் உள்ளன`,
    test: "இப்போது உங்களைச் சோதியுங்கள்",
    notes: "குறிப்புகளை வாசிக்க",
    flashcards: "ஃபிளாஷ் அட்டைகள்",
    quiz: "வினாடி வினா",
    past: "எல்லா கடந்தகால வினாக்கள்",
  },
} as const;

const SHOWN = 10;

function Section({ icon: Icon, title, children, tone = "" }: { icon: typeof Sigma; title: string; children: React.ReactNode; tone?: string }) {
  return (
    <section className={`glass p-5 sm:p-6 ${tone}`}>
      <h2 className="display text-lg font-bold flex items-center gap-2.5 mb-3">
        <span className="grid place-items-center w-8 h-8 rounded-lg bg-card-2 text-gold flex-none">
          <Icon size={17} />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** One page of "what to remember" for a Mathematics chapter: key points, rules, formulas, mistakes and the past-paper questions. */
export function MathsRevision({
  revise,
  formulas,
  papers,
  years,
  lang,
  base,
}: {
  revise: MathsRevise;
  formulas: MathsFormula[];
  papers: MathsPaper[];
  years: Record<string, number>;
  lang: "en" | "ta";
  base: string;
}) {
  const t = T[lang];
  const marks = papers.reduce((n, p) => n + (p.marks ?? 0), 0);
  // most recent first; the longest questions (most marks) matter most, so they come first within a year
  const ordered = [...papers].sort((a, b) => b.year - a.year || (b.marks ?? 0) - (a.marks ?? 0) || a.number - b.number);
  return (
    <div className="space-y-5 maths-revision">
      <p className="text-sm text-muted max-w-[760px]">{t.intro}</p>

      {revise.keyPoints && (
        <Section icon={Target} title={t.keyPoints}>
          <Markdown math>{revise.keyPoints}</Markdown>
        </Section>
      )}

      {revise.rules.length > 0 && (
        <Section icon={BookMarked} title={t.rules}>
          <div className="grid gap-3">
            {revise.rules.map((r, i) => (
              <div key={i} className="rounded-xl bg-card-2/60 p-4">
                <Markdown math>{r}</Markdown>
              </div>
            ))}
          </div>
        </Section>
      )}

      {formulas.length > 0 && (
        <Section icon={Sigma} title={t.formulas}>
          <ul className="grid gap-3">
            {formulas.map((f, i) => (
              <li key={i} className="rounded-xl bg-card-2/60 p-4">
                <p className="font-bold text-sm text-gold">{f.name}</p>
                <div className="mt-1.5 text-[1.05rem]">
                  <MathText text={f.formula} block />
                </div>
              </li>
            ))}
          </ul>
          <Link href={`${base}/formulas`} className="inline-flex items-center gap-1 text-sm font-semibold text-gold mt-3">
            {t.formulasAll} <ChevronRight size={15} />
          </Link>
        </Section>
      )}

      {revise.mistakes.length > 0 && (
        <Section icon={AlertTriangle} title={t.mistakes}>
          <div className="grid gap-3">
            {revise.mistakes.map((m, i) => (
              <div key={i} className="rounded-xl bg-rose-500/10 p-4">
                <Markdown math>{m}</Markdown>
              </div>
            ))}
          </div>
        </Section>
      )}

      {revise.tips.length > 0 && (
        <Section icon={Lightbulb} title={t.tips}>
          <div className="grid gap-3">
            {revise.tips.map((m, i) => (
              <div key={i} className="rounded-xl bg-emerald-500/10 p-4">
                <Markdown math>{m}</Markdown>
              </div>
            ))}
          </div>
        </Section>
      )}

      {papers.length > 0 && (
        <Section icon={Sparkles} title={t.papers}>
          <p className="text-sm text-muted mb-4">{t.papersSub(papers.length, marks)}</p>
          <div className="mb-4">
            <ExamRadar years={years} compact />
          </div>
          <ol className="grid gap-3">
            {ordered.slice(0, SHOWN).map((q, i) => (
              <li key={i} className="rounded-xl bg-card-2/60 p-4">
                <p className="text-xs font-semibold text-muted">
                  {q.year} · {t.paper} {q.paper} · {t.part} {q.part} · Q{q.number}
                  {q.subsection ? `(${q.subsection})` : ""}
                  {q.marks ? ` · ${q.marks} ${t.marks}` : ""}
                </p>
                <div className="mt-1.5">
                  <MathText text={q.question} block />
                </div>
                {q.answer && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm font-semibold text-gold">{t.answer}</summary>
                    <div className="mt-1.5">
                      <MathText text={q.answer} block />
                    </div>
                  </details>
                )}
              </li>
            ))}
          </ol>
          {papers.length > SHOWN && <p className="text-sm text-muted mt-3">{t.more(papers.length - SHOWN)}</p>}
        </Section>
      )}

      <Section icon={Brain} title={t.test}>
        <div className="flex flex-wrap gap-3">
          <Link href={`${base}/flashcards`} className="btn btn-ghost">
            <Layers size={16} /> {t.flashcards}
          </Link>
          <Link href={`${base}/quiz`} className="btn btn-gold">
            <Brain size={16} /> {t.quiz}
          </Link>
          {papers.length > 0 && (
            <Link href={`${base}/past-papers`} className="btn btn-ghost">
              <ScrollText size={16} /> {t.past}
            </Link>
          )}
          <Link href={`${base}/notes`} className="btn btn-ghost">
            {t.notes}
          </Link>
        </div>
      </Section>
    </div>
  );
}
