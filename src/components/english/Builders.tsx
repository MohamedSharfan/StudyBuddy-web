"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Eye, Lightbulb, PenLine, Plus, RotateCcw, Wand2, X } from "lucide-react";
import type { EnBuilder, EnChart } from "@/lib/english";
import { Chart } from "./Chart";
import { LayoutPreview, layoutText } from "./LayoutPreview";
import { Rich } from "./Rich";
import { useActivityMark } from "./progress";
import { WritingPad } from "./WritingPad";

/** The interactive builder of a Writing Skills module. */
export function Builder({ id, builder, format }: { id: string; builder: EnBuilder; format: string }) {
  switch (builder.kind) {
    case "sentence":
      return <SentenceBuilder id={id} b={builder} />;
    case "steps":
      return <StepsBuilder id={id} b={builder} format={format} />;
    case "template":
      return <TemplateBuilder id={id} b={builder} format={format} />;
    case "chart":
      return <ChartBuilder id={id} b={builder} format={format} />;
  }
}

const sentenceEnd = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);

// ── Sentence builder: Subject + Verb + Object, then more and more information ──

/** A sentence-initial word as it reads mid-sentence: "The children" becomes "the children", "I" stays. */
const inSentence = (w: string) => (/^I\b/.test(w) ? w : w.charAt(0).toLowerCase() + w.slice(1));

