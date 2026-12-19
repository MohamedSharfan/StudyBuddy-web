import { BookOpen, CircleAlert, ClipboardCheck, FileText, GraduationCap, Hammer, Languages, ListChecks, MessageSquareQuote, PenLine, Puzzle, Scale, Star } from "lucide-react";
import type { EnWritingModule } from "@/lib/english";
import { Activity } from "./Activities";
import { Block } from "./Blocks";
import { Builder } from "./Builders";
import { Chart } from "./Chart";
import { LayoutPreview } from "./LayoutPreview";
import { PracticeArea } from "./PracticeArea";
import { Rich, RichParagraphs } from "./Rich";
import "../tamil/lesson.css";
import "./english.css";

const PARTS = [
  { id: "intro", title: "What it is", icon: BookOpen },
  { id: "exam", title: "In the exam", icon: GraduationCap },
  { id: "structure", title: "Structure", icon: Puzzle },
  { id: "words", title: "Useful words", icon: Languages },
  { id: "patterns", title: "Sentence patterns", icon: MessageSquareQuote },
  { id: "guided", title: "Guided practice", icon: ListChecks },
  { id: "builder", title: "Build your answer", icon: Hammer },
  { id: "models", title: "Model answers", icon: FileText },
  { id: "practice", title: "Write on your own", icon: PenLine },
  { id: "marking", title: "How it is marked", icon: Scale },
  { id: "mistakes", title: "Common mistakes", icon: CircleAlert },
  { id: "checklist", title: "Final checklist", icon: ClipboardCheck },
] as const;

export const moduleHeadings = (w: EnWritingModule) =>
  PARTS.filter((p) => partShown(w, p.id)).map((p) => ({ depth: 2, text: p.title, id: `w-${p.id}` }));

function partShown(w: EnWritingModule, id: (typeof PARTS)[number]["id"]) {
  if (id === "words") return w.vocabulary.length > 0;
  if (id === "patterns") return w.patterns.length > 0;
  if (id === "guided") return w.guided.length > 0;
  if (id === "models") return w.models.length > 0;
  if (id === "practice") return w.practice.length > 0;
  if (id === "mistakes") return w.mistakes.length > 0;
  return true;
}

