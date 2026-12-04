import { AlertTriangle, BookMarked, BookOpen, Calculator, Eye, GraduationCap, Info, KeyRound, Lightbulb, ListChecks, PencilLine, Puzzle, Shapes, Sigma, Sparkles, Target } from "lucide-react";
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
  formula: { icon: Sigma, label: "Formula", strong: true },
  theorem: { icon: Shapes, label: "Theorem", strong: true },
  definition: { icon: BookOpen, label: "Definition" },
  concept: { icon: KeyRound, label: "Key concept" },
  note: { icon: Info, label: "Important note" },
  key_points: { icon: ListChecks, label: "Key points" },
  summary: { icon: ListChecks, label: "Summary" },
  example: { icon: Calculator, label: "Example" },
  box: { icon: ListChecks, label: "" },
};

/** A small table from the notes: the first cell of each row is that row's heading. */
function NoteTable({ rows }: { rows: string[][] }) {
  return (
    <div className="table-wrap">
      <table>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, k) =>
                k === 0 ? (
                  <th key={k} scope="row">
                    <MathText text={c} />
                  </th>
                ) : (
                  <td key={k}>
                    <MathText text={c} />
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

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
        {b.table && <NoteTable rows={b.table} />}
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

  if (!("steps" in b) && ("text" in b || "math" in b || "items" in b || "table" in b)) {
    const box = BOX[b.type];
    const body = (
      <>
        {b.math && <MathText text={b.math} block className="m-formula" />}
        {b.text && <MathText text={b.text} block />}
        {b.items && (
          <ul>
            {b.items.map((it, i) => (
              <li key={i}>
                <MathText text={it} />
              </li>
            ))}
          </ul>
        )}
        {b.table && <NoteTable rows={b.table} />}
      </>
    );
    if (b.type === "explanation" || !box) return body;
    return (
      <div className={`m-box ${box.strong ? "m-box-rule" : ""}`}>
        {(b.label || box.label) && <Label icon={box.icon}>{b.label || box.label}</Label>}
        {body}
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
