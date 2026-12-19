"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { ArrowRight, Check, CheckCircle2, Eye, Lightbulb, ListChecks, PenLine, RotateCcw, Shuffle, X } from "lucide-react";
import type { EnActivity, EnChooseItem, EnImage, EnReadingQ } from "@/lib/english";
import { hasKeywords, isAccepted, mixedOrder, normalize, wrongReason } from "@/lib/english";
import { Rich, RichParagraphs } from "./Rich";
import { useActivityMark } from "./progress";
import { WritingPad } from "./WritingPad";

type Status = "idle" | "right" | "wrong" | "shown";

/** Any activity from the content. */
export function Activity({ activity }: { activity: EnActivity }) {
  switch (activity.type) {
    case "choose":
      return <ChooseActivity a={activity} />;
    case "truefalse":
      return (
        <ChooseActivity
          a={{
            ...activity,
            type: "choose",
            items: activity.items.map((x) => {
              // A wrong answer points back to the words that decide it, without giving the answer away.
              const why = x.evidence ? `Read this part again: "${x.evidence}"` : "Find the part of the text about this and read it again.";
              return { q: x.statement, options: ["True", "False"], answer: x.answer ? 0 : 1, why: x.answer ? [null, why] : [why, null], explain: x.explain };
            }),
          }}
          tf
        />
      );
    case "sort":
      return (
        <ChooseActivity
          a={{ ...activity, type: "choose", items: activity.items.map((x) => ({ q: x.text, options: activity.bins, answer: x.bin, explain: x.explain })) }}
          sort
        />
      );
    case "fill":
      return <FillActivity a={activity} />;
    case "rewrite":
      return <RewriteActivity a={activity} />;
    case "error":
      return <ErrorActivity a={activity} />;
    case "match":
      return <MatchActivity a={activity} />;
    case "order":
      return <OrderActivity a={activity} />;
    case "dialogue":
      return <DialogueActivity a={activity} />;
    case "reading":
      return <ReadingActivity a={activity} />;
    case "build":
      return <BuildActivity a={activity} />;
    case "write":
      return (
        <Shell a={activity} icon={<PenLine size={19} aria-hidden />}>
          <WritingPad id={activity.id} question={activity.prompt} words={activity.words} model={activity.model} checklist={activity.checklist} />
        </Shell>
      );
  }
}

// ── Shared pieces ──

function Shell({ a, children, count, icon }: { a: { id: string; title?: string; instructions: string; image?: EnImage; passage?: string }; children: ReactNode; count?: string; icon?: ReactNode }) {
  const { status } = useActivityMark(a.id);
  return (
    <section className="tl-act en-act" aria-label={a.title ?? "Activity"} id={a.id}>
      <div className="tl-act-head">
        <span className="inline-flex items-center gap-2">
          {icon ?? <ListChecks size={19} aria-hidden />}
          {a.title ?? "Try it yourself"}
        </span>
        <span className="flex items-center gap-2">
          {status === "done" && (
            <span className="en-done">
              <CheckCircle2 size={15} aria-hidden /> Done
            </span>
          )}
          {count && <span className="tl-count">{count}</span>}
        </span>
      </div>
      <p className="en-instr">
        <Rich text={a.instructions} />
      </p>
      {a.image && <Picture image={a.image} />}
      {a.passage && (
        <div className="en-passage">
          <RichParagraphs text={a.passage} />
        </div>
      )}
      {children}
    </section>
  );
}

export function Picture({ image, className }: { image: EnImage; className?: string }) {
  return (
    <figure className={`en-figure ${className ?? ""}`}>
      <Image src={image.src} alt={image.alt} width={image.w} height={image.h} unoptimized={image.src.endsWith(".svg")} sizes="(max-width: 700px) 100vw, 640px" />
      {image.caption && <figcaption>{image.caption}</figcaption>}
    </figure>
  );
}