function SentenceBuilder({ id, b }: { id: string; b: Extract<EnBuilder, { kind: "sentence" }> }) {
  const mark = useActivityMark(id);
  const [level, setLevel] = useState(0);
  const [values, setValues] = useState<Record<string, { text: string; n?: string }>>({});
  const [checked, setChecked] = useState<null | { ok: boolean; msg: string }>(null);
  const [made, setMade] = useState<string[]>([]);
  const [hint, setHint] = useState(false);
  const L = b.levels[level];
  const parts = L.slots.map((s) => values[s.label]?.text?.trim() ?? "");
  const sentence = parts.filter(Boolean).join(" ");
  const complete = parts.every(Boolean);

  function check() {
    mark.tried();
    const subject = values[L.slots[0].label];
    const verb = values[L.slots[1]?.label];
    if (subject?.n && verb?.n && subject.n !== verb.n) {
      setChecked({
        ok: false,
        msg:
          subject.n === "s3"
            ? `With **${inSentence(subject.text)}** (one person or thing), the verb takes **-s**: choose the verb ending in -s.`
            : `With **${inSentence(subject.text)}**, don't add -s to the verb.`,
      });
      return;
    }
    setChecked({ ok: true, msg: `Good sentence. ${L.slots.length} parts: ${L.slots.map((s) => s.label).join(" + ")}.` });
    setMade((m) => [...m, sentenceEnd(sentence[0].toUpperCase() + sentence.slice(1))]);
    if (level === b.levels.length - 1) mark.done();
  }

  // The agreement rule, with this level's own subjects as the examples.
  const subjects = L.slots[0].options;
  const one = subjects.filter((o) => o.n === "s3").map((o) => o.text);
  const many = subjects.filter((o) => o.n === "pl").map((o) => o.text);
  const hintText = `Every slot needs one choice. Then look at the subject: ${one.join(", ")} (one person) take a verb with **-s**; ${many.join(", ")} take the verb without -s.`;

  /** Show answer: keeps what is right, fills the rest, and makes the verb agree with the subject. */
  function show() {
    const next = { ...values };
    L.slots.forEach((s, k) => {
      if (!next[s.label]?.text?.trim()) next[s.label] = s.options[0];
      if (k === 1) {
        const n = next[L.slots[0].label]?.n;
        const cur = next[s.label].text;
        const stem = cur.replace(/(es|s)$/, "");
        // Same verb, right form: reads becomes read, play becomes plays.
        if (n && next[s.label].n !== n)
          next[s.label] = s.options.find((o) => o.n === n && (o.text === stem || o.text.replace(/(es|s)$/, "") === cur || o.text.replace(/(es|s)$/, "") === stem)) ?? s.options.find((o) => o.n === n) ?? next[s.label];
      }
    });
    setValues(next);
    setHint(false);
    // The filled sentence shows in the coloured parts above; Check adds it to the list.
    setChecked(null);
  }

  return (
    <div className="en-builder">
      <div className="en-levels" role="tablist" aria-label="Levels">
        {b.levels.map((l, k) => (
          <button key={k} type="button" role="tab" aria-selected={k === level} className={k === level ? "on" : ""} onClick={() => { setLevel(k); setChecked(null); }}>
            {k + 1}. {l.title}
          </button>
        ))}
      </div>
      <p className="en-instr"><Rich text={L.text} /></p>
      <div className="en-sentence-live" aria-live="polite">
        {L.slots.map((s, k) => (
          <span key={s.label} className="en-spart" style={{ "--tone": `var(--t-${"abcde"[k % 5]})` } as React.CSSProperties}>
            <small>{s.label}</small>
            <b>{values[s.label]?.text || "..."}</b>
          </span>
        ))}
      </div>
      {L.slots.map((s, k) => (
        <div key={s.label} className="en-slot">
          <p className="en-slot-label" style={{ color: `var(--t-${"abcde"[k % 5]})` }}>{s.label}</p>
          <div className="tl-words">
            {s.options.map((o) => (
              <button key={o.text} type="button" aria-pressed={values[s.label]?.text === o.text}
                onClick={() => { setValues({ ...values, [s.label]: o }); setChecked(null); }}>
                {o.text}
              </button>
            ))}
          </div>
          {s.free && (
            <input className="en-input mt-2" placeholder="or type your own" aria-label={`Your own ${s.label}`}
              value={values[s.label] && !s.options.some((o) => o.text === values[s.label].text) ? values[s.label].text : ""}
              onChange={(e) => { setValues({ ...values, [s.label]: { text: e.target.value } }); setChecked(null); }} />
          )}
        </div>
      ))}
      {hint && !checked?.ok && (
        <p className="en-hint">
          <Lightbulb size={15} aria-hidden /> <Rich text={hintText} />
        </p>
      )}
      {checked && (
        <div className={`en-feedback ${checked.ok ? "is-ok" : "is-no"}`} role="status">
          <b>{checked.ok ? <><Check size={16} aria-hidden /> {sentenceEnd(sentence[0].toUpperCase() + sentence.slice(1))}</> : <><X size={16} aria-hidden /> Not yet</>}</b>
          <p><Rich text={checked.msg} /></p>
        </div>
      )}
      <div className="tl-act-foot">
        <div className="flex flex-wrap gap-2">
          {checked && !checked.ok ? (
            <>
              <button type="button" className="tl-btn" onClick={() => setChecked(null)}><RotateCcw size={16} aria-hidden /> Try again</button>
              <button type="button" className="tl-btn ghost" onClick={show}><Eye size={16} aria-hidden /> Show answer</button>
            </>
          ) : (
            <button type="button" className="tl-btn" disabled={!complete} onClick={check}><Check size={16} aria-hidden /> Check my sentence</button>
          )}
          {!checked?.ok && !hint && (
            <button type="button" className="tl-btn ghost" onClick={() => setHint(true)}><Lightbulb size={16} aria-hidden /> Hint</button>
          )}
          {checked?.ok && level < b.levels.length - 1 && (
            <button type="button" className="tl-btn ghost" onClick={() => { setLevel(level + 1); setChecked(null); }}>
              <Plus size={16} aria-hidden /> Add more information
            </button>
          )}
        </div>
      </div>
      {made.length > 0 && (
        <div className="en-preview">
          <p className="tl-label">Your sentences</p>
          <ol className="en-made">{made.map((m, k) => <li key={k}>{m}</li>)}</ol>
          {made.length >= 3 && <p className="en-help">Put three or four of these together and you have a paragraph.</p>}
        </div>
      )}
    </div>
  );
}

// ── Steps: topic, ideas, sentences, paragraphs, the whole answer ──

