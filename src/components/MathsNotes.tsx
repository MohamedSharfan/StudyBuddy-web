import { AlertTriangle, BookMarked, Eye, GraduationCap, Lightbulb, PencilLine, Puzzle, Sparkles, Target } from "lucide-react";
import type { MathsBlock, MathsDiagram, MathsNotes as Notes } from "@/lib/content";
import { MathText } from "@/components/MathText";
import { slugify } from "@/components/Markdown";

/** id of a concept heading (used by the reader's contents list). */
export const conceptId = (title: string) => slugify(title);

/** Boxes in the notes, styled like the other subjects' notes: one card style, a gold icon and a bold label. */
const BOX: Record<string, { icon: typeof Lightbulb; label: string; strong?: boolean }> = {
  foundation_reminder: { icon: BookMarked, label: "Remember" },
  real_life_example: { icon: Sparkles, label: "Real-life example" },
  rule: { icon: Target, label: "Rule", strong: true },
  tip: { icon: Lightbulb, label: "Tip" },
  common_mistake: { icon: AlertTriangle, label: "Common mistake" },
  exam_tip: { icon: GraduationCap, label: "Exam tip" },
};

function Label({ icon: I, children }: { icon: typeof Lightbulb; children: React.ReactNode }) {
  return (
    <p className="m-label">
      <I size={17} className="content-marker" aria-hidden />
      {children}
    </p>
  );
}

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
      <div className="m-box">
        <h3 className="m-example-title">{b.label || "Example"}</h3>
        <MathText text={b.question} block className="m-question" />
        <ol className="m-steps">
          {b.steps.map((s, i) => (
            <li key={i}>
              <MathText text={s.step} />
              {s.reason && (
                <span className="m-reason">
                  <MathText text={s.reason} />
                </span>
              )}
            </li>
          ))}
        </ol>
        {b.answer && (
          <p className="m-answer">
            <strong>Answer:</strong> <MathText text={b.answer} />
          </p>
        )}
      </div>
    );

  if (b.type === "practice" && "question" in b)
    return (
      <div className="m-box">
        <Label icon={PencilLine}>{b.label || "Try it yourself"}</Label>
        <MathText text={b.question} block className="m-question" />
        <div className="flex flex-wrap gap-2 items-start mt-3">
          {b.hint && (
            <details className="m-reveal">
              <summary className="btn btn-sm btn-ghost">
                <Puzzle size={15} /> Hint
              </summary>
              <div className="m-reveal-body">
                <MathText text={b.hint} block />
              </div>
            </details>
          )}
          <details className="m-reveal">
            <summary className="btn btn-sm">
              <Eye size={15} /> Show answer
            </summary>
            <div className="m-reveal-body">
              <p className="text-xs font-bold text-gold !m-0">Answer</p>
              <MathText text={b.answer} block className="font-bold text-white" />
              {b.solution && <MathText text={b.solution} block className="mt-1" />}
            </div>
          </details>
        </div>
      </div>
    );

  if ("text" in b) {
    if (b.type === "explanation") return <MathText text={b.text} block />;
    const box = BOX[b.type];
    if (!box) return <MathText text={b.text} block />;
    return (
      <div className={`m-box ${box.strong ? "m-box-rule" : ""}`}>
        <Label icon={box.icon}>{b.label || box.label}</Label>
        <MathText text={b.text} block />
      </div>
    );
  }
  return null;
}

/** A chapter's notes for one pathway, laid out like the other subjects: numbered headings (1.1, 1.2 …), text, boxes and pictures. */
export function MathsNotes({ notes, chapter }: { notes: Notes; chapter: number }) {
  return (
    <div className="prose-sb maths-notes">
      {notes.intro && <MathText text={notes.intro} block />}
      {notes.remember && (
        <div className="m-box">
          <Label icon={BookMarked}>Remember first</Label>
          <MathText text={notes.remember} block />
        </div>
      )}
      {notes.concepts.map((c, i) => (
        <section key={i}>
          {i > 0 && <hr />}
          <h2 id={conceptId(c.title)}>
            {chapter}.{i + 1} {c.title}
          </h2>
          {c.blocks.map((b, k) => (
            <Block key={k} b={b} />
          ))}
        </section>
      ))}
    </div>
  );
}