/** What the student sees after Check: right, wrong (with the reason) or the answer shown. */
function Feedback({ status, right, wrong, answer }: { status: Status; right?: string; wrong?: string | null; answer?: ReactNode }) {
  if (status === "idle") return null;
  return (
    <div className={`en-feedback ${status === "right" ? "is-ok" : status === "wrong" ? "is-no" : "is-shown"}`} role="status">
      <b>
        {status === "right" ? (
          <><Check size={16} aria-hidden /> Correct!</>
        ) : status === "wrong" ? (
          <><X size={16} aria-hidden /> Not yet</>
        ) : (
          <><Eye size={16} aria-hidden /> The answer</>
        )}
      </b>
      {status === "shown" && answer && <div className="en-answer">{answer}</div>}
      {status === "wrong" && <p>{wrong ? <Rich text={wrong} /> : "Look at the sentence again and try once more."}</p>}
      {(status === "right" || status === "shown") && right && (
        <p>
          <Rich text={right} />
        </p>
      )}
    </div>
  );
}

/** Check / Hint / Try again / Show answer / Next. */
function Controls({
  status,
  canCheck,
  onCheck,
  onRetry,
  onShow,
  onNext,
  hint,
  last,
  itemKey,
}: {
  itemKey?: number;
  status: Status;
  canCheck: boolean;
  onCheck: () => void;
  onRetry: () => void;
  onShow: () => void;
  onNext?: () => void;
  hint?: string;
  last?: boolean;
}) {
  const [showHint, setShowHint] = useState(false);
  useEffect(() => setShowHint(false), [itemKey]);
  return (
    <>
      {showHint && hint && status !== "right" && (
        <p className="en-hint">
          <Lightbulb size={15} aria-hidden /> <Rich text={hint} />
        </p>
      )}
      <div className="tl-act-foot">
        <div className="flex flex-wrap gap-2">
          {status === "idle" && (
            <button type="button" className="tl-btn" disabled={!canCheck} onClick={onCheck}>
              <Check size={16} aria-hidden /> Check
            </button>
          )}
          {status === "wrong" && (
            <>
              <button type="button" className="tl-btn" onClick={onRetry}>
                <RotateCcw size={16} aria-hidden /> Try again
              </button>
              <button type="button" className="tl-btn ghost" onClick={onShow}>
                <Eye size={16} aria-hidden /> Show answer
              </button>
            </>
          )}
          {(status === "right" || status === "shown") && onNext && (
            <button type="button" className="tl-btn" onClick={onNext}>
              <ArrowRight size={16} aria-hidden /> {last ? "Finish" : "Next"}
            </button>
          )}
          {hint && status !== "right" && status !== "shown" && !showHint && (
            <button type="button" className="tl-btn ghost" onClick={() => setShowHint(true)}>
              <Lightbulb size={16} aria-hidden /> Hint
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/** One item at a time: the item number, the result of each item, the summary at the end. */
function useFlow(id: string, n: number) {
  const mark = useActivityMark(id);
  const [i, setI] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const [missed, setMissed] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);
  return {
    i,
    status,
    finished,
    results,
    check(ok: boolean) {
      mark.tried();
      setStatus(ok ? "right" : "wrong");
      if (!ok) setMissed(true);
    },
    retry: () => setStatus("idle"),
    show() {
      setMissed(true);
      setStatus("shown");
    },
    next() {
      const r = [...results];
      r[i] = !missed;
      setResults(r);
      setMissed(false);
      setStatus("idle");
      if (i >= n - 1) {
        setFinished(true);
        mark.done();
      } else setI(i + 1);
    },
    restart() {
      setI(0);
      setStatus("idle");
      setMissed(false);
      setResults([]);
      setFinished(false);
    },
  };
}

function Summary({ results, onRestart }: { results: boolean[]; onRestart: () => void }) {
  const right = results.filter(Boolean).length;
  return (
    <div className="en-summary" role="status">
      <CheckCircle2 size={22} aria-hidden />
      <div>
        <b>
          Finished: {right} of {results.length} right the first time.
        </b>
        <p>{right === results.length ? "Excellent. You have this one." : "Mistakes are how you learn. Go through it again to make it stick."}</p>
      </div>
      <button type="button" className="tl-btn ghost" onClick={onRestart}>
        <RotateCcw size={16} aria-hidden /> Do it again
      </button>
    </div>
  );
}

const Counter = ({ i, n }: { i: number; n: number }) => <progress value={i} max={n} aria-hidden />;

// ── Choose (also true/false and sorting) ──

function ChooseActivity({ a, tf, sort }: { a: Extract<EnActivity, { type: "choose" }>; tf?: boolean; sort?: boolean }) {
  const f = useFlow(a.id, a.items.length);
  const [pick, setPick] = useState<number | null>(null);
  const item: EnChooseItem = a.items[f.i];
  const letters = "ABCDEFGH";
  const reset = () => setPick(null);
  return (
    <Shell a={a} count={f.finished ? undefined : `${f.i + 1} / ${a.items.length}`} icon={sort ? <Shuffle size={19} aria-hidden /> : undefined}>
      {f.finished ? (
        <Summary results={f.results} onRestart={() => { f.restart(); reset(); }} />
      ) : (
        <>
          <Counter i={f.i + Number(f.status === "right" || f.status === "shown")} n={a.items.length} />
          {item.image && <Picture image={item.image} className="en-figure-sm" />}
          <p className={sort ? "tl-sortitem" : "prompt"}>
            <Rich text={item.q} />
          </p>
          <div className={sort || tf ? "tl-bins" : "tl-opts"} role="radiogroup">
            {item.options.map((o, k) => {
              const done = f.status === "right" || f.status === "shown";
              const cls = done && k === item.answer ? "ok" : f.status === "wrong" && pick === k ? "no" : "";
              return (
                <button key={`${f.i}-${k}`} type="button" role="radio" aria-checked={pick === k} disabled={f.status !== "idle"}
                  className={`${cls} ${pick === k && f.status === "idle" ? "en-picked" : ""}`} onClick={() => setPick(k)}>
                  {!sort && !tf && <span className="key" aria-hidden>{letters[k]}</span>}
                  <span className="min-w-0"><Rich text={o} /></span>
                </button>
              );
            })}
          </div>
          <Feedback status={f.status} right={item.explain} wrong={pick != null ? item.why?.[pick] ?? null : null} answer={<Rich text={item.options[item.answer]} />} />
          <Controls status={f.status} canCheck={pick != null} hint={item.hint} last={f.i === a.items.length - 1} itemKey={f.i}
            onCheck={() => f.check(pick === item.answer)} onRetry={() => { f.retry(); reset(); }} onShow={f.show}
            onNext={() => { f.next(); reset(); }} />
        </>
      )}
    </Shell>
  );
}

// ── Fill in the blank: type, or pick from a word box ──

/** A sentence with one "___": the blank becomes the input (or the picked word). */
function Gapped({ text, children }: { text: string; children: ReactNode }) {
  const [before, ...rest] = text.split("___");
  if (!rest.length)
    return (
      <span>
        <Rich text={text} /> {children}
      </span>
    );
  return (
    <span>
      <Rich text={before} />
      {children}
      <Rich text={rest.join("___")} />
    </span>
  );
}

function FillActivity({ a }: { a: Extract<EnActivity, { type: "fill" }> }) {
  const f = useFlow(a.id, a.items.length);
  const [value, setValue] = useState("");
  const item = a.items[f.i];
  const bank = item.options ?? a.bank;
  const input = useRef<HTMLInputElement>(null);
  const reset = () => setValue("");
  const ok = () => isAccepted(value, item.answers);
  const check = () => value.trim() && f.check(ok());
  return (
    <Shell a={a} count={f.finished ? undefined : `${f.i + 1} / ${a.items.length}`}>
      {f.finished ? (
        <Summary results={f.results} onRestart={() => { f.restart(); reset(); }} />
      ) : (
        <>
          <Counter i={f.i + Number(f.status === "right" || f.status === "shown")} n={a.items.length} />
          {bank && (
            <div className="tl-words en-bank" role="group" aria-label="Word box">
              {bank.map((w) => (
                <button key={w} type="button" aria-pressed={normalize(value) === normalize(w)} disabled={f.status !== "idle"} onClick={() => setValue(w)}>
                  {w}
                </button>
              ))}
            </div>
          )}
          <p className="prompt en-gapped">
            <Gapped text={item.text}>
              {bank ? (
                <span className={`en-blank ${value ? "filled" : ""}`}>{value || "   "}</span>
              ) : (
                <input ref={input} className="en-input en-inline" value={value} aria-label="Your answer" autoComplete="off" autoCapitalize="off" spellCheck={false}
                  disabled={f.status !== "idle"} size={Math.max(8, value.length + 2)}
                  onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === "Enter" && check()} />
              )}
            </Gapped>
          </p>
          <Feedback status={f.status} right={item.explain} wrong={wrongReason(value, item.wrong) ?? (bank ? `"${value}" doesn't fit here. Read the whole sentence again.` : null)} answer={<b>{item.answers[0]}</b>} />
          <Controls status={f.status} canCheck={Boolean(value.trim())} hint={item.hint} last={f.i === a.items.length - 1} itemKey={f.i}
            onCheck={check} onRetry={() => { f.retry(); if (bank) reset(); setTimeout(() => input.current?.focus()); }} onShow={f.show}
            onNext={() => { f.next(); reset(); }} />
        </>
      )}
    </Shell>
  );
}

// ── Rewrite: correction, transformation, word formation ──

function RewriteActivity({ a }: { a: Extract<EnActivity, { type: "rewrite" }> }) {
  const f = useFlow(a.id, a.items.length);
  const [value, setValue] = useState("");
  const item = a.items[f.i];
  const reset = () => setValue("");
  return (
    <Shell a={a} count={f.finished ? undefined : `${f.i + 1} / ${a.items.length}`}>
      {f.finished ? (
        <Summary results={f.results} onRestart={() => { f.restart(); reset(); }} />
      ) : (
        <>
          <Counter i={f.i + Number(f.status === "right" || f.status === "shown")} n={a.items.length} />
          <p className="prompt"><Rich text={item.prompt} /></p>
          {item.cue && <p className="en-cue"><Rich text={item.cue} /></p>}
          <textarea className="en-input en-area" rows={2} value={value} aria-label="Your sentence" autoCapitalize="sentences" spellCheck={false}
            disabled={f.status !== "idle"} onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (value.trim()) f.check(isAccepted(value, item.answers)); } }} />
          <Feedback status={f.status} right={item.explain} wrong={wrongReason(value, item.wrong)} answer={<b>{item.answers[0]}.</b>} />
          {f.status === "right" && item.answers.length > 1 && normalize(value) !== normalize(item.answers[0]) && (
            <p className="en-also">Also correct: {item.answers[0]}.</p>
          )}
          <Controls status={f.status} canCheck={Boolean(value.trim())} hint={item.hint} last={f.i === a.items.length - 1} itemKey={f.i}
            onCheck={() => f.check(isAccepted(value, item.answers))} onRetry={f.retry} onShow={f.show}
            onNext={() => { f.next(); reset(); }} />
        </>
      )}
    </Shell>
  );
}

