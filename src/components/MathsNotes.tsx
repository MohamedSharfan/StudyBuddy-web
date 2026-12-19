import {
  AlertTriangle,
  BookMarked,
  BookOpen,
  Calculator,
  CheckSquare,
  Earth,
  Eye,
  FlaskConical,
  GraduationCap,
  Info,
  KeyRound,
  Lightbulb,
  ListChecks,
  Microscope,
  PencilLine,
  Puzzle,
  Shapes,
  ShieldAlert,
  Sigma,
  Sparkles,
  Target,
} from "lucide-react";
import type { MathsBlock, MathsDiagram, MathsNotes as Notes } from "@/lib/content";
import { isNumberColumn } from "@/lib/tables";
import { MathText } from "@/components/MathText";
import "katex/dist/katex.min.css";
import { Markdown } from "@/components/Markdown";
import ExperimentFlow from "@/components/maths/ExperimentFlow";
import { MathsWidget, type MathsWidgetProps } from "@/components/maths/MathsWidget";
import { slugify } from "@/components/Markdown";

/** id of a concept heading (used by the reader's contents list). */
export const conceptId = (title: string) => slugify(title);

/** Boxes in the notes, styled like the other subjects' notes: one card style, a gold icon and a bold label. */
type Tone = "gold" | "violet" | "lilac" | "rose" | "green";
const BOX: Record<string, { icon: typeof Lightbulb; label: string; strong?: boolean; tone?: Tone }> = {
  foundation_reminder: { icon: BookMarked, label: "Remember", tone: "gold" },
  real_life_example: { icon: Sparkles, label: "Real-life example", tone: "green" },
  rule: { icon: Target, label: "Rule", strong: true, tone: "gold" },
  tip: { icon: Lightbulb, label: "Tip", tone: "green" },
  common_mistake: { icon: AlertTriangle, label: "Common mistake", tone: "rose" },
  exam_tip: { icon: GraduationCap, label: "Exam tip", tone: "violet" },
  formula: { icon: Sigma, label: "Formula", strong: true, tone: "gold" },
  theorem: { icon: Shapes, label: "Theorem", strong: true, tone: "gold" },
  definition: { icon: BookOpen, label: "Definition", tone: "lilac" },
  concept: { icon: KeyRound, label: "Key concept", tone: "violet" },
  note: { icon: Info, label: "Important note", tone: "lilac" },
  key_points: { icon: ListChecks, label: "Key points", tone: "gold" },
  summary: { icon: ListChecks, label: "Summary", tone: "gold" },
  example: { icon: Calculator, label: "Example" },
  box: { icon: ListChecks, label: "" },
  did_you_know: { icon: Lightbulb, label: "Did you know?", tone: "green" },
  science_around_you: { icon: Earth, label: "Science around you", tone: "green" },
  observe_it: { icon: Microscope, label: "Observe it", tone: "green" },
  equation: { icon: FlaskConical, label: "Equation", strong: true, tone: "gold" },
};

/**
 * A table from the notes. With head (Science), the first row is the column headings, and tables of 3+ columns
 * become cards on phones (like the other subjects' tables). Without it (Mathematics), the first cell of each row is
 * that row's heading.
 */
