"use client";

import Link from "@/components/ui/Link";
import { useMemo, useRef, useState } from "react";
import { ArrowRight, Check, RotateCcw, Shuffle, X } from "lucide-react";
import { checkQuiz, LEVEL_LABEL, mixedOrder, QUIZ_TYPE_LABEL, type EnLevel, type EnQuizQ } from "@/lib/english";
import { RewardModal, useAward } from "@/components/Reward";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { Picture } from "./Activities";
import { Rich, RichParagraphs } from "./Rich";
import "../tamil/lesson.css";
import "./english.css";

const LEVELS: (EnLevel | "all")[] = ["all", "easy", "intermediate", "advanced"];

/**
 * The chapter quiz: the student works alone (no hints), sees the right answer and the reason after each question,
 * and a full run of every level is scored on the server (awardActivity) like the other subjects' quizzes.
 */
export function EnglishQuiz({ questions, itemId, done, nextHref, nextLabel }: { questions: EnQuizQ[]; itemId: string; done: boolean; nextHref: string; nextLabel: string }) {
  const [level, setLevel] = useState<EnLevel | "all">("all");
  const [order, setOrder] = useState<number[]>(() => questions.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const [finished, setFinished] = useState(false);
  const { result, pending, claim, clear } = useAward("quiz", itemId);
  const top = useRef<HTMLDivElement>(null);

  const counts = useMemo(() => Object.fromEntries(LEVELS.map((l) => [l, l === "all" ? questions.length : questions.filter((q) => q.level === l).length])), [questions]);
  const qi = order[pos];
  const q = questions[qi];
  const right = (i: number) => checkQuiz(questions[i], answers[i]);
  const score = order.filter(right).length;
  const fullRun = order.length === questions.length;

  function start(l: EnLevel | "all", list?: number[], shuffle = false) {
    let o = list ?? questions.map((_, i) => i).filter((i) => l === "all" || questions[i].level === l);
    if (shuffle) o = [...o].sort(() => Math.random() - 0.5);
    setLevel(l);
    setOrder(o);
    setPos(0);
    setAnswers({});
    setChecked(false);
    setFinished(false);
    clear();
  }

  async function next() {
    if (pos < order.length - 1) {
      setPos(pos + 1);
      setChecked(false);
      top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      setFinished(true);
      if (fullRun) await claim(answers);
    }
  }

  if (!questions.length) return <p className="text-muted">The quiz for this chapter is coming soon.</p>;

  if (finished) {
    const pct = Math.round((score / order.length) * 100);
    const missed = order.filter((i) => !right(i));
    return (
      <div className="max-w-[820px] mx-auto space-y-5 en">
        <div className="glass p-8 text-center">
          <ProgressRing value={pct} size={140} stroke={11}>
            <span className="display text-4xl font-bold">{pct}%</span>
          </ProgressRing>
          <h2 className="display text-3xl font-bold mt-4">{pct >= 80 ? "Passed! Well done" : pct >= 50 ? "Good effort!" : "Keep going!"}</h2>
          <p className="text-muted mt-1">
            {score} of {order.length} correct{level !== "all" ? ` · ${LEVEL_LABEL[level]} level` : ""}
            {fullRun && pct < 80 && " · 80% needed to pass"}
          </p>
          {!fullRun && <p className="text-xs text-faint mt-2">Do all the levels together to complete this step.</p>}
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {fullRun && pct >= 80 && (
              <Link href={nextHref} className="btn btn-gold">
                {nextLabel} <ArrowRight size={16} />
              </Link>
            )}
            <button className="btn btn-ghost" disabled={pending} onClick={() => start(level, undefined, true)}>
              <Shuffle size={16} /> Retry shuffled
            </button>
            {missed.length > 0 && (
              <button className="btn btn-ghost" onClick={() => start(level, missed)}>
                <RotateCcw size={16} /> Practise {missed.length} missed
              </button>
            )}
          </div>
        </div>
        {missed.length > 0 && (
          <div className="glass p-5 sm:p-6">
            <h3 className="font-extrabold mb-4">Review what you missed</h3>
            <ol className="space-y-4">
              {missed.map((i) => (
                <li key={i} className="rounded-2xl border border-line p-4">
                  <p className="font-bold">
                    <Rich text={questions[i].q} />
                  </p>
                  <p className="text-sm mt-1 text-gold">
                    <Check size={15} className="inline" /> <Rich text={answerText(questions[i])} />
                  </p>
                  <p className="text-sm text-muted mt-1">
                    <Rich text={questions[i].explain} />
                  </p>
                </li>
              ))}
            </ol>
          </div>
        )}
        <RewardModal kind="quiz" result={fullRun ? result : null} onClose={clear} nextHref={nextHref} nextLabel={nextLabel} />
      </div>
    );
  }

  const ok = checked && right(qi);
  return (
    <div className="max-w-[820px] mx-auto en" ref={top}>
      <div className="en-levels" role="tablist" aria-label="Level">
        {LEVELS.map((l) => (
          <button key={l} type="button" role="tab" aria-selected={l === level} className={l === level ? "on" : ""} disabled={!counts[l]} onClick={() => start(l)}>
            {l === "all" ? "All levels" : LEVEL_LABEL[l]} · {counts[l]}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 mb-3">
        <p className="text-sm font-bold text-muted">
          Question {pos + 1} <span className="text-faint">/ {order.length}</span>
          {done && <span className="ml-2 text-gold">· completed before</span>}
        </p>
        <span className="chip !text-gold">
          <Check size={13} /> {order.slice(0, pos + Number(checked)).filter(right).length}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-5" aria-hidden>
        {order.map((i, k) => (
          <span key={k} className={`block w-3 h-3 rounded-full ${k === pos ? "ring-2 ring-white ring-offset-2 ring-offset-bg" : ""} ${k < pos || (k === pos && checked) ? (right(i) ? "bg-gold" : "bg-royal") : "bg-line"}`} />
        ))}
      </div>
      <div className="glass p-4 sm:p-7 tl" key={`${level}-${qi}-${order.length}`}>
        <div className="flex flex-wrap gap-2 mb-3">
          <span className="chip">{LEVEL_LABEL[q.level]}</span>
          <span className="chip">{QUIZ_TYPE_LABEL[q.type] ?? "Question"}</span>
        </div>
        {q.passage && (
          <div className="en-passage">
            <RichParagraphs text={q.passage} />
          </div>
        )}
        {q.image && <Picture image={q.image} className="en-figure-sm" />}
        <h2 className="text-lg sm:text-xl font-bold leading-relaxed">
          <Rich text={q.q} />
        </h2>
        <QuizInput q={q} value={answers[qi]} checked={checked} onChange={(v) => setAnswers({ ...answers, [qi]: v })} />
        {checked && (
          <div className={`en-feedback ${ok ? "is-ok" : "is-no"}`} role="status">
            <b>{ok ? <><Check size={16} aria-hidden /> Correct!</> : <><X size={16} aria-hidden /> The answer: <Rich text={answerText(q)} /></>}</b>
            {!ok && q.why && q.answer != null && answers[qi] && q.why[Number(answers[qi])] && (
              <p>
                <Rich text={q.why[Number(answers[qi])]!} />
              </p>
            )}
            <p>
              <Rich text={q.explain} />
            </p>
          </div>
        )}
      </div>
      <div className="flex justify-end mt-5">
        {checked ? (
          <button onClick={next} disabled={pending} className="btn btn-gold !min-h-[52px] !px-7 w-full sm:w-auto">
            {pos < order.length - 1 ? "Next" : "See results"} <ArrowRight size={18} />
          </button>
        ) : (
          <button onClick={() => setChecked(true)} disabled={!answers[qi]} className="btn btn-gold !min-h-[52px] !px-7 w-full sm:w-auto">
            <Check size={18} /> Check answer
          </button>
        )}
      </div>
    </div>
  );
}

/** The right answer, as text. */
function answerText(q: EnQuizQ) {
  if (q.type === "order") return (q.words ?? []).join(" ");
  if (q.type === "match") return (q.pairs ?? []).map((p) => `${p.left} ➜ ${p.right}`).join("; ");
  if (q.type === "error" && q.words && q.answer != null) return `"${q.words[q.answer]}" is wrong.`;
  if (q.options && q.answer != null) return q.options[q.answer];
  const typed = q.answers?.[0] ?? "";
  // A whole sentence is shown with its full stop (the stored answer leaves it out so it doesn't have to be typed).
  return /^[A-Z].* .*[^.?!"]$/.test(typed) ? `${typed}.` : typed;
}

function QuizInput({ q, value, checked, onChange }: { q: EnQuizQ; value?: string; checked: boolean; onChange: (v: string) => void }) {
  if (q.type === "order") return <OrderInput q={q} checked={checked} onChange={onChange} />;
  if (q.type === "match") return <MatchInput q={q} checked={checked} onChange={onChange} />;
  if (q.type === "error" && q.words) {
    return (
      <div className="tl-act en-plain">
        <div className="tl-words en-sentence mt-4">
          {q.words.map((w, k) => (
            <button key={k} type="button" aria-pressed={value === String(k)} disabled={checked}
              className={checked && k === q.answer ? "no" : value === String(k) ? "en-picked" : ""} onClick={() => onChange(String(k))}>
              {w}
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (q.options) {
    return (
      <div className="tl-act en-plain">
        <div className="tl-opts mt-4" role="radiogroup">
          {q.options.map((o, k) => (
            <button key={k} type="button" role="radio" aria-checked={value === String(k)} disabled={checked}
              className={checked && k === q.answer ? "ok" : checked && value === String(k) ? "no" : value === String(k) ? "en-picked" : ""}
              onClick={() => onChange(String(k))}>
              <span className="key" aria-hidden>{"ABCD"[k]}</span>
              <span className="min-w-0"><Rich text={o} /></span>
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <textarea className="en-input en-area mt-4" rows={q.type === "rewrite" ? 2 : 1} value={value ?? ""} disabled={checked} aria-label="Your answer"
      autoCapitalize="off" spellCheck={false} onChange={(e) => onChange(e.target.value)} placeholder="Type your answer" />
  );
}

function OrderInput({ q, checked, onChange }: { q: EnQuizQ; checked: boolean; onChange: (v: string) => void }) {
  const parts = q.words ?? [];
  const shown = useMemo(() => mixedOrder(parts.length, parts.length * 5 + q.q.length), [parts.length, q.q.length]);
  const [chosen, setChosen] = useState<number[]>([]);
  const sentences = parts.some((p) => p.split(" ").length > 4);
  const set = (c: number[]) => {
    setChosen(c);
    onChange(c.length === parts.length ? c.map((k) => parts[k]).join(" | ") : "");
  };
  return (
    <div className="tl-act en-plain mt-4">
      <div className={`en-built ${sentences ? "is-para" : ""}`}>
        {chosen.length ? (sentences ? chosen.map((k) => <p key={k}><Rich text={parts[k]} /></p>) : chosen.map((k) => parts[k]).join(" ")) : <span className="text-muted">Tap in order.</span>}
      </div>
      <div className={sentences ? "tl-opts" : "tl-words"}>
        {shown.map((k) => (
          <button key={k} type="button" disabled={checked || chosen.includes(k)} className={chosen.includes(k) ? "en-used" : ""} onClick={() => set([...chosen, k])}>
            <Rich text={parts[k]} />
          </button>
        ))}
      </div>
      {!checked && chosen.length > 0 && (
        <button type="button" className="tl-btn ghost mt-2" onClick={() => set([])}>
          <RotateCcw size={15} aria-hidden /> Clear
        </button>
      )}
    </div>
  );
}

function MatchInput({ q, checked, onChange }: { q: EnQuizQ; checked: boolean; onChange: (v: string) => void }) {
  const pairs = q.pairs ?? [];
  const right = useMemo(() => mixedOrder(pairs.length, pairs.length * 11 + q.q.length), [pairs.length, q.q.length]);
  const [sel, setSel] = useState<number | null>(null);
  const [links, setLinks] = useState<Record<number, number>>({});
  function link(r: number) {
    if (sel == null || checked) return;
    const next = Object.fromEntries(Object.entries(links).filter(([, v]) => v !== r)) as Record<number, number>;
    next[sel] = r;
    setLinks(next);
    setSel(null);
    onChange(Object.keys(next).length === pairs.length ? pairs.map((_, l) => next[l]).join(",") : "");
  }
  return (
    <div className="tl-act en-plain">
      <div className="en-match mt-4">
        <ol>
          {pairs.map((p, l) => (
            <li key={l}>
              <button type="button" disabled={checked} aria-pressed={sel === l} className={`${sel === l ? "en-picked" : ""} ${checked && links[l] != null ? (pairs[links[l]].right === p.right ? "ok" : "no") : ""}`} onClick={() => setSel(sel === l ? null : l)}>
                <span className="en-num">{links[l] != null ? right.indexOf(links[l]) + 1 : "?"}</span>
                <Rich text={p.left} />
              </button>
            </li>
          ))}
        </ol>
        <ol>
          {right.map((r, k) => (
            <li key={r}>
              <button type="button" disabled={checked || sel == null} className={Object.values(links).includes(r) ? "en-linked" : ""} onClick={() => link(r)}>
                <span className="en-num">{k + 1}</span>
                <Rich text={pairs[r].right} />
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
