"use client";

import Link from "@/components/ui/Link";
import { useMemo, useState } from "react";
import { ArrowRight, BadgeCheck, Check, ClipboardList, Eye, FileText, Lightbulb, PenLine, RotateCcw } from "lucide-react";
import { checkPaperItem, type EnPaperItem, type EnTest } from "@/lib/english";
import { RewardModal, useAward } from "@/components/Reward";
import { Picture } from "./Activities";
import { Chart } from "./Chart";
import { Rich, RichParagraphs } from "./Rich";
import { WritingPad } from "./WritingPad";
import "../tamil/lesson.css";
import "./english.css";

export type PaperEntry = { year: number; label: string; test: EnTest };

/**
 * Past-paper tests as the student meets them in the exam: the official wording, pictures and word boxes, an answer
 * space for every item and "Check my answers" against the marking scheme. In a chapter, the scored items are
 * submitted together to complete the Past papers step (awardActivity, marked again on the server).
 */
export function EnglishPapers({
  papers,
  scored,
  itemId,
  done,
  nextHref,
  nextLabel,
}: {
  papers: PaperEntry[];
  /** How many items are marked automatically (0 for writing modules and the year pages). */
  scored: number;
  itemId?: string;
  done?: boolean;
  nextHref?: string;
  nextLabel?: string;
}) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const { result, pending, claim, clear } = useAward("pastpaper", itemId ?? "");
  const [submitted, setSubmitted] = useState<null | { right: number; total: number }>(null);
  const answered = Object.values(answers).filter((v) => v?.trim()).length;
  const allItems = useMemo(() => papers.flatMap((p) => p.test.items ?? []).filter((i) => i.idx != null), [papers]);

  if (!papers.length) return <p className="text-muted">No past-paper questions for this chapter yet.</p>;
  return (
    <div className="en tl">
      {papers.map((p) => (
        <TestCard key={`${p.year}-${p.test.paper}-${p.test.test}`} entry={p} answers={answers} setAnswer={(idx, v) => setAnswers((a) => ({ ...a, [idx]: v }))} />
      ))}
      {scored > 0 && itemId && (
        <div className="glass p-5 mt-6 flex flex-wrap items-center gap-4 justify-between">
          <div>
            <p className="font-bold">Finished? Mark all your answers</p>
            <p className="text-sm text-muted">
              {answered} of {scored} answered · 80% completes this step{done ? " · completed before" : ""}
            </p>
            {submitted && (
              <p className={`text-sm font-bold mt-1 ${submitted.right / submitted.total >= 0.8 ? "text-gold" : "text-lilac"}`}>
                {submitted.right} of {submitted.total} right ({Math.round((submitted.right / submitted.total) * 100)}%)
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn btn-gold"
              disabled={!answered || pending}
              onClick={async () => {
                const right = allItems.filter((i) => checkPaperItem(i, answers[i.idx!])).length;
                setSubmitted({ right, total: scored });
                await claim(answers);
              }}
            >
              <BadgeCheck size={17} /> Mark my answers
            </button>
            {submitted && submitted.right / submitted.total >= 0.8 && nextHref && (
              <Link href={nextHref} className="btn btn-ghost">
                {nextLabel ?? "Next"} <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>
      )}
      <RewardModal kind="pastpaper" result={result} onClose={clear} nextHref={nextHref} nextLabel={nextLabel} />
    </div>
  );
}

/** Letters a student can write for a "write the letter" item: from the box, or a–f for pictures. */
function lettersOf(test: EnTest) {
  const fromBox = (test.box ?? []).map((b) => b.match(/^\(([A-Za-z])\)/)?.[1]).filter(Boolean) as string[];
  return fromBox.length ? fromBox : ["a", "b", "c", "d", "e", "f"];
}

export function TestCard({ entry, answers, setAnswer }: { entry: PaperEntry; answers?: Record<number, string>; setAnswer?: (idx: number, v: string) => void }) {
  const { year, label, test } = entry;
  const [local, setLocal] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "checked" | "shown">("idle");
  const [focus, setFocus] = useState<string | null>(null);
  const items = test.items ?? [];
  const value = (it: EnPaperItem) => (it.idx != null && answers ? answers[it.idx] : local[it.n]) ?? "";
  const set = (it: EnPaperItem, v: string) => {
    if (it.idx != null && setAnswer) setAnswer(it.idx, v);
    else setLocal((x) => ({ ...x, [it.n]: v }));
    if (state === "checked") setState("idle");
  };
  const marked = items.filter((it) => it.kind !== "short");
  const right = marked.filter((it) => checkPaperItem(it, value(it))).length;
  const letters = lettersOf(test);
  const wordBox = test.box && items.some((it) => it.kind === "word");

  return (
    <article className="tl-card en-test" id={`t-${year}-${test.test}`}>
      <header className="en-test-head">
        <span className="en-official">
          <BadgeCheck size={14} aria-hidden /> Official past paper · {label}
        </span>
        <h3>
          Paper {test.paper} · Test {test.test}
          <small>
            {test.skill} · {test.task} · {test.marks}
          </small>
        </h3>
      </header>
      <p className="en-instr">
        <Rich text={test.instructions} />
      </p>
      {test.image && <Picture image={test.image} />}
      {test.box && (
        <div className="tl-words en-bank" role="group" aria-label="Word box">
          {test.box.map((b) => {
            const word = b.replace(/^\([A-Za-z]\)\s*/, "");
            return wordBox ? (
              <button key={b} type="button" disabled={!focus || state === "shown"} onClick={() => { const it = items.find((x) => x.n === focus); if (it) set(it, word); }}>
                {b}
              </button>
            ) : (
              <span key={b} className="en-boxword">{b}</span>
            );
          })}
        </div>
      )}
      {test.title && <p className="en-ptitle">{test.title}</p>}
      {test.passage && (
        <div className="en-passage">
          <RichParagraphs text={test.passage} />
        </div>
      )}
      {test.table && (
        <div className="en-tablewrap">
          <table>
            <thead>
              <tr>{test.table.head.map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {test.table.rows.map((r, i) => (
                <tr key={i}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {test.example && (
        <p className="en-help">
          Example: <Rich text={test.example} />
        </p>
      )}

      {items.length > 0 && (
        <ol className="en-pitems">
          {items.map((it) => {
            const v = value(it);
            const ok = checkPaperItem(it, v);
            const mark = state === "checked" && it.kind !== "short" ? (ok ? "ok" : "no") : "";
            return (
              <li key={it.n} className={mark}>
                <div className="en-pq">
                  <span className="en-qn">{it.n}</span>
                  {it.text && (
                    <span className="min-w-0">
                      <Rich text={it.text} />
                    </span>
                  )}
                </div>
                {it.kind === "letter" ? (
                  <div className="tl-words en-letters">
                    {letters.map((l) => (
                      <button key={l} type="button" aria-pressed={v === l} disabled={state === "shown"} className={v === l ? "en-picked" : ""} onClick={() => set(it, l)}>
                        {l}
                      </button>
                    ))}
                  </div>
                ) : it.kind === "choose" && it.options ? (
                  <div className="tl-opts">
                    {it.options.map((o, k) => {
                      const key = "abcd"[k];
                      return (
                        <button key={k} type="button" aria-pressed={v === key} disabled={state === "shown"} className={v === key ? "en-picked" : ""} onClick={() => set(it, key)}>
                          <span className="key" aria-hidden>{key}</span>
                          <span className="min-w-0"><Rich text={o} /></span>
                        </button>
                      );
                    })}
                  </div>
                ) : it.kind === "tf" ? (
                  <div className="tl-bins">
                    {["T", "F"].map((x) => (
                      <button key={x} type="button" aria-pressed={v === x} disabled={state === "shown"} className={v === x ? "en-picked" : ""} onClick={() => set(it, x)}>
                        {x === "T" ? "True" : "False"}
                      </button>
                    ))}
                  </div>
                ) : it.kind === "short" ? (
                  <textarea className="en-input en-area" rows={2} value={v} aria-label={`Answer ${it.n}`} onChange={(e) => set(it, e.target.value)} />
                ) : (
                  <input className="en-input en-word" value={v} aria-label={`Answer ${it.n}`} autoComplete="off" autoCapitalize="off" spellCheck={false}
                    onFocus={() => setFocus(it.n)} onChange={(e) => set(it, e.target.value)} />
                )}
                {(state === "shown" || (state === "checked" && (!ok || it.kind === "short"))) && (
                  <p className="en-scheme">
                    <b>Marking scheme:</b> {it.kind === "tf" ? (it.answer === "T" ? "True" : "False") : it.answer}
                    {it.kind === "choose" && it.options ? ` (${it.options["abcd".indexOf(it.answer)] ?? ""})` : ""}
                    {it.accepted?.length ? ` · also accepted: ${it.accepted.join(", ")}` : ""}
                  </p>
                )}
                {state !== "idle" && it.explain && (
                  <p className="en-note">
                    <Rich text={it.explain} />
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {items.length > 0 && (
        <div className="tl-act-foot">
          {state === "checked" && marked.length > 0 && (
            <span className={`font-bold ${right === marked.length ? "tl-result-ok" : "tl-result-no"}`}>
              {right} of {marked.length} right
            </span>
          )}
          <div className="flex flex-wrap gap-2">
            {state === "idle" ? (
              <button type="button" className="tl-btn" onClick={() => setState("checked")} disabled={!items.some((it) => value(it).trim())}>
                <Check size={16} aria-hidden /> Check my answers
              </button>
            ) : (
              <button type="button" className="tl-btn ghost" onClick={() => setState("idle")}>
                <RotateCcw size={16} aria-hidden /> Try again
              </button>
            )}
            {state !== "shown" && (
              <button type="button" className="tl-btn ghost" onClick={() => setState("shown")}>
                <Eye size={16} aria-hidden /> Show answers
              </button>
            )}
          </div>
        </div>
      )}

      {test.options?.map((o) => <WritingOption key={o.key} test={test} o={o} year={year} />)}

      {(test.tip || test.report) && (
        <div className="en-testnotes">
          {test.tip && (
            <p>
              <Lightbulb size={15} aria-hidden /> <span><b>How to answer:</b> <Rich text={test.tip} /></span>
            </p>
          )}
          {test.report && (
            <p>
              <ClipboardList size={15} aria-hidden /> <span><b>Examiners&apos; report:</b> <Rich text={test.report} /></span>
            </p>
          )}
        </div>
      )}
    </article>
  );
}

function WritingOption({ test, o, year }: { test: EnTest; o: NonNullable<EnTest["options"]>[number]; year: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="en-wopt">
      <p className="en-wopt-head">
        <FileText size={16} aria-hidden /> {test.options!.length > 1 ? `(${o.key}) ` : ""}
        {o.formatLabel} · about {o.words} words
      </p>
      <div className="en-task">
        <RichParagraphs text={o.question} />
        {o.points && (
          <>
            <p className="font-bold">Include the following:</p>
            <ul>{o.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </>
        )}
        {o.opening && (
          <p className="en-opening">
            <Rich text={o.opening} />
          </p>
        )}
      </div>
      {o.chart && <Chart chart={o.chart} />}
      {open ? (
        <WritingPad
          id={`paper-${year}-${test.test}${o.key}`}
          question={o.opening ? `Begin with: ${o.opening}` : "Write your answer."}
          words={Number(o.words.split(/[–-]/).pop()) || undefined}
          model={o.model}
          modelLabel="Model answer (StudyBuddy, not from the marking scheme)"
          criteria={test.criteria}
          format={o.format}
        />
      ) : (
        <button type="button" className="tl-btn ghost" onClick={() => setOpen(true)}>
          <PenLine size={16} aria-hidden /> Write your answer
        </button>
      )}
    </div>
  );
}

export function PaperLegend() {
  return (
    <p className="text-sm text-muted flex flex-wrap gap-x-4 gap-y-1">
      <span className="inline-flex items-center gap-1.5"><BadgeCheck size={15} className="text-gold" /> Official question and marking-scheme answer</span>
      <span className="inline-flex items-center gap-1.5"><PenLine size={15} className="text-lilac" aria-hidden />Model answers and explanations: StudyBuddy</span>
    </p>
  );
}