function NoteTable({ rows, head, caption }: { rows: string[][]; head?: string[]; caption?: string }) {
  return (
    <div className="table-wrap">
      <table {...(head && head.length >= 3 ? { "data-stack": "" } : {})} {...(isNumberColumn(head?.[0], rows.map((row) => row[0] ?? "")) ? { "data-num": "" } : {})}>
        {caption && <caption className="m-table-caption">{caption}</caption>}
        {head && (
          <thead>
            <tr>
              {head.map((h, k) => (
                <th key={k} scope="col">
                  <MathText text={h} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, k) =>
                k === 0 && !head ? (
                  <th key={k} scope="row">
                    <MathText text={c} />
                  </th>
                ) : (
                  <td key={k} {...(head?.[k] ? { "data-label": head[k] } : {})}>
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

/** A list with a small heading inside an experiment. */
function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="m-exp-part">
      <p className="m-exp-title">{title}</p>
      {children}
    </div>
  );
}
const List = ({ items, ordered }: { items: string[]; ordered?: boolean }) => {
  const T = ordered ? "ol" : "ul";
  return (
    <T className={ordered ? "m-steps" : ""}>
      {items.map((x, i) => (
        <li key={i}>
          <MathText text={x} />
        </li>
      ))}
    </T>
  );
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
  if (b.type === "widget" && "widget" in b) return <MathsWidget {...(b.widget as MathsWidgetProps)} />;

  if (b.type === "experiment" && "aim" in b)
    return (
      <div className="m-box m-experiment">
        <h3 className="m-example-title flex items-center gap-1.5">
          <FlaskConical size={18} className="text-gold flex-none" aria-hidden /> {b.label}
        </h3>
        <p className="!mt-1">
          <strong>Aim:</strong> <MathText text={b.aim} />
        </p>
        {b.image && <MathsFigure d={b.image} />}
        {b.materials.length > 0 && (
          <Part title="You need">
            <List items={b.materials} />
          </Part>
        )}
        {b.safety.length > 0 && (
          <Part title="Stay safe">
            <p className="m-exp-safety">
              <ShieldAlert size={16} className="flex-none mt-1 text-gold" aria-hidden />
              <MathText text={b.safety.join(" ")} />
            </p>
          </Part>
        )}
        {b.precautions && b.precautions.length > 0 && (
          <Part title="Take care to">
            <List items={b.precautions} />
          </Part>
        )}
        <ExperimentFlow
          lang={/[\u0B80-\u0BFF]/.test(b.aim) ? "ta" : "en"}
          steps={b.steps.map((st, i) => (
            <MathText key={i} text={st} />
          ))}
          results={[
            ...(b.observations ? [{ title: "What you see", node: <Part title="What you see"><MathText text={b.observations} block /></Part> }] : []),
            ...(b.conclusion ? [{ title: "Conclusion", node: <Part title="Conclusion"><MathText text={b.conclusion} block /></Part> }] : []),
            ...(b.explanation ? [{ title: "Why", node: <Part title="Why"><MathText text={b.explanation} block /></Part> }] : []),
            ...(b.tip ? [{ title: "Exam tip", node: <Part title="Exam tip"><MathText text={b.tip} block /></Part> }] : []),
          ]}
        />
      </div>
    );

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
              <MathText text={b.answer} block className="m-answer-value" />
              {b.solution && <MathText text={b.solution} block className="mt-1" />}
            </div>
          </details>
        </div>
      </div>
    );

  if (!("steps" in b) && !("aim" in b) && ("text" in b || "math" in b || "items" in b || "table" in b)) {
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
        {b.table && <NoteTable rows={b.table} head={"head" in b ? b.head : undefined} caption={"caption" in b ? b.caption : undefined} />}
      </>
    );
    if (b.type === "explanation" || !box) return body;
    return (
      <div className={`m-box ${box.strong ? "m-box-rule" : ""} ${box.tone ? `tone-${box.tone}` : ""}`}>
        {(b.label || box.label) && <Label icon={box.icon}>{b.label || box.label}</Label>}
        {body}
      </div>
    );
  }
  return null;
}

/** A list box of the chapter summary. */
function SummaryBox({ icon, label, items, tone }: { icon: typeof Lightbulb; label: string; items: string[]; tone: Tone }) {
  if (!items.length) return null;
  return (
    <div className={`m-box tone-${tone}`}>
      <Label icon={icon}>{label}</Label>
      <List items={items} />
    </div>
  );
}

/** The exam-level version of a topic (Science): collapsed, so the main lesson stays the one thing to read. */
function Deeper({ blocks }: { blocks?: MathsBlock[] }) {
  if (!blocks?.length) return null;
  const ta = /[஀-௿]/.test(JSON.stringify(blocks.slice(0, 3)));
  return (
    <details className="m-more">
      <summary>{ta ? "ஆழமாகக் கற்க: பரீட்சை மட்டக் குறிப்புகள்" : "Go deeper: exam-level notes"}</summary>
      <div className="m-more-body">
        {blocks.map((b, k) => (
          <Block key={k} b={b} />
        ))}
      </div>
    </details>
  );
}

/**
 * A chapter's notes, laid out like the other subjects: numbered headings (1.1, 1.2 …), text, boxes
 * and pictures. Science adds "Before you begin" and a chapter summary.
 */
export function MathsNotes({ notes, chapter }: { notes: Notes; chapter: number }) {
  if (notes.markdown) return <Markdown className="maths-notes" math>{notes.markdown}</Markdown>;
  return (
    <div className="prose-sb maths-notes">
      {notes.intro && <MathText text={notes.intro} block />}
      {notes.remember && (
        <div className="m-box tone-gold">
          <Label icon={BookMarked}>Remember first</Label>
          <MathText text={notes.remember} block />
        </div>
      )}
      {notes.before && notes.before.length > 0 && (
        <section>
          <h2 id="before-you-begin">Before you begin</h2>
          {notes.before.map((b, k) => (
            <Block key={k} b={b} />
          ))}
          <Deeper blocks={notes.beforeDeeper} />
        </section>
      )}
      {notes.concepts.map((c, i) => (
        <section key={i}>
          {(i > 0 || (notes.before?.length ?? 0) > 0) && <hr />}
          <h2 id={conceptId(c.title)} className={c.number?.includes(" ") ? "flex-wrap" : undefined}>
            <span className="h-num">{c.number ?? `${chapter}.${i + 1}`}</span>
            <span>{c.title}</span>
          </h2>
          {c.blocks.map((b, k) => (
            <Block key={k} b={b} />
          ))}
          <Deeper blocks={c.deeper} />
        </section>
      ))}
      {notes.summary && (
        <section>
          <hr />
          <h2 id="chapter-summary">Chapter summary</h2>
          <SummaryBox icon={ListChecks} label="Key points" items={notes.summary.points} tone="gold" />
          <SummaryBox icon={Sigma} label="Key formulae" items={notes.summary.formulae} tone="gold" />
          <SummaryBox icon={GraduationCap} label="For the exam" items={notes.summary.exam} tone="violet" />
          <SummaryBox icon={CheckSquare} label="Can you do these?" items={notes.summary.checklist} tone="green" />
        </section>
      )}
    </div>
  );
}