function StepsBuilder({ id, b, format }: { id: string; b: Extract<EnBuilder, { kind: "steps" }>; format: string }) {
  const mark = useActivityMark(id);
  const all = b.paragraphs.flatMap((p, pi) => p.steps.map((s, si) => ({ ...s, key: `${pi}-${si}` })));
  const [vals, setVals] = useState<Record<string, string>>({});
  const [para, setPara] = useState(0);
  const [edit, setEdit] = useState<string | null>(null);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  // A step with no starter is a title or a copied opening: keep it as typed.
  const sentence = (s: { starter: string; key: string }) => (!vals[s.key]?.trim() ? "" : s.starter ? sentenceEnd(s.starter + vals[s.key]) : vals[s.key].trim());
  const paragraphs = b.paragraphs.map((p, pi) => p.steps.map((s, si) => sentence({ ...s, key: `${pi}-${si}` })).filter(Boolean).join(" ")).filter(Boolean);
  const filled = all.filter((s) => vals[s.key]?.trim()).length;
  const P = b.paragraphs[para];

  if (edit != null)
    return (
      <WritingPad id={id} question={`${b.topic}\n\nYour answer, built step by step. Now improve it: join short sentences, add details and check the spelling.`}
        initial={edit} format={format} onSaved={() => mark.done()} back={() => setEdit(null)} />
    );
  return (
    <div className="en-builder">
      <p className="en-topic"><b>Topic:</b> {b.topic}</p>
      <div className="en-levels" role="tablist" aria-label="Paragraphs">
        {b.paragraphs.map((p, k) => (
          <button key={k} type="button" role="tab" aria-selected={k === para} className={k === para ? "on" : ""} onClick={() => setPara(k)}>
            {k + 1}. {p.heading}
          </button>
        ))}
      </div>
      <ol className="en-steps">
        {P.steps.map((s, si) => {
          const key = `${para}-${si}`;
          return (
            <li key={key}>
              <p className="en-ask"><Rich text={s.ask} /></p>
              <label className="en-starter">
                <span>{s.starter}</span>
                <input className="en-input" value={vals[key] ?? ""} aria-label={s.ask}
                  placeholder={s.example ? s.example.replace(s.starter, "").slice(0, 60) : "..."}
                  onChange={(e) => { setVals({ ...vals, [key]: e.target.value }); mark.tried(); }} />
              </label>
              {s.hint && <p className="en-help"><Lightbulb size={14} aria-hidden /> <Rich text={s.hint} /></p>}
              {s.example &&
                (shown[key] ? (
                  <p className="en-hint">
                    <Eye size={15} aria-hidden /> <span><b>Example:</b> {s.example}</span>
                  </p>
                ) : (
                  <button type="button" className="tl-btn ghost mt-2" onClick={() => setShown({ ...shown, [key]: true })}>
                    <Eye size={16} aria-hidden /> Show an example
                  </button>
                ))}
            </li>
          );
        })}
      </ol>
      {para < b.paragraphs.length - 1 && (
        <button type="button" className="tl-btn ghost" onClick={() => setPara(para + 1)}>
          <ArrowRight size={16} aria-hidden /> Next paragraph: {b.paragraphs[para + 1].heading}
        </button>
      )}
      <div className="en-preview" aria-live="polite">
        <p className="tl-label">Your answer so far · {filled} of {all.length} sentences</p>
        {paragraphs.length ? paragraphs.map((p, k) => <p key={k}>{p}</p>) : <p className="text-muted">Your sentences join up here, paragraph by paragraph.</p>}
      </div>
      <div className="tl-act-foot">
        <button type="button" className="tl-btn" disabled={filled < Math.min(4, all.length)} onClick={() => setEdit(paragraphs.join("\n\n"))}>
          <PenLine size={16} aria-hidden /> Edit my answer
        </button>
      </div>
    </div>
  );
}

// ── Template: each part of a letter, email, notice ... with a live layout ──