// ── Find the mistake ──

function ErrorActivity({ a }: { a: Extract<EnActivity, { type: "error" }> }) {
  const f = useFlow(a.id, a.items.length);
  const [pick, setPick] = useState<number | null>(null);
  const item = a.items[f.i];
  const reset = () => setPick(null);
  return (
    <Shell a={a} count={f.finished ? undefined : `${f.i + 1} / ${a.items.length}`}>
      {f.finished ? (
        <Summary results={f.results} onRestart={() => { f.restart(); reset(); }} />
      ) : (
        <>
          <Counter i={f.i + Number(f.status === "right" || f.status === "shown")} n={a.items.length} />
          <div className="tl-words en-sentence" role="radiogroup" aria-label="Words of the sentence">
            {item.words.map((w, k) => {
              const done = f.status === "right" || f.status === "shown";
              const cls = done && k === item.wrong ? "no" : f.status === "wrong" && pick === k ? "en-miss" : "";
              return (
                <button key={`${f.i}-${k}`} type="button" role="radio" aria-checked={pick === k} aria-pressed={pick === k}
                  disabled={f.status !== "idle"} className={cls} onClick={() => setPick(k)}>
                  {w}
                </button>
              );
            })}
          </div>
          <Feedback status={f.status === "right" ? "right" : f.status} right={`**${item.fix}** ${item.explain}`}
            wrong={pick != null ? `"${item.words[pick]}" is correct here. Look at the other words: which one doesn't agree?` : null}
            answer={<span>The wrong word is <b>{item.words[item.wrong]}</b>.</span>} />
          <Controls status={f.status} canCheck={pick != null} last={f.i === a.items.length - 1} itemKey={f.i}
            onCheck={() => f.check(pick === item.wrong)} onRetry={() => { f.retry(); reset(); }} onShow={f.show}
            onNext={() => { f.next(); reset(); }} />
        </>
      )}
    </Shell>
  );
}

