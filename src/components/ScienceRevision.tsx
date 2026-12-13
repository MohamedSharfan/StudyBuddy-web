import Link from "@/components/ui/Link";
import { Brain, CheckSquare, GraduationCap, Layers, ListChecks, ScrollText, Sigma, Sparkles } from "lucide-react";
import { ExamRadar } from "@/components/ExamRadar";
import { MathText } from "@/components/MathText";
import { RevisionBank } from "@/components/RevisionBank";
import type { MathsPaper, MathsQuestion, MathsNotes, RevisionSection } from "@/lib/content";

const T = {
  en: {
    intro: "Everything to remember from this chapter on one page. Read it the night before the exam, then test yourself.",
    key: "Remember these",
    formulae: "Key formulae",
    exam: "For the exam",
    bank: "Formulae, definitions, experiments and common mistakes",
    papers: "In past papers",
    papersSub: (mcq: number, structured: number) => `${mcq} multiple-choice and ${structured} structured questions have come from this chapter. Try them, then open the answer.`,
    answer: "Show answer",
    paper: "Paper",
    part: "Part",
    marks: "marks",
    more: (n: number) => `${n} more in the Past papers tab`,
    checklist: "Can you do these?",
    test: "Now test yourself",
    notes: "Read the notes",
    flashcards: "Flashcards",
    quiz: "Quiz",
    past: "All past papers",
  },
  ta: {
    intro: "இப்பாடத்தில் நினைவில் வைக்க வேண்டிய அனைத்தும் ஒரே பக்கத்தில். பரீட்சைக்கு முந்தைய இரவு வாசித்துவிட்டு, உங்களையே சோதித்துப் பாருங்கள்.",
    key: "இவற்றை நினைவில் வையுங்கள்",
    formulae: "முக்கிய சூத்திரங்கள்",
    exam: "பரீட்சைக்காக",
    bank: "சூத்திரங்கள், வரைவிலக்கணங்கள், பரிசோதனைகள், பொதுவான தவறுகள்",
    papers: "கடந்தகால வினாத்தாள்களில்",
    papersSub: (mcq: number, structured: number) => `இப்பாடத்திலிருந்து ${mcq} பல்தேர்வு வினாக்களும் ${structured} கட்டமைப்பு வினாக்களும் வந்துள்ளன. முயன்று பார்த்துவிட்டு விடையைத் திறவுங்கள்.`,
    answer: "விடையைக் காட்டு",
    paper: "வினாத்தாள்",
    part: "பகுதி",
    marks: "புள்ளிகள்",
    more: (n: number) => `மேலும் ${n} வினாக்கள் கடந்தகால வினாத்தாள் தத்தலில் உள்ளன`,
    checklist: "இவற்றை உங்களால் செய்ய முடியுமா?",
    test: "இப்போது உங்களைச் சோதியுங்கள்",
    notes: "குறிப்புகளை வாசிக்க",
    flashcards: "ஃபிளாஷ் அட்டைகள்",
    quiz: "வினாடி வினா",
    past: "எல்லா கடந்தகால வினாக்கள்",
  },
} as const;

const SHOWN = 8;

function Section({ icon: Icon, title, children }: { icon: typeof Sigma; title: string; children: React.ReactNode }) {
  return (
    <section className="glass p-5 sm:p-6">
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

function Bullets({ items, tone }: { items: string[]; tone?: string }) {
  return (
    <ul className={`grid gap-2.5 ${tone ?? ""}`}>
      {items.map((p, i) => (
        <li key={i} className="flex gap-2.5 leading-relaxed">
          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-gold flex-none" aria-hidden />
          <MathText text={p} />
        </li>
      ))}
    </ul>
  );
}

/** One page to revise a Science chapter: key points, the revision bank and the past-paper questions. */
export function ScienceRevision({
  notes,
  revision,
  papers,
  mcq,
  years,
  lang,
  base,
}: {
  notes: MathsNotes | null;
  revision: RevisionSection[];
  papers: MathsPaper[];
  mcq: MathsQuestion[];
  years: Record<string, number>;
  lang: "en" | "ta";
  base: string;
}) {
  const t = T[lang];
  const s = notes?.summary;
  const ordered = [...papers].sort((a, b) => b.year - a.year || (b.marks ?? 0) - (a.marks ?? 0) || a.number - b.number);
  return (
    <div className="space-y-5 maths-revision">
      <p className="text-sm text-muted max-w-[760px]">{t.intro}</p>

      {s?.points.length ? (
        <Section icon={ListChecks} title={t.key}>
          <Bullets items={s.points} />
        </Section>
      ) : null}

      {s?.formulae.length ? (
        <Section icon={Sigma} title={t.formulae}>
          <Bullets items={s.formulae} />
        </Section>
      ) : null}

      {s?.exam.length ? (
        <Section icon={GraduationCap} title={t.exam}>
          <Bullets items={s.exam} />
        </Section>
      ) : null}

      {revision.length > 0 && (
        <Section icon={Sparkles} title={t.bank}>
          <RevisionBank sections={revision} />
        </Section>
      )}

      {(papers.length > 0 || mcq.length > 0) && (
        <Section icon={ScrollText} title={t.papers}>
          <p className="text-sm text-muted mb-4">{t.papersSub(mcq.length, papers.length)}</p>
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

      {s?.checklist.length ? (
        <Section icon={CheckSquare} title={t.checklist}>
          <Bullets items={s.checklist} />
        </Section>
      ) : null}

      <Section icon={Brain} title={t.test}>
        <div className="flex flex-wrap gap-3">
          <Link href={`${base}/flashcards`} className="btn btn-ghost">
            <Layers size={16} /> {t.flashcards}
          </Link>
          <Link href={`${base}/quiz`} className="btn btn-gold">
            <Brain size={16} /> {t.quiz}
          </Link>
          <Link href={`${base}/past-papers`} className="btn btn-ghost">
            <ScrollText size={16} /> {t.past}
          </Link>
          <Link href={`${base}/notes`} className="btn btn-ghost">
            {t.notes}
          </Link>
        </div>
      </Section>
    </div>
  );
}