function TemplateBuilder({ id, b, format }: { id: string; b: Extract<EnBuilder, { kind: "template" }>; format: string }) {
  const mark = useActivityMark(id);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState<string | null>(null);
  const labels = Object.fromEntries(b.fields.map((f) => [f.id, f.label]));
  const order = b.fields.map((f) => f.id);
  const filled = b.fields.filter((f) => vals[f.id]?.trim()).length;
  const set = (k: string, v: string) => { setVals({ ...vals, [k]: v }); mark.tried(); };

  if (edit != null)
    return <WritingPad id={id} question={b.task} initial={edit} format={format} onSaved={() => mark.done()} back={() => setEdit(null)} />;
  return (
    <div className="en-builder">
      <div className="en-task"><Rich text={b.task} /></div>
      <div className="en-tpl">
        <div className="en-tpl-fields">
          {b.fields.map((f) => (
            <div key={f.id} className="en-field">
              <label htmlFor={`${id}-${f.id}`} className="en-slot-label">{f.label}</label>
              {f.hint && <p className="en-help"><Rich text={f.hint} /></p>}
              {f.starters && f.starters.length > 0 && (
                <div className="tl-words en-starters">
                  {f.starters.map((s) => (
                    <button key={s} type="button" onClick={() => set(f.id, `${vals[f.id] ? `${vals[f.id].trimEnd()} ` : ""}${s}`)}>
                      <Plus size={13} aria-hidden /> {s}
                    </button>
                  ))}
                </div>
              )}
              {f.multiline ? (
                <textarea id={`${id}-${f.id}`} className="en-input en-area" rows={3} value={vals[f.id] ?? ""} placeholder={f.example} onChange={(e) => set(f.id, e.target.value)} />
              ) : (
                <input id={`${id}-${f.id}`} className="en-input w-full" value={vals[f.id] ?? ""} placeholder={f.example} onChange={(e) => set(f.id, e.target.value)} />
              )}
            </div>
          ))}
          <div className="flex flex-wrap gap-2 mt-2">
            <button type="button" className="tl-btn ghost" onClick={() => setVals(Object.fromEntries(b.fields.map((f) => [f.id, f.example])))}>
              <Eye size={16} aria-hidden /> Fill with the example
            </button>
            {filled > 0 && (
              <button type="button" className="tl-btn ghost" onClick={() => setVals({})}>
                <RotateCcw size={16} aria-hidden /> Clear
              </button>
            )}
          </div>
        </div>
        <div className="en-tpl-preview" aria-live="polite">
          <p className="tl-label">Preview · {filled} of {b.fields.length} parts</p>
          <LayoutPreview layout={b.layout} values={vals} labels={labels} />
        </div>
      </div>
      <div className="tl-act-foot">
        <button type="button" className="tl-btn" disabled={filled < Math.ceil(b.fields.length / 2)} onClick={() => setEdit(layoutText(b.layout, vals, order, labels))}>
          <PenLine size={16} aria-hidden /> Write it out in full
        </button>
      </div>
    </div>
  );
}

// ── Chart: find the facts in the data, turn each into a sentence, then a description ──

type ChartStep = Extract<EnBuilder, { kind: "chart" }>["steps"][number];
const CHART_NAME: Record<EnChart["kind"], string> = { bar: "bar graph", pie: "pie chart", line: "line graph", table: "table" };