// ── Match: tap a word, then its meaning ──

function MatchActivity({ a }: { a: Extract<EnActivity, { type: "match" }> }) {
  const mark = useActivityMark(a.id);
  const n = a.pairs.length;
  const rightOrder = useMemo(() => mixedOrder(n, n * 7 + a.id.length), [n, a.id]);
  const [sel, setSel] = useState<number | null>(null);
  const [links, setLinks] = useState<Record<number, number>>({});
  const [status, setStatus] = useState<Status>("idle");
  const isRight = (l: number) => links[l] != null && normalize(a.pairs[links[l]].right) === normalize(a.pairs[l].right);
  const allLinked = Object.keys(links).length === n;
  const correct = Object.keys(links).filter((l) => isRight(Number(l))).length;
  const linkOf = (r: number) => Object.entries(links).find(([, v]) => v === r)?.[0];

  function tapRight(r: number) {
    if (status !== "idle" || sel == null) return;
    const next = { ...links };
    const owner = linkOf(r);
    if (owner != null) delete next[Number(owner)];
    next[sel] = r;
    setLinks(next);
    setSel(null);
  }
  function check() {
    mark.tried();
    if (correct === n) {
      setStatus("right");
      mark.done();
    } else setStatus("wrong");
  }
  return (
    <Shell a={a} count={`${Object.keys(links).length} / ${n} matched`}>
      <p className="en-help">Tap a word, then tap its meaning. Tap a matched word again to change it.</p>
      <div className="en-match">
        <ol aria-label={a.leftLabel ?? "Words"}>
          {a.pairs.map((p, l) => {
            const linked = links[l] != null;
            const cls = status !== "idle" && linked ? (isRight(l) ? "ok" : "no") : "";
            return (
              <li key={l}>
                <button type="button" aria-pressed={sel === l} disabled={status === "right" || status === "shown"}
                  className={`${cls} ${sel === l ? "en-picked" : ""}`}
                  onClick={() => { if (status === "wrong") setStatus("idle"); setSel(sel === l ? null : l); }}>
                  <span className="en-num" aria-hidden>{linked ? rightOrder.indexOf(links[l]) + 1 : "?"}</span>
                  <Rich text={p.left} />
                </button>
              </li>
            );
          })}
        </ol>
        <ol aria-label={a.rightLabel ?? "Meanings"}>
          {rightOrder.map((r, k) => {
            const owner = linkOf(r);
            return (
              <li key={r}>
                <button type="button" disabled={status === "right" || status === "shown" || sel == null} className={owner != null ? "en-linked" : ""}
                  onClick={() => tapRight(r)}>
                  <span className="en-num" aria-hidden>{k + 1}</span>
                  <Rich text={a.pairs[r].right} />
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      {status === "shown" && (
        <ul className="en-key">
          {a.pairs.map((p, l) => (
            <li key={l}><b><Rich text={p.left} /></b> ➜ <Rich text={p.right} /></li>
          ))}
        </ul>
      )}
      <Feedback status={status} right={a.explain} wrong={`${correct} of ${n} are right. The ones marked in lilac are wrong: tap them and match again.`} />
      <Controls status={status} canCheck={allLinked} onCheck={check}
        onRetry={() => { setLinks(Object.fromEntries(Object.entries(links).filter(([l]) => isRight(Number(l))))); setStatus("idle"); }}
        onShow={() => { setLinks(Object.fromEntries(a.pairs.map((_, l) => [l, l]))); setStatus("shown"); mark.done(); }} />
    </Shell>
  );
}

// ── Put in order: words into a sentence, sentences into a paragraph ──

function OrderActivity({ a }: { a: Extract<EnActivity, { type: "order" }> }) {
  const f = useFlow(a.id, a.items.length);
  const item = a.items[f.i];
  const shown = useMemo(() => mixedOrder(item.parts.length, f.i + item.parts.length * 3), [item, f.i]);
  const [chosen, setChosen] = useState<number[]>([]);
  const full = chosen.length === item.parts.length;
  const built = chosen.map((k) => item.parts[k]);
  const ok = () => [item.parts, ...(item.alt ?? [])].some((p) => p.length === built.length && p.every((x, k) => normalize(x) === normalize(built[k])));
  const reset = () => setChosen([]);
  const sentences = a.mode === "sentences";
  return (
    <Shell a={a} count={f.finished ? undefined : `${f.i + 1} / ${a.items.length}`}>
      {f.finished ? (
        <Summary results={f.results} onRestart={() => { f.restart(); reset(); }} />
      ) : (
        <>
          <Counter i={f.i + Number(f.status === "right" || f.status === "shown")} n={a.items.length} />
          <div className={`en-built ${sentences ? "is-para" : ""}`} aria-live="polite">
            {built.length ? (sentences ? built.map((s, k) => <p key={k}><Rich text={s} /></p>) : <Rich text={built.join(" ")} />) : <span className="text-muted">{sentences ? "Tap the sentences in order." : "Tap the words in order."}</span>}
          </div>
          <div className={sentences ? "tl-opts" : "tl-words"}>
            {shown.map((k) => {
              const used = chosen.includes(k);
              return (
                <button key={`${f.i}-${k}`} type="button" disabled={used || f.status !== "idle"} aria-pressed={used} className={used ? "en-used" : ""}
                  onClick={() => setChosen([...chosen, k])}>
                  <Rich text={item.parts[k]} />
                </button>
              );
            })}
          </div>
          {chosen.length > 0 && f.status === "idle" && (
            <div className="mt-2 flex gap-2">
              <button type="button" className="tl-btn ghost" onClick={() => setChosen(chosen.slice(0, -1))}>Undo</button>
              <button type="button" className="tl-btn ghost" onClick={reset}><RotateCcw size={15} aria-hidden /> Clear</button>
            </div>
          )}
          <Feedback status={f.status} right={item.explain} wrong="The order isn't right yet. Find the subject first, then the verb." answer={sentences ? <ol className="en-key">{item.parts.map((p, k) => <li key={k}><Rich text={p} /></li>)}</ol> : <b><Rich text={item.parts.join(" ")} /></b>} />
          <Controls status={f.status} canCheck={full} hint={item.hint} last={f.i === a.items.length - 1} itemKey={f.i}
            onCheck={() => f.check(ok())} onRetry={() => { f.retry(); reset(); }} onShow={f.show}
            onNext={() => { f.next(); reset(); }} />
        </>
      )}
    </Shell>
  );
}

// ── Complete a dialogue ──

function DialogueActivity({ a }: { a: Extract<EnActivity, { type: "dialogue" }> }) {
  const mark = useActivityMark(a.id);
  const gaps = a.lines.map((l, i) => (l.answers ? i : -1)).filter((i) => i >= 0);
  const [values, setValues] = useState<Record<number, string>>({});
  const [focus, setFocus] = useState<number | null>(gaps[0] ?? null);
  const [status, setStatus] = useState<Status>("idle");
  const right = (i: number) => isAccepted(values[i], a.lines[i].answers ?? []);
  const count = gaps.filter(right).length;
  const used = new Set(Object.values(values).map((v) => normalize(v)));
  return (
    <Shell a={a} count={`${gaps.length} gaps`}>
      {a.bank && (
        <div className="tl-words en-bank" role="group" aria-label="Expressions">
          {a.bank.map((w) => (
            <button key={w} type="button" disabled={status === "right" || status === "shown" || focus == null} aria-pressed={used.has(normalize(w))}
              onClick={() => {
                if (focus == null) return;
                setValues({ ...values, [focus]: w });
                if (status === "wrong") setStatus("idle");
                const next = gaps.find((g) => g !== focus && !values[g]);
                setFocus(next ?? null);
              }}>
              <Rich text={w} />
            </button>
          ))}
        </div>
      )}
      <div className="en-dialogue">
        {a.lines.map((l, i) => {
          const gap = l.answers != null;
          const state = status !== "idle" && gap ? (right(i) ? "ok" : "no") : "";
          return (
            <p key={i}>
              <b>{l.who}:</b>{" "}
              {gap ? (
                <Gapped text={l.text}>
                  {a.bank ? (
                    <button type="button" className={`en-blank ${values[i] ? "filled" : ""} ${state} ${focus === i ? "en-picked" : ""}`} disabled={status === "right" || status === "shown"}
                      onClick={() => setFocus(i)} aria-label={`Gap ${gaps.indexOf(i) + 1}`}>
                      {status === "shown" ? l.answers![0] : values[i] || "   "}
                    </button>
                  ) : (
                    <input className={`en-input en-inline ${state}`} value={status === "shown" ? l.answers![0] : values[i] ?? ""} size={Math.max(8, (values[i] ?? "").length + 2)}
                      aria-label={`Gap ${gaps.indexOf(i) + 1}`} disabled={status === "right" || status === "shown"}
                      onChange={(e) => { setValues({ ...values, [i]: e.target.value }); if (status === "wrong") setStatus("idle"); }} />
                  )}
                </Gapped>
              ) : (
                <Rich text={l.text} />
              )}
            </p>
          );
        })}
      </div>
      <Feedback status={status} right={a.explain} wrong={`${count} of ${gaps.length} are right. Change the ones marked in lilac.`} />
      <Controls status={status} canCheck={gaps.every((g) => values[g]?.trim())} hint={a.lines.find((l) => l.hint)?.hint}
        onCheck={() => { mark.tried(); if (count === gaps.length) { setStatus("right"); mark.done(); } else setStatus("wrong"); }}
        onRetry={() => { setValues(Object.fromEntries(Object.entries(values).filter(([i]) => right(Number(i))))); setStatus("idle"); setFocus(gaps.find((g) => !right(g)) ?? null); }}
        onShow={() => { setStatus("shown"); mark.done(); }} />
    </Shell>
  );
}

// ── Reading: a passage and questions; after checking, the words that give the answer are marked ──

function Highlighted({ text, marks }: { text: string; marks: string[] }) {
  if (!marks.length) return <Rich text={text} />;
  const found = marks.map((m) => ({ m, at: text.indexOf(m) })).filter((x) => x.at >= 0).sort((x, y) => x.at - y.at);
  const out: ReactNode[] = [];
  let pos = 0;
  found.forEach(({ m, at }, k) => {
    if (at < pos) return;
    out.push(<Rich key={`t${k}`} text={text.slice(pos, at)} />, <mark key={`m${k}`} className="en-evidence"><Rich text={m} /></mark>);
    pos = at + m.length;
  });
  out.push(<Rich key="end" text={text.slice(pos)} />);
  return <>{out}</>;
}

function ReadingActivity({ a }: { a: Extract<EnActivity, { type: "reading" }> }) {
  const mark = useActivityMark(a.id);
  const [state, setState] = useState<Record<number, Status>>({});
  const evidence = a.questions.map((q, i) => (state[i] && state[i] !== "idle" && state[i] !== "wrong" ? q.evidence : undefined)).filter(Boolean) as string[];
  useEffect(() => {
    const done = a.questions.every((_, i) => state[i] === "right" || state[i] === "shown");
    if (done) mark.done();
    else if (Object.keys(state).length) mark.tried();
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Shell a={{ ...a, title: a.title }} count={`${a.questions.length} questions`} icon={<ListChecks size={19} aria-hidden />}>
      <div className="en-passage en-reading">
        {a.text.map((p, i) => (
          <p key={i}><Highlighted text={p} marks={evidence} /></p>
        ))}
        {a.source && <p className="en-source">{a.source}</p>}
      </div>
      <ol className="en-questions">
        {a.questions.map((q, i) => (
          <li key={i}>
            <ReadingQuestion q={q} n={i + 1} status={state[i] ?? "idle"} setStatus={(s) => setState((x) => ({ ...x, [i]: s }))} />
          </li>
        ))}
      </ol>
    </Shell>
  );
}

function ReadingQuestion({ q, n, status, setStatus }: { q: EnReadingQ; n: number; status: Status; setStatus: (s: Status) => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const [text, setText] = useState("");
  const options = q.kind === "tf" ? ["True", "False"] : q.kind === "choose" ? q.options : null;
  const answer = q.kind === "tf" ? (q.answer ? 0 : 1) : q.kind === "choose" ? q.answer : -1;
  const selfMark = q.kind === "short" && !q.keywords;
  return (
    <div className="en-rq">
      <p className="prompt">
        <span className="en-qn">{n}</span> <Rich text={q.q} />
      </p>
      {options ? (
        <div className={q.kind === "tf" ? "tl-bins" : "tl-opts"} role="radiogroup">
          {options.map((o, k) => {
            const cls = (status === "right" || status === "shown") && k === answer ? "ok" : status === "wrong" && pick === k ? "no" : "";
            return (
              <button key={k} type="button" role="radio" aria-checked={pick === k} disabled={status !== "idle"} className={`${cls} ${pick === k && status === "idle" ? "en-picked" : ""}`} onClick={() => setPick(k)}>
                {q.kind === "choose" && <span className="key" aria-hidden>{"ABCD"[k]}</span>}
                <span className="min-w-0"><Rich text={o} /></span>
              </button>
            );
          })}
        </div>
      ) : (
        <textarea className="en-input en-area" rows={2} value={text} aria-label="Your answer" disabled={status === "right" || status === "shown"} onChange={(e) => setText(e.target.value)} />
      )}
      {q.kind === "short" && (status === "right" || status === "shown") && (
        <p className="en-model"><b>Model answer:</b> <Rich text={q.model} /></p>
      )}
      <Feedback
        status={status}
        right={[q.explain, q.evidence ? "The marked words in the text give the answer." : ""].filter(Boolean).join(" ")}
        wrong={q.kind === "choose" && pick != null ? q.why?.[pick] ?? "Find the sentence in the text that talks about this, and read it again." : "Find the sentence in the text that talks about this, and read it again."}
        answer={options ? <b><Rich text={options[answer]} /></b> : undefined}
      />
      <Controls
        status={status}
        canCheck={options ? pick != null : Boolean(text.trim())}
        onCheck={() => {
          if (options) setStatus(pick === answer ? "right" : "wrong");
          else if (selfMark || q.kind !== "short") setStatus("shown");
          else setStatus(hasKeywords(text, q.keywords!) ? "right" : "wrong");
        }}
        onRetry={() => { setStatus("idle"); setPick(null); }}
        onShow={() => setStatus("shown")}
      />
    </div>
  );
}

// ── Guided paragraph ──

function BuildActivity({ a }: { a: Extract<EnActivity, { type: "build" }> }) {
  const mark = useActivityMark(a.id);
  const [parts, setParts] = useState<string[]>(() => a.steps.map(() => ""));
  const [edit, setEdit] = useState<string | null>(null);
  const sentence = (k: number) => {
    const s = (a.steps[k].starter + parts[k]).trim();
    return parts[k].trim() ? (/[.!?]$/.test(s) ? s : `${s}.`) : "";
  };
  const paragraph = a.steps.map((_, k) => sentence(k)).filter(Boolean).join(" ");
  const filled = parts.filter((p) => p.trim()).length;
  return (
    <Shell a={a} count={`${filled} / ${a.steps.length} sentences`} icon={<PenLine size={19} aria-hidden />}>
      {edit == null ? (
        <>
          <ol className="en-steps">
            {a.steps.map((s, k) => (
              <li key={k}>
                <p className="en-ask"><Rich text={s.ask} /></p>
                <label className="en-starter">
                  <span>{s.starter}</span>
                  <input className="en-input" value={parts[k]} aria-label={s.ask} placeholder={s.example ? s.example.slice(s.starter.length) : "..."}
                    onChange={(e) => { const p = [...parts]; p[k] = e.target.value; setParts(p); if (e.target.value.trim()) mark.tried(); }} />
                </label>
                {s.hint && <p className="en-help"><Lightbulb size={14} aria-hidden /> <Rich text={s.hint} /></p>}
              </li>
            ))}
          </ol>
          <div className="en-preview" aria-live="polite">
            <p className="tl-label">Your paragraph</p>
            <p>{paragraph || <span className="text-muted">Your sentences will appear here as you write.</span>}</p>
          </div>
          <div className="tl-act-foot">
            <div className="flex flex-wrap gap-2">
              <button type="button" className="tl-btn" disabled={filled < Math.min(3, a.steps.length)} onClick={() => setEdit(paragraph)}>
                <PenLine size={16} aria-hidden /> Edit my paragraph
              </button>
            </div>
          </div>
        </>
      ) : (
        <WritingPad id={a.id} question="Read your paragraph. Join short sentences with and, but, because or so, and add details. Then check it." initial={edit}
          model={a.model} onSaved={() => mark.done()} back={() => setEdit(null)} />
      )}
    </Shell>
  );
}
