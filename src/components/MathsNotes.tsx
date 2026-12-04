import { AlertTriangle, BookMarked, Eye, GraduationCap, Lightbulb, ListChecks, NotebookPen, PencilLine, Puzzle, Sparkles, Target } from "lucide-react";
import type { MathsBlock, MathsDiagram, MathsNotes as Notes } from "@/lib/content";
import { MathText } from "@/components/MathText";
import { slugify } from "@/components/Markdown";

/** id of a concept heading (used by the reader's contents list). */
export const conceptId = (title: string) => slugify(title);

const STYLE: Record<string, { icon: typeof Lightbulb; cls: string; label: string }> = {
  foundation_reminder: { icon: BookMarked, cls: "m-callout m-callout-remember", label: "Remember first" },
  real_life_example: { icon: Sparkles, cls: "m-callout", label: "Real-life example" },
  rule: { icon: Target, cls: "m-callout m-callout-rule", label: "Rule" },
  tip: { icon: Lightbulb, cls: "m-callout m-callout-tip", label: "Tip" },
  common_mistake: { icon: AlertTriangle, cls: "m-callout m-callout-mistake", label: "Common mistake" },
  exam_tip: { icon: GraduationCap, cls: "m-callout m-callout-exam", label: "Exam tip" },
};

export function MathsFigure({ d }: { d: MathsDiagram }) {
  return (
    <figure className="m-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={d.src} alt={d.alt} width={d.w} height={d.h} loading="lazy" decoding="async" />
      {d.alt && <figcaption>{d.alt}</figcaption>}
    </figure>
  );
}

function Block({ b }: { b: MathsBlock }) {
  if (b.type === "diagram" && "src" in b) return <MathsFigure d={b} />;

  if (b.type === "worked_example" && "steps" in b)
    return (
      <div className="m-worked">
        <p className="m-block-label">
          <NotebookPen size={16} /> {b.label || "Worked example"}
        </p>
        <MathText text={b.question} block className="font-semibold text-white" />
        <ol className="m-steps">
          {b.steps.map((s, i) => (
            <li key={i}>
              <span className="m-step-no">{i + 1}</span>
              <span className="min-w-0">
                <MathText text={s.step} />
                {s.reason && (
                  <span className="m-reason">
                    <MathText text={s.reason} />
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
        {b.answer && (
          <p className="m-answer">
            <span>Answer</span> <MathText text={b.answer} />
          </p>
        )}
      </div>
    );

  if (b.type === "practice" && "question" in b)
    return (
      <div className="m-practice">
        <p className="m-block-label">
          <PencilLine size={16} /> {b.label || "Try it yourself"}
        </p>
        <MathText text={b.question} block className="font-semibold text-white" />
        {b.hint && (
          <details className="m-reveal m-reveal-hint">
            <summary>
              <Puzzle size={15} /> Show a hint
            </summary>
            <div>
              <MathText text={b.hint} block />
            </div>
          </details>
        )}
        <details className="m-reveal">
          <summary>
            <Eye size={15} /> Work it out first, then show the answer
          </summary>
          <div>
            <p className="m-answer !mt-0">
              <span>Answer</span> <MathText text={b.answer} />
            </p>
            {b.solution && (
              <div className="mt-2 text-muted">
                <MathText text={b.solution} block />
              </div>
            )}
          </div>
        </details>
      </div>
    );

  if ("text" in b) {
    if (b.type === "explanation") return <MathText text={b.text} block className="m-explanation" />;
    const st = STYLE[b.type] ?? { icon: ListChecks, cls: "m-callout", label: "" };
    const I = st.icon;
    return (
      <div className={st.cls}>
        <p className="m-block-label">
          <I size={16} /> {b.label || st.label}
        </p>
        <MathText text={b.text} block />
      </div>
    );
  }
  return null;
}

/** A chapter's notes for one pathway: introduction, "remember first", then each concept with its blocks. */
export function MathsNotes({ notes }: { notes: Notes }) {
  return (
    <div className="prose-sb maths-notes">
      {notes.intro && <MathText text={notes.intro} block className="m-intro" />}
      {notes.remember && (
        <div className="m-callout m-callout-remember">
          <p className="m-block-label">
            <BookMarked size={16} /> What to remember first
          </p>
          <MathText text={notes.remember} block />
        </div>
      )}
      {notes.concepts.map((c, i) => (
        <section key={i}>
          <h2 id={conceptId(c.title)}>
            <span className="m-concept-no">{i + 1}</span> {c.title}
          </h2>
          {c.blocks.map((b, k) => (
            <Block key={k} b={b} />
          ))}
        </section>
      ))}
    </div>
  );
}