function ChartBuilder({ id, b, format }: { id: string; b: Extract<EnBuilder, { kind: "chart" }>; format: string }) {
  const mark = useActivityMark(id);
  const { chart } = b;
  const cats = chart.categories;
  const vals = chart.series[0].values;
  const unit = chart.unit === "%" ? "%" : chart.unit ? ` ${chart.unit}` : "";
  const num = (n: number) => `${n.toLocaleString("en-US")}${unit}`;
  const v = (i: number) => num(vals[i]);
  const rank = useMemo(() => cats.map((_, i) => i).sort((a, b2) => vals[b2] - vals[a]), [cats, vals]);
  const [k, setK] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const [pick, setPick] = useState<number[]>([]);
  const [rel, setRel] = useState<string | null>(null);
  const [msg, setMsg] = useState<null | { ok: boolean; text: string }>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const step: ChartStep | undefined = b.steps[k];
  const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  // Labels as they read inside a sentence ("the school bus"); the chart can give them, or they're the labels in lower case.
  const nm = (i: number) => chart.labels?.[i] ?? lc(cats[i]);
  const Nm = (i: number) => nm(i).charAt(0).toUpperCase() + nm(i).slice(1);
  // "(StudyBuddy practice data)" and similar notes in the title are not part of the sentence.
  const topic = chart.about ?? lc(chart.title.replace(/\s*\(.*$/, ""));
  const line = chart.kind === "line";

  const equalPair = (() => {
    for (let i = 0; i < vals.length; i++) for (let j = i + 1; j < vals.length; j++) if (vals[i] === vals[j]) return [i, j];
    return null;
  })();

  const intro = [`The ${CHART_NAME[chart.kind]} shows ${topic}.`, `The ${CHART_NAME[chart.kind]} shows the marks of one student in five subjects.`, `The ${CHART_NAME[chart.kind]} shows the prices of vegetables in a market.`];
  const trendUp = vals[vals.length - 1] >= vals[0];
  const low = rank[rank.length - 1];
  /** All the categories with the same value as i, in chart order: "reading and watching TV". */
  const tied = (i: number) => cats.map((_, j) => j).filter((j) => vals[j] === vals[i]);
  const names = (ix: number[], cap = false) => {
    const list = ix.map((j, n) => (n === 0 && cap ? Nm(j) : nm(j)));
    return list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0];
  };
  const highSentence = (i: number) => {
    const t = tied(i);
    if (line) return `It reached a peak of ${v(i)} in ${names(t)}.`;
    const what = chart.kind === "pie" ? "largest slice" : "highest";
    return t.length > 1 ? `The ${chart.kind === "pie" ? `${what}s` : what} are ${names(t)}, with ${v(i)} each.` : `The ${what} is ${nm(i)}, with ${v(i)}.`;
  };
  const lowSentence = (i: number) => {
    const t = tied(i);
    if (line) return `The lowest point was in ${names(t)}, with only ${v(i)}.`;
    const what = chart.kind === "pie" ? "smallest slice" : "lowest";
    return t.length > 1 ? `The ${chart.kind === "pie" ? `${what}s` : what} are ${names(t)}, with only ${v(i)} each.` : `The ${what} is ${nm(i)}, with only ${v(i)}.`;
  };
  const fewer = chart.unit && chart.unit !== "%" ? "fewer than" : "less than";
  const compareSentence = (a: number, c: number, r: string) =>
    r === "the same as"
      ? `${Nm(a)} has ${v(a)}, the same as ${nm(c)}.`
      : `${Nm(a)} has ${v(a)}, ${r === "more than" ? "more than" : fewer} ${nm(c)} (${v(c)}).`;
  const conclusions = line
    ? [
        `Overall, the number ${trendUp ? "increased" : "decreased"} over the period${low !== 0 && low !== vals.length - 1 ? `, although it fell to its lowest point in ${cats[low]}` : ""}.`,
        "Overall, the number stayed the same every year.",
        `Overall, the number ${trendUp ? "decreased" : "increased"} over the period.`,
      ]
    : [
        `Overall, ${names(tied(rank[0]))} ${tied(rank[0]).length > 1 ? "are" : "is"} clearly the largest, while ${names(tied(low))} ${tied(low).length > 1 ? "are" : "is"} the smallest.`,
        "Overall, all the groups are about the same.",
        `Overall, ${names(tied(low))} ${tied(low).length > 1 ? "are" : "is"} the largest.`,
      ];

  function accept(sentence: string) {
    mark.tried();
    setMsg({ ok: true, text: sentence });
    setDone((d) => [...d, sentence]);
  }
  function wrong(text: string) {
    mark.tried();
    setMsg({ ok: false, text });
  }
  function next() {
    setK(k + 1);
    setPick([]);
    setRel(null);
    setMsg(null);
    setHint(false);
    if (k + 1 >= b.steps.length) mark.done();
  }

  function check() {
    if (!step) return;
    const p = pick[0];
    switch (step) {
      case "intro":
        return p === 0 ? accept(intro[0]) : wrong("Read the title of the chart again. The first sentence says what the chart is about.");
      case "highest":
        return vals[p] === vals[rank[0]]
          ? accept(highSentence(p))
          : wrong(`${Nm(p)} is ${v(p)}. Look for the biggest ${chart.kind === "pie" ? "slice" : "value"}.`);
      case "second":
        return vals[p] === vals[rank[1]] ? accept(`It is followed by ${nm(p)}, with ${v(p)}.`) : wrong(`${Nm(p)} is ${v(p)}. Which is the next biggest after ${nm(rank[0])}?`);
      case "lowest":
        return vals[p] === vals[low]
          ? accept(lowSentence(p))
          : wrong(`${Nm(p)} is ${v(p)}. Look for the smallest ${chart.kind === "pie" ? "slice" : "value"}.`);
      case "same": {
        if (pick.length < 2) return;
        const [a, c] = pick;
        return vals[a] === vals[c]
          ? accept(`${Nm(a)} and ${nm(c)} are equal, with ${v(a)} each.`)
          : wrong(`${Nm(a)} is ${v(a)} but ${nm(c)} is ${v(c)}. Find two that are exactly the same.`);
      }
      case "compare": {
        if (pick.length < 2 || !rel) return;
        const [a, c] = pick;
        const truth = vals[a] > vals[c] ? "more than" : vals[a] < vals[c] ? "less than" : "the same as";
        return rel === truth
          ? accept(compareSentence(a, c, rel))
          : wrong(`Check the numbers: ${Nm(a)} is ${v(a)} and ${nm(c)} is ${v(c)}.`);
      }
      case "trend":
        return p === (trendUp ? 0 : 1)
          ? accept(`The number ${trendUp ? "increased" : "decreased"} from ${num(vals[0])} in ${cats[0]} to ${num(vals[vals.length - 1])} in ${cats[cats.length - 1]}.`)
          : wrong(`Compare the first value (${num(vals[0])} in ${cats[0]}) with the last (${num(vals[vals.length - 1])} in ${cats[cats.length - 1]}).`);
      case "conclusion":
        return p === 0
          ? accept(conclusions[0])
          : wrong(line ? "A conclusion sums up the change from the first year to the last." : "A conclusion must match the whole chart. Check the biggest and the smallest again.");
    }
  }

  /** The right taps for this step, used by Show answer. */
  function solution(): { pick: number[]; rel?: string } {
    switch (step) {
      case "highest":
        return { pick: [rank[0]] };
      case "second":
        return { pick: [rank[1]] };
      case "lowest":
        return { pick: [low] };
      case "same":
        return { pick: equalPair ?? [] };
      case "compare":
        return { pick: [rank[0], low], rel: "more than" };
      case "trend":
        return { pick: [trendUp ? 0 : 1] };
      default:
        return { pick: [0] };
    }
  }
  function show() {
    const sol = solution();
    setPick(sol.pick);
    setRel(sol.rel ?? null);
    setHint(false);
    const [p, q] = sol.pick;
    const sentence: Record<ChartStep, () => string> = {
      intro: () => intro[0],
      highest: () => highSentence(p),
      second: () => `It is followed by ${nm(p)}, with ${v(p)}.`,
      lowest: () => lowSentence(p),
      same: () => `${Nm(p)} and ${nm(q)} are equal, with ${v(p)} each.`,
      compare: () => compareSentence(p, q, "more than"),
      trend: () => `The number ${trendUp ? "increased" : "decreased"} from ${num(vals[0])} in ${cats[0]} to ${num(vals[vals.length - 1])} in ${cats[cats.length - 1]}.`,
      conclusion: () => conclusions[0],
    };
    if (step) accept(sentence[step]());
  }

  const HINT: Record<ChartStep, string> = {
    intro: "The first sentence copies the idea of the chart's title.",
    highest: line ? "Find the highest point on the line." : `Find the ${chart.kind === "pie" ? "biggest slice" : chart.kind === "table" ? "biggest number in the table" : "tallest bar"}.`,
    second: "Cover the biggest one with your finger. Which is biggest now?",
    lowest: line ? "Find the lowest point on the line." : `Find the ${chart.kind === "pie" ? "smallest slice" : chart.kind === "table" ? "smallest number" : "shortest bar"}.`,
    same: "Look for two numbers that are exactly the same.",
    compare: "Tap two, then say if the first is more than, less than or the same as the second.",
    trend: `Compare only two numbers: ${cats[0]} and ${cats[cats.length - 1]}.`,
    conclusion: line ? "Did the line end higher or lower than it started?" : "The conclusion names the biggest and the smallest.",
  };

  if (edit != null)
    return (
      <WritingPad id={id} question={`Describe the ${CHART_NAME[chart.kind]}: ${chart.title}. Use about 100 words.`} initial={edit} words={100} format={format}
        onSaved={() => mark.done()} back={() => setEdit(null)} />
    );

  const QUESTION: Record<ChartStep, string> = {
    intro: "What does the chart show?",
    highest: "Which is the highest?",
    second: "Which is the second highest?",
    lowest: "Which is the lowest?",
    same: "Which two have the same value? Tap two.",
    compare: "Compare two: tap two, then choose more than, less than or the same as.",
    trend: "From the first to the last, did it go up or down?",
    conclusion: "Which sentence sums up the whole chart?",
  };
  const choices: string[] | null =
    step === "intro" ? intro : step === "conclusion" ? conclusions : step === "trend" ? ["It went up (increased).", "It went down (decreased)."] : null;
  const multi = step === "same" || step === "compare";
  const skip = step === "same" && !equalPair;

  return (
    <div className="en-builder">
      <Chart chart={chart} />
      {step && !skip ? (
        <div className="en-cstep">
          <p className="prompt">
            <span className="en-qn">{k + 1}</span> {QUESTION[step]}
          </p>
          <div className={choices ? "tl-opts" : "tl-words"}>
            {(choices ?? cats).map((c, i) => (
              <button key={c} type="button" aria-pressed={pick.includes(i)} disabled={msg?.ok}
                className={pick.includes(i) ? "en-picked" : ""}
                onClick={() => { setMsg(null); setPick(multi ? (pick.includes(i) ? pick.filter((x) => x !== i) : [...pick, i].slice(-2)) : [i]); }}>
                {c}
              </button>
            ))}
          </div>
          {step === "compare" && (
            <div className="tl-words mt-2">
              {["more than", "less than", "the same as"].map((r) => (
                <button key={r} type="button" aria-pressed={rel === r} disabled={msg?.ok} className={rel === r ? "en-picked" : ""} onClick={() => { setRel(r); setMsg(null); }}>
                  {r}
                </button>
              ))}
            </div>
          )}
          {hint && !msg?.ok && (
            <p className="en-hint">
              <Lightbulb size={15} aria-hidden /> {HINT[step]}
            </p>
          )}
          {msg && (
            <div className={`en-feedback ${msg.ok ? "is-ok" : "is-no"}`} role="status">
              <b>{msg.ok ? <><Check size={16} aria-hidden /> Your sentence</> : <><X size={16} aria-hidden /> Not yet</>}</b>
              <p><Rich text={msg.text} /></p>
            </div>
          )}
          <div className="tl-act-foot">
            <div className="flex flex-wrap gap-2">
              {msg?.ok ? (
                <button type="button" className="tl-btn" onClick={next}><ArrowRight size={16} aria-hidden /> Next</button>
              ) : msg ? (
                <>
                  <button type="button" className="tl-btn" onClick={() => { setMsg(null); setPick([]); setRel(null); }}>
                    <RotateCcw size={16} aria-hidden /> Try again
                  </button>
                  <button type="button" className="tl-btn ghost" onClick={show}><Eye size={16} aria-hidden /> Show answer</button>
                </>
              ) : (
                <button type="button" className="tl-btn" disabled={multi ? pick.length < 2 || (step === "compare" && !rel) : pick.length < 1} onClick={check}>
                  <Check size={16} aria-hidden /> Check
                </button>
              )}
              {!msg?.ok && !hint && (
                <button type="button" className="tl-btn ghost" onClick={() => setHint(true)}><Lightbulb size={16} aria-hidden /> Hint</button>
              )}
            </div>
          </div>
        </div>
      ) : step && skip ? (
        <div className="en-cstep">
          <p className="en-help">No two values are the same in this chart, so there is no &quot;equal&quot; sentence.</p>
          <button type="button" className="tl-btn" onClick={next}><ArrowRight size={16} aria-hidden /> Next</button>
        </div>
      ) : (
        <p className="en-help"><Wand2 size={14} aria-hidden /> All the facts are found. Now edit the description in your own words.</p>
      )}
      <div className="en-preview" aria-live="polite">
        <p className="tl-label">Your description · {done.length} {done.length === 1 ? "sentence" : "sentences"}</p>
        {done.length ? <p>{done.join(" ")}</p> : <p className="text-muted">Each fact you find becomes a sentence here.</p>}
      </div>
      <div className="tl-act-foot">
        <button type="button" className="tl-btn ghost" disabled={done.length < 3} onClick={() => setEdit(done.join(" "))}>
          <PenLine size={16} aria-hidden /> Edit my description
        </button>
      </div>
    </div>
  );
}