/** A Writing Skills module: from the exam pattern and the structure to building, checking and writing an answer alone. */
export function WritingModule({ module: w }: { module: EnWritingModule }) {
  const template = w.builder.kind === "template" ? w.builder : null;
  let n = 0;
  const Part = ({ id, children, sub }: { id: (typeof PARTS)[number]["id"]; children: React.ReactNode; sub?: string }) => {
    if (!partShown(w, id)) return null;
    const p = PARTS.find((x) => x.id === id)!;
    n += 1;
    return (
      <details open className="en-sec" id={`w-${id}`}>
        <summary>
          <span className="en-sec-kind">
            <p.icon size={15} aria-hidden /> Step {n} of {PARTS.filter((x) => partShown(w, x.id)).length}
          </span>
          <h2>
            <span className="h-num">{n}</span>
            {p.title}
          </h2>
          {sub && <p className="en-sec-sum">{sub}</p>}
        </summary>
        <div className="en-sec-body">{children}</div>
      </details>
    );
  };

  return (
    <div className="prose-sb tl en">
      <nav className="tl-jump" aria-label="Steps">
        {PARTS.filter((p) => partShown(w, p.id)).map((p) => (
          <a key={p.id} href={`#w-${p.id}`}>
            <p.icon size={14} aria-hidden />
            {p.title}
          </a>
        ))}
      </nav>

      <Part id="intro">
        <RichParagraphs text={w.intro} className="tl-intro" />
      </Part>

      <Part id="exam" sub={w.exam.where}>
        <div className="tl-grid two">
          <div className="tl-card">
            <span className="tl-label">Where</span>
            <p>{w.exam.where}</p>
          </div>
          <div className="tl-card">
            <span className="tl-label">Length and marks</span>
            <p>
              {w.exam.words} · {w.exam.marks}
            </p>
          </div>
        </div>
        <p>
          <Rich text={w.exam.pattern} />
        </p>
        {w.asked && w.asked.length > 0 && (
          <div className="en-tablewrap">
            <table>
              <caption>Asked in the O/L exam, 2016–2025 ({w.asked.length})</caption>
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Test</th>
                  <th>Topic</th>
                </tr>
              </thead>
              <tbody>
                {w.asked.map((a) => (
                  <tr key={`${a.year}-${a.option}`}>
                    <td>{a.year}</td>
                    <td>
                      Paper {a.paper} · {a.option}
                    </td>
                    <td>{a.topic}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Part>

      <Part id="structure" sub="Every answer of this kind has these parts, in this order.">
        <ol className="tl-steps">
          {w.structure.map((s) => (
            <li key={s.part}>
              <b>{s.part}</b>
              <br />
              <Rich text={s.what} />
              {s.example && (
                <span className="en-note">
                  e.g. <Rich text={s.example} />
                </span>
              )}
            </li>
          ))}
        </ol>
        {template && (
          <>
            <p className="tl-label">How it looks on paper</p>
            <LayoutPreview layout={template.layout} values={Object.fromEntries(template.fields.map((f) => [f.id, f.example]))} labels={Object.fromEntries(template.fields.map((f) => [f.id, f.label]))} />
          </>
        )}
      </Part>

      <Part id="words">
        <Block
          b={{
            type: "vocab",
            words: w.vocabulary.map((v) => ({ word: v.word, meaning: v.meaning, example: v.example ?? "" })),
          }}
        />
      </Part>

      <Part id="patterns" sub="Ready-made sentence starts. Learn when to use each one, then fill in your own ideas.">
        <Block b={{ type: "expressions", items: w.patterns.map((p) => ({ phrase: p.pattern, use: p.use, example: p.example })) }} />
      </Part>

      <Part id="guided" sub="Short practice, one small step at a time.">
        {w.guided.map((a) => (
          <Activity key={a.id} activity={a} />
        ))}
      </Part>

      <Part id="builder" sub="Build an answer part by part and see it come together.">
        <section className="tl-act en-act" aria-label="Builder">
          <Builder id={`${w.id}-builder`} builder={w.builder} format={w.id} />
        </section>
      </Part>

      <Part id="models" sub="Complete answers written by StudyBuddy. Notice how each part of the structure appears.">
        {w.models.map((m, i) => (
          <details key={i} className="tl-reveal tl-card" open={i === 0}>
            <summary>
              <span>{m.title}</span>
            </summary>
            <div>
              <div className="en-task">
                <Rich text={m.question} />
              </div>
              {m.chart && <Chart chart={m.chart} />}
              <div className="tl-model en-modeltext">
                <Rich text={m.answer} />
              </div>
              {m.notes && m.notes.length > 0 && (
                <ul className="tl-points">
                  {m.notes.map((x, k) => (
                    <li key={k}>
                      <Star size={14} aria-hidden />
                      <span>
                        <Rich text={x} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </details>
        ))}
      </Part>

      <Part id="practice" sub="No help this time. Your draft is saved on this phone.">
        <PracticeArea module={w} />
      </Part>

      <Part id="marking">
        <ul className="en-criteria">
          {w.marking.map((c) => (
            <li key={c.name} className="tl-card">
              <b>
                {c.name}
                {c.marks > 0 && ` · ${c.marks} ${c.marks === 1 ? "mark" : "marks"}`}
              </b>
              <span>
                <Rich text={c.look} />
              </span>
            </li>
          ))}
        </ul>
      </Part>

      <Part id="mistakes">
        <Block b={{ type: "mistakes", items: w.mistakes }} />
      </Part>

      <Part id="checklist" sub="Read your answer once more and tick each point.">
        <Block b={{ type: "remember", items: w.checklist }} />
      </Part>
    </div>
  );
}
