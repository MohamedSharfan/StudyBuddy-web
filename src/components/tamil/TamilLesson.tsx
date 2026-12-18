import type { ReactNode } from "react";
import {
  AlertTriangle, ArrowRight, BookOpen, Bookmark, Check, ChevronDown, Clapperboard, Clock3, Feather, FileText, GraduationCap, Lightbulb,
  ListChecks, MessageSquareQuote, Palette, PenLine, Puzzle, Quote, Search, Sparkles, Target, Users, X,
} from "lucide-react";
import { Markdown } from "@/components/Markdown";
import type { TaTagged, TamilLesson as Lesson, TamilVerse, TamilVisual } from "@/lib/content";
import { TamilActivity } from "./TamilActivity";
import { TaActivityCard } from "./TaActivities";
import { StoryPlayer } from "./StoryPlayer";
import { VerseStudy } from "./VerseStudy";
import { tx } from "./tx";
import "./lesson.css";

type Section = { id: string; title: string; short: string; icon: ReactNode; sub?: string; body: ReactNode };

const YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
const PAPER_NAMES = ["Paper I", "Paper II", "Paper III"];

/** A closed panel for longer reading, opened when needed. */
function More({ title, icon = <BookOpen size={18} aria-hidden />, id, children }: { title: string; icon?: ReactNode; id?: string; children: ReactNode }) {
  return (
    <details className="tl-deep" id={id}>
      <summary lang="en">{icon}{title}<ChevronDown size={18} className="chev" aria-hidden /></summary>
      {children}
    </details>
  );
}

/** An example with coloured parts. */
export function Tagged({ words, className = "" }: { words: TaTagged; className?: string }) {
  return (
    <span className={className}>
      {words.map((w, i) => {
        // No space before closing punctuation or after an opening quote: “சாப்பிடு”, வந்தான்.
        const text = (x: TaTagged[number] | undefined) => (typeof x === "string" ? x : x?.[0] ?? "");
        const next = text(words[i + 1]);
        const space = next && !/^[.,;:?!”’)]/.test(next) && !/[“‘(]$/.test(text(w)) ? " " : "";
        if (typeof w === "string") return <span key={i} className="tw-plain">{tx(w)}{space}</span>;
        return <span key={i}><span className={`tw tone-${w[1]}`}>{tx(w[0])}</span>{space}</span>;
      })}
    </span>
  );
}

function Legend({ legend }: { legend?: TamilVisual["legend"] }) {
  if (!legend) return null;
  return (
    <div className="tl-legend" aria-label="Colour key">
      {Object.entries(legend).map(([tone, label]) => (
        <span key={tone} className={`tone-${tone}`}><i aria-hidden />{label}</span>
      ))}
    </div>
  );
}

function Callout({ icon, tone, title, children }: { icon: ReactNode; tone?: string; title?: string; children: ReactNode }) {
  return (
    <div className={`tl-callout ${tone ? `tone-${tone}` : ""}`}>
      {icon}
      <div className="min-w-0">
        {title && <b className="tl-callout-title" lang="en">{title}</b>}
        {children}
      </div>
    </div>
  );
}

function Steps({ steps }: { steps: string[] }) {
  return <ol className="tl-steps">{steps.map((s, i) => <li key={i}>{tx(s)}</li>)}</ol>;
}

function Reveal({ q, a, tap = "Answer" }: { q: ReactNode; a: ReactNode; tap?: string }) {
  return (
    <details className="tl-reveal">
      <summary><span className="min-w-0">{q}</span><span className="tl-tap" lang="en">{tap}<ChevronDown size={15} aria-hidden /></span></summary>
      <div>{a}</div>
    </details>
  );
}

const initial = (name: string) => {
  const seg = new Intl.Segmenter("ta", { granularity: "grapheme" });
  return [...seg.segment(name.replace(/^[^\p{L}]+/u, ""))][0]?.segment ?? "?";
};
const TONES = ["a", "b", "c", "d", "e"] as const;

/** How often the topic came in the papers: a cell per year and paper. */
function ExamPattern({ lesson }: { lesson: Lesson }) {
  const p = lesson.pattern;
  if (!p.total) {
    return <p className="text-muted" lang="en">Not asked directly in the 2016 to 2025 papers, but this skill helps with other questions.</p>;
  }
  const rows = [0, 1, 2].filter((k) => Object.values(p.years).some((y) => y[k] > 0));
  const known = YEARS.filter((y) => y !== 2020 && y !== 2021).length;
  return (
    <>
      <div className="tl-stats">
        <div className="tl-stat"><b>{p.total}</b><span>questions</span></div>
        <div className="tl-stat"><b>{p.asked}/{known}</b><span>years asked</span></div>
        <div className="tl-stat"><b>{p.marks}</b><span>total marks</span></div>
      </div>
      <div className="tl-heat" role="table" aria-label="Questions by year">
        <div className="row" role="row">
          <span />
          {YEARS.map((y) => <span key={y} className="yr" role="columnheader">{String(y).slice(2)}</span>)}
        </div>
        {rows.map((k) => (
          <div className="row" role="row" key={k}>
            <span className="pp" role="rowheader">{["I", "II", "III"][k]}</span>
            {YEARS.map((y) => {
              const n = p.years[y]?.[k] ?? 0;
              const na = y === 2020 || y === 2021;
              return (
                <span key={y} role="cell" className={`cell ${na ? "na" : n ? "on" : ""}`} style={{ ["--n" as string]: Math.min(n, 4) }}
                  aria-label={na ? `${y}: no data` : `${y} ${PAPER_NAMES[k]}: ${n}`}>
                  {na ? "" : n || "·"}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <p className="text-sm text-muted mt-1" lang="en">I, II and III are the three papers. Dashed boxes: the 2020 and 2021 papers are not added yet.</p>
      {p.top.length > 0 && (
        <>
          <h3 className="text-base mt-4 mb-0" lang="en">Asked most often</h3>
          <ul className="tl-often" lang="en">
            {p.top.map((t) => (
              <li key={`${t.paper}-${t.question}`}><b>{PAPER_NAMES[["I", "II", "III"].indexOf(t.paper)]}, Q{t.question}</b>: {t.count} {t.count === 1 ? "time" : "times"}</li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

/** A writing format drawn as a sheet with labelled parts in their places. */
function WritingSheet({ template }: { template: NonNullable<TamilVisual["template"]> }) {
  return (
    <div className={`tl-sheet ${template.kind}`} role="img" aria-label={template.title ?? "Writing layout"}>
      {template.title && <h4>{template.title}</h4>}
      {template.blocks.map((b, i) => (
        <div key={i} className={`zone ${b.align ?? "full"} ${b.size ?? ""}`}>
          <em>{i + 1}. {b.label}</em>
          {tx(b.text)}
        </div>
      ))}
    </div>
  );
}

/** Who is related to whom: people on a circle, labelled lines between them. */
function RelationMap({ relations }: { relations: NonNullable<TamilVisual["relations"]> }) {
  const names = [...new Set(relations.flatMap((r) => [r.from, r.to]))];
  const cx = 320, cy = 200, rx = 225, ry = 140;
  const pos = new Map(names.map((n, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / names.length;
    return [n, { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) }];
  }));
  return (
    <div className="tl-rel tl-card">
      <svg viewBox="0 0 640 400" role="img" aria-label="Character relationship map">
        {relations.map((r, i) => {
          const a = pos.get(r.from)!, b = pos.get(r.to)!;
          // Two labels on the same pair of people (A → B and B → A) sit at a third and two thirds of the line.
          const pair = (x: { from: string; to: string }) => [x.from, x.to].sort().join("|");
          const same = relations.filter((x) => pair(x) === pair(r));
          const t = same.length > 1 ? (same.indexOf(r) === 0 ? 0.3 : 0.7) : 0.5;
          const mx = a.x + (b.x - a.x) * t, my = a.y + (b.y - a.y) * t;
          const w = Math.min(200, r.label.length * 8.5 + 16);
          return (
            <g key={i}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--line-strong)" strokeWidth="2.5" strokeDasharray={i % 2 ? "6 5" : undefined} />
              <rect x={mx - w / 2} y={my - 12} width={w} height="24" rx="12" fill="var(--card)" stroke="var(--line-strong)" />
              <text x={mx} y={my + 5} textAnchor="middle" fontSize="12.5" fill="var(--p-text)">{r.label}</text>
            </g>
          );
        })}
        {names.map((n) => {
          const { x, y } = pos.get(n)!;
          const w = Math.min(190, n.length * 10 + 26);
          return (
            <g key={n}>
              <rect x={x - w / 2} y={y - 19} width={w} height="38" rx="19" fill="var(--p-accent)" />
              <text x={x} y={y + 6} textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--bg)">{n}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function GrammarVisuals({ v }: { v: TamilVisual }) {
  return (
    <>
      {v.concepts?.length ? (
        <div className={`tl-grid ${v.concepts.length > 2 ? "two" : ""}`}>
          {v.concepts.map((c, i) => (
            <div key={i} className={`tl-card tl-concept tone-${c.tone ?? TONES[i % 5]}`}>
              <h3>{c.name}{c.ask && <span className="tl-ask">{c.ask}</span>}</h3>
              <p>{tx(c.text)}</p>
              {c.example && <div className="tl-example t-sentence"><Tagged words={c.example} /></div>}
              {c.note && <p className="text-sm text-muted">{tx(c.note)}</p>}
            </div>
          ))}
        </div>
      ) : null}
      {v.table && (
        <div className="tl-table-wrap">
          <table className="tl-table">
            {v.table.caption && <caption>{v.table.caption}</caption>}
            <thead><tr>{v.table.head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
            <tbody>
              {v.table.rows.map((r, i) => (
                <tr key={i}>{r.map((cell, j) => <td key={j}>{typeof cell === "string" ? tx(cell) : <Tagged words={cell} />}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Flow({ flow }: { flow: NonNullable<TamilVisual["flow"]> }) {
  return (
    <div className="tl-flow">
      {flow.map((f, i) => (
        <div key={i} className="tl-flow-q">
          <b>{i + 1}. {tx(f.q)}</b>
          <div className="tl-flow-ans">
            {f.no ? (
              <>
                <div className="tl-yes"><b lang="en"><Check size={15} aria-hidden />Yes</b>{tx(f.yes)}</div>
                <div className="tl-no"><b lang="en"><X size={15} aria-hidden />No</b>{tx(f.no)}</div>
              </>
            ) : (
              <div className="tl-yes" style={{ gridColumn: "1 / -1" }}><b><ArrowRight size={15} aria-label="Then" /></b>{tx(f.yes)}</div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function ExampleCards({ lesson, v }: { lesson: Lesson; v: TamilVisual | null }) {
  return (
    <>
      <Legend legend={v?.legend} />
      {v?.tagged?.map((t, i) => (
        <div key={i} className="tl-card">
          <div className="t-sentence"><Tagged words={t.words} /></div>
          {t.note && <p className="text-sm text-muted mt-1">{tx(t.note)}</p>}
        </div>
      ))}
      {v?.splits?.length ? (
        <div className="tl-grid two">
          {v.splits.map((s, i) => (
            <div key={i} className="tl-card">
              <div className="tl-split">
                <span className="whole">{s.whole}</span><span className="op">=</span>
                {s.parts.map((p, k) => (
                  <span key={k} className="inline-flex items-center gap-2">
                    {k > 0 && <span className="op">+</span>}
                    {typeof p === "string" ? <span>{p}</span> : <span className={`tw tone-${p[1]}`}>{p[0]}</span>}
                  </span>
                ))}
              </div>
              {s.rule && <p className="text-sm text-muted mt-2 mb-0">{tx(s.rule)}</p>}
            </div>
          ))}
        </div>
      ) : null}
      {lesson.examples.length > 0 && (
        <div className="tl-grid two">
          {lesson.examples.map((e, i) => (
            <div key={i} className="tl-card">
              {e.label && <span className="tl-label">{e.label}</span>}
              <p className="font-bold" style={{ color: "var(--p-head)", whiteSpace: "pre-line" }}>{tx(e.text)}</p>
              {e.note && <p className="text-sm text-muted">{tx(e.note)}</p>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function Traps({ lesson }: { lesson: Lesson }) {
  return (
    <>
      {lesson.pairs.length > 0 && (
        <div className="grid gap-2">
          {lesson.pairs.map((p, i) => (
            <div key={i} className="tl-pair">
              <div className="bad"><b lang="en"><X size={15} aria-hidden />Wrong</b><br />{tx(p.incorrect)}</div>
              <div className="good"><b lang="en"><Check size={15} aria-hidden />Right</b><br />{tx(p.correct)}</div>
            </div>
          ))}
        </div>
      )}
      {lesson.confused.length > 0 && (
        <div className="tl-grid two">
          {lesson.confused.map((c, i) => (
            <div key={i} className="tl-card">
              <span className="tl-label" lang="en"><Puzzle size={14} aria-hidden />Don’t mix up</span>
              <h3 className="m-0 mt-1 text-base" style={{ color: "var(--p-head)" }}>{tx(c.concepts)}</h3>
              <p className="text-sm mb-0">{tx(c.difference)}</p>
            </div>
          ))}
        </div>
      )}
      {lesson.mistakes.length > 0 && (
        <Callout icon={<AlertTriangle size={20} aria-hidden />} tone="c" title="Mistakes students often make">
          <ul>{lesson.mistakes.map((m, i) => <li key={i}>{tx(m)}</li>)}</ul>
        </Callout>
      )}
    </>
  );
}

function ExamSection({ lesson }: { lesson: Lesson }) {
  return (
    <>
      <ExamPattern lesson={lesson} />
      {lesson.guidance && <Callout icon={<GraduationCap size={20} aria-hidden />} title="How it is asked"><p>{tx(lesson.guidance)}</p></Callout>}
      {lesson.tips.length > 0 && (
        <Callout icon={<Target size={20} aria-hidden />} tone="d" title="To get full marks">
          <ul>{lesson.tips.map((t, i) => <li key={i}>{tx(t)}</li>)}</ul>
        </Callout>
      )}
    </>
  );
}

function TrySection({ lesson }: { lesson: Lesson }) {
  return (
    <>
      {lesson.tryYourself.map((q, i) => (
        <Reveal key={i} q={<>{i + 1}. {tx(q.question)}</>} a={<p className="m-0" style={{ whiteSpace: "pre-line" }}>{tx(q.answer)}</p>} />
      ))}
      {lesson.practice && (
        <More title="Writing practice with model answers" icon={<PenLine size={18} aria-hidden />}>
          <Markdown>{lesson.practice}</Markdown>
        </More>
      )}
    </>
  );
}

function ReviseSection({ lesson }: { lesson: Lesson }) {
  const items = lesson.quick.length ? lesson.quick : lesson.remember;
  return (
    <>
      {items.length > 0 && (
        <div className="tl-card">
          <span className="tl-label" lang="en"><ListChecks size={15} aria-hidden />Read once before the exam</span>
          <ul className="mt-2 mb-0">{items.map((q, i) => <li key={i}>{tx(q)}</li>)}</ul>
        </div>
      )}
      {lesson.vocab.length > 0 && (
        <>
          <h3 className="text-base mt-4 mb-1" lang="en">Key words</h3>
          <TamilActivity kind="words" words={lesson.vocab} />
          <div className="tl-table-wrap">
            <table className="tl-table">
              <thead lang="en"><tr><th>Word</th><th>Meaning</th></tr></thead>
              <tbody>{lesson.vocab.map((v, i) => <tr key={i}><td className="font-bold">{tx(v.term)}</td><td>{tx(v.meaning)}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      )}
      {lesson.didYouKnow && <Callout icon={<Lightbulb size={20} aria-hidden />} tone="b" title="Did you know?"><p>{tx(lesson.didYouKnow)}</p></Callout>}
    </>
  );
}

function Glance({ lesson, v, exam }: { lesson: Lesson; v: TamilVisual | null; exam?: string }) {
  return (
    <>
      {v?.intro && <p className="tl-intro">{tx(v.intro)}</p>}
      {!v?.intro && lesson.explanation && <p className="tl-intro">{tx(lesson.explanation)}</p>}
      {lesson.facts.length > 0 && (
        <div className="tl-grid two">
          {lesson.facts.map((f, i) => (
            <div key={i} className="tl-card">
              <span className="tl-label">{f.label}</span>
              <p className="m-0" style={{ color: "var(--p-head)" }}>{tx(f.value)}</p>
            </div>
          ))}
        </div>
      )}
      {lesson.rule && (
        <div className="tl-rule">
          <span className="tl-label" lang="en"><Sparkles size={15} aria-hidden />{lesson.kind === "grammar" ? "Golden rule" : "Key rule"}</span>
          <p>{tx(lesson.rule)}</p>
        </div>
      )}
      {(exam || v?.exam) && (
        <Callout icon={<Clock3 size={20} aria-hidden />} tone="b" title="In the exam"><p>{tx(v?.exam ?? exam ?? "")}</p></Callout>
      )}
      {lesson.remember.length > 0 && (
        <div className="tl-card">
          <span className="tl-label" lang="en"><Bookmark size={15} aria-hidden />Remember</span>
          <ul className="tl-points">{lesson.remember.map((r, i) => <li key={i}><Bookmark size={14} aria-hidden /><span>{tx(r)}</span></li>)}</ul>
        </div>
      )}
    </>
  );
}

function examLine(lesson: Lesson) {
  const p = lesson.pattern;
  if (!p.total) return "";
  const parts = Object.entries(p.papers).filter(([, n]) => n).map(([k, n]) => `${PAPER_NAMES[["Paper I", "Paper II", "Paper III"].indexOf(k)]}: ${n}`);
  return `From 2016 to 2025: ${p.total} questions (${parts.join(", ")}), asked in ${p.asked} years.`;
}

/** The sections of a lesson, in study order. Only sections with content are shown. */
export function lessonSections(lesson: Lesson, verses?: TamilVerse[]): Section[] {
  const v = lesson.visual;
  const s: (Section | false)[] = [];
  const exam = examLine(lesson);
  const hasExamples = Boolean(v?.tagged?.length || v?.splits?.length || lesson.examples.length);
  const hasActivities = Boolean(v?.activities?.length || lesson.pairs.length);
  const hasTraps = Boolean(lesson.pairs.length || lesson.confused.length || lesson.mistakes.length);

  s.push({ id: "glance", title: "At a glance", short: "Summary", icon: <Sparkles size={15} />, body: <Glance lesson={lesson} v={v} exam={exam} /> });

  if (lesson.kind === "grammar") {
    s.push(Boolean(v?.concepts?.length || v?.table) && { id: "concepts", title: "Understand it simply", short: "Concepts", icon: <Palette size={15} />, sub: "Each type has its own colour. Look for the same colour in the examples.", body: <><Legend legend={v?.legend} /><GrammarVisuals v={v!} /></> });
    s.push(Boolean(v?.flow?.length || lesson.steps.length) && { id: "identify", title: "How to identify it", short: "How to", icon: <Search size={15} />, sub: "In the exam, think in this order.", body: v?.flow?.length ? <><Flow flow={v.flow} />{lesson.steps.length > 0 && <More title="Step by step" icon={<ListChecks size={18} aria-hidden />}><Steps steps={lesson.steps} /></More>}</> : <Steps steps={lesson.steps} /> });
    s.push(hasExamples && { id: "examples", title: "Examples", short: "Examples", icon: <Feather size={15} />, body: <ExampleCards lesson={lesson} v={v} /> });
  }

  if (lesson.kind === "literature") {
    s.push(Boolean(v?.story) && { id: "story", title: "Watch the story", short: "Cartoon", icon: <Clapperboard size={15} />, sub: "Press Watch cartoon. The scenes play on their own; you can pause any time.", body: <StoryPlayer story={v!.story!} /> });
    s.push(Boolean(lesson.summary || v?.timeline?.length) && { id: "summary", title: v?.timeline?.length ? "Events in order" : "Lesson summary", short: "Story", icon: <Clock3 size={15} />, body: (
      <>
        {v?.timeline?.length ? (
          <ol className="tl-timeline">{v.timeline.map((t, i) => <li key={i}><b>{tx(t.title)}</b>{tx(t.text)}</li>)}</ol>
        ) : null}
        {lesson.summary && (v?.timeline?.length ? <More title="Full summary"><p>{tx(lesson.summary)}</p></More> : <div className="tl-card"><p>{tx(lesson.summary)}</p></div>)}
      </>
    ) });
    s.push(Boolean(v?.map?.length) && { id: "structure", title: "How it is built", short: "Structure", icon: <ListChecks size={15} />, body: (
      <div className="tl-grid two">{v!.map!.map((m, i) => <div key={i} className="tl-card tl-concept"><h3>{m.label}</h3><p className="mb-0">{tx(m.text)}</p></div>)}</div>
    ) });
    s.push(Boolean(lesson.characters.length || v?.relations?.length) && { id: "characters", title: "Characters", short: "Characters", icon: <Users size={15} />, body: (
      <>
        {v?.relations?.length ? <RelationMap relations={v.relations} /> : null}
        <div className="tl-grid two">
          {lesson.characters.map((c, i) => (
            <div key={i} className="tl-card">
              <div className="tl-person">
                <span className="tl-avatar" aria-hidden>{initial(c.name)}</span>
                <h3>{c.name}</h3>
              </div>
              <p className="tl-person-text">{tx(c.description)}</p>
            </div>
          ))}
        </div>
      </>
    ) });
    s.push(Boolean(verses?.length) && { id: "verses", title: "Poems and meanings", short: "Poems", icon: <BookOpen size={15} />, sub: "Original text, word meanings, line-by-line meaning and literary devices.", body: <VerseStudy verses={verses!} /> });
    s.push(lesson.themes.length > 0 && { id: "themes", title: "Themes", short: "Themes", icon: <Target size={15} />, body: (
      <ul className="tl-points">{lesson.themes.map((t, i) => <li key={i}><Target size={14} aria-hidden /><span>{tx(t)}</span></li>)}</ul>
    ) });
    s.push(lesson.passages.length > 0 && { id: "quotes", title: "Key quotations", short: "Quotations", icon: <Quote size={15} />, sub: "For ‘explain with context’ questions. Try explaining each one yourself first.", body: (
      <>{lesson.passages.map((p, i) => <Reveal key={i} tap="Explain" q={<span className="tl-quote">{p.quote}</span>} a={<p className="m-0">{tx(p.explanation)}</p>} />)}</>
    ) });
    s.push(lesson.features.length > 0 && { id: "features", title: "Literary devices", short: "Devices", icon: <Feather size={15} />, body: (
      <div className="tl-grid two">{lesson.features.map((f, i) => <div key={i} className="tl-card tl-concept"><h3>{tx(f.feature)}</h3><p className="mb-0">{tx(f.example)}</p></div>)}</div>
    ) });
  }

  if (lesson.kind === "writing") {
    s.push(Boolean(v?.template) && { id: "format", title: "Page layout", short: "Layout", icon: <FileText size={15} />, sub: "See where each part goes on the page.", body: <WritingSheet template={v!.template!} /> });
    s.push(lesson.steps.length > 0 && { id: "steps", title: "Write it step by step", short: "Steps", icon: <ListChecks size={15} />, sub: "Tick each part when you have written it.", body: <TamilActivity kind="plan" steps={lesson.steps} /> });
    s.push(Boolean(v?.phrases?.length) && { id: "phrases", title: "Useful phrases", short: "Phrases", icon: <MessageSquareQuote size={15} />, body: (
      <div className="tl-grid two">{v!.phrases!.map((p, i) => <div key={i} className="tl-card tl-concept"><h3>{p.title}</h3><ul className="mb-0">{p.items.map((x, k) => <li key={k}>{tx(x)}</li>)}</ul></div>)}</div>
    ) });
    s.push(lesson.examples.length > 0 && { id: "examples", title: "Examples", short: "Examples", icon: <Feather size={15} />, body: <ExampleCards lesson={lesson} v={null} /> });
    s.push(lesson.models.length > 0 && { id: "models", title: "Model answers", short: "Models", icon: <PenLine size={15} />, sub: "Full answers to past-paper questions. Plan your own answer first, then compare.", body: (
      <>{lesson.models.map((m, i) => (
        <Reveal key={i} tap="Model answer" q={<><span className="tl-label">{m.year} · {m.ref}{m.marks ? ` · ${m.marks} marks` : ""}</span><br />{m.question}</>} a={
          <>
            <p className="tl-model">{tx(m.answer)}</p>
            {m.points.length > 0 && <div className="tl-card"><span className="tl-label" lang="en"><ListChecks size={15} aria-hidden />Points that earn marks</span><ul className="mb-0">{m.points.map((p, k) => <li key={k}>{tx(p)}</li>)}</ul></div>}
            {m.label && <p className="text-xs text-muted">{m.label}</p>}
          </>
        } />
      ))}</>
    ) });
  }

  s.push(hasActivities && { id: "play", title: "Practice games", short: "Games", icon: <Puzzle size={15} />, sub: "Questions you miss come back at the end of the round.", body: (
    <>
      {v?.activities?.map((a, i) => <TaActivityCard key={i} activity={a} />)}
      {lesson.pairs.length > 0 && <TamilActivity kind="correct" pairs={lesson.pairs} />}
    </>
  ) });
  s.push(hasTraps && { id: "traps", title: "Watch out: common mistakes", short: "Mistakes", icon: <AlertTriangle size={15} />, body: <Traps lesson={lesson} /> });
  s.push({ id: "exam", title: "In the exam", short: "Exam", icon: <GraduationCap size={15} />, body: <ExamSection lesson={lesson} /> });
  s.push(Boolean(lesson.tryYourself.length || lesson.practice) && { id: "try", title: "Try it yourself", short: "Try it", icon: <PenLine size={15} />, sub: "Say the answer in your head first, then open it to check.", body: <TrySection lesson={lesson} /> });
  s.push(Boolean(lesson.quick.length || lesson.remember.length || lesson.vocab.length || lesson.didYouKnow) && { id: "revise", title: "Quick revision", short: "Revision", icon: <ListChecks size={15} />, body: <ReviseSection lesson={lesson} /> });
  return s.filter(Boolean) as Section[];
}

export function lessonHeadings(lesson: Lesson, verses?: TamilVerse[]) {
  const list = lessonSections(lesson, verses).map((x) => ({ depth: 2, text: x.title, id: `ta-${x.id}` }));
  if (lesson.deep) list.push({ depth: 2, text: "Full textbook explanation", id: "ta-deep" });
  return list;
}

/** A Tamil Grammar topic, Literature lesson or Writing skill, as a sequence of short visual sections. */
export function TamilLesson({ lesson, verses }: { lesson: Lesson; verses?: TamilVerse[] }) {
  const sections = lessonSections(lesson, verses);
  return (
    <div className="prose-sb tl" lang="ta">
      <nav className="tl-jump" aria-label="Jump to a section">
        {sections.map((x) => <a key={x.id} href={`#ta-${x.id}`}>{x.icon}{x.short}</a>)}
      </nav>
      {sections.map((x, i) => (
        <section key={x.id} aria-labelledby={`ta-${x.id}`}>
          <h2 id={`ta-${x.id}`} className="tl-h"><span className="h-num">{i + 1}</span>{x.title}</h2>
          {x.sub && <p className="tl-sub">{x.sub}</p>}
          {x.body}
        </section>
      ))}
      {lesson.deep && (
        <More id="ta-deep" title="Full textbook explanation">
          <Markdown>{lesson.deep}</Markdown>
        </More>
      )}
    </div>
  );
}

