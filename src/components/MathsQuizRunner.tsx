"use client";

import Link from "@/components/ui/Link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Eye, Lightbulb, RotateCcw, Shuffle, ThumbsDown, ThumbsUp, X } from "lucide-react";
import type { MathsQuestion } from "@/lib/content";
import { isRightAnswer, SELF_RIGHT, SELF_WRONG } from "@/lib/maths-check";
import { MathText } from "@/components/MathText";
import { MathsFigure } from "@/components/MathsNotes";
import { RewardModal, useAward } from "@/components/Reward";
import { revealBelow } from "@/lib/scroll";
import { ProgressRing } from "@/components/ui/ProgressRing";

/** A quiz question with its index in the chapter's full quiz (so the server can mark it). */
export type RunnerMathsQuestion = MathsQuestion & { index: number };

const typed = (q: MathsQuestion) => !q.options?.length && Boolean(q.accepted?.length);

function Dot({ state, current }: { state: "right" | "wrong" | "todo"; current: boolean }) {
  return (
    <span
      className={`block w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full flex-none ${current ? "ring-2 ring-white ring-offset-2 ring-offset-bg" : ""} ${
        state === "right" ? "bg-gold" : state === "wrong" ? "bg-royal" : "bg-line"
      }`}
    />
  );
}

function Working({ q }: { q: MathsQuestion }) {
  if (!q.steps.length && !q.explanation) return null;
  return (
    <div className="mt-3 space-y-2">
      {q.steps.length > 0 && (
        <ol className="m-steps list-decimal pl-6 text-[0.95rem] leading-[1.8]">
          {q.steps.map((s, i) => (
            <li key={i}>
              <MathText text={s} />
            </li>
          ))}
        </ol>
      )}
      {q.explanation && (
        <p className="text-[0.95rem] text-muted leading-relaxed">
          <MathText text={q.explanation} />
        </p>
      )}
    </div>
  );
}

/**
 * Mathematics quiz: multiple choice, true/false, typed numbers and fill-in-the-blank (marked automatically),
 * and problem-solving questions (work it out, see the answer, then mark yourself). Hints and full working after each.
 */
export function MathsQuizRunner({
  questions,
  itemId,
  done,
  nextHref,
  nextLabel,
  kind = "quiz",
  showNumericKeyboard = true,
}: {
  questions: RunnerMathsQuestion[];
  /** "pastpaper": Science Paper I practice, which completes the Past papers step. */
  kind?: "quiz" | "pastpaper";
  itemId: string;
  done: boolean;
  nextHref?: string;
  nextLabel?: string;
  /** The keypad is for Mathematics chapter quizzes; other subjects retain their native input. */
  showNumericKeyboard?: boolean;
}) {
  const baseOrder = useMemo(() => questions.map((_, i) => i), [questions]);
  const [order, setOrder] = useState(baseOrder);
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [input, setInput] = useState("");
  const [hint, setHint] = useState(false);
  const [shown, setShown] = useState(false); // problem solving: answer revealed, waiting for self-mark
  const [finished, setFinished] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const insertInputText = (value: string) => {
    const field = inputRef.current;
    if (!field) return;
    const start = field.selectionStart ?? input.length;
    const end = field.selectionEnd ?? start;
    const next = `${input.slice(0, start)}${value}${input.slice(end)}`;
    setInput(next);
    requestAnimationFrame(() => {
      field.focus({ preventScroll: true });
      field.setSelectionRange(start + value.length, start + value.length);
    });
  };
  const eraseInputText = () => {
    const field = inputRef.current;
    if (!field) return;
    const start = field.selectionStart ?? input.length;
    const end = field.selectionEnd ?? start;
    if (start === 0 && end === 0) return;
    const from = start === end ? Math.max(0, start - 1) : start;
    setInput(`${input.slice(0, from)}${input.slice(end)}`);
    requestAnimationFrame(() => {
      field.focus({ preventScroll: true });
      field.setSelectionRange(from, from);
    });
  };
  const { result, pending, claim, clear } = useAward(kind, itemId);

  const qi = order[pos];
  const q = questions[qi];
  const picked = answers[qi];
  const feedbackRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // On phones the answer's explanation opens below the screen: once the student answers, scroll so the
  // explanation and the Next button show above the bottom menu, without pushing the explanation's top off screen.
  useEffect(() => {
    if (picked) revealBelow(feedbackRef.current, nextRef.current);
  }, [picked]);
  const right = (i: number) => isRightAnswer(questions[i], answers[i]);
  const correctCount = order.filter(right).length;

  const answer = useCallback(
    (value: string) => {
      if (picked || finished || !value.trim()) return;
      setAnswers((a) => ({ ...a, [qi]: value }));
    },
    [picked, finished, qi],
  );

  const next = useCallback(async () => {
    if (!picked) return;
    setInput("");
    setHint(false);
    setShown(false);
    if (pos < order.length - 1) {
      setPos((p) => p + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setFinished(true);
      // The server marks by the question's place in the chapter's full quiz.
      await claim(Object.fromEntries(order.map((i) => [questions[i].index, answers[i]])));
    }
  }, [picked, pos, order, claim, answers, questions]);

  const restart = (list: number[], shuffle: boolean) => {
    const o = [...list];
    if (shuffle)
      for (let i = o.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [o[i], o[j]] = [o[j], o[i]];
      }
    setOrder(o);
    setAnswers({});
    setPos(0);
    setInput("");
    setHint(false);
    setShown(false);
    setFinished(false);
    clear();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished || !q) return;
      const inField = (e.target as HTMLElement)?.closest("input,textarea");
      if (e.key === "Enter") {
        if (inField && !picked) return; // the form submits the typed answer
        if (picked) next();
        return;
      }
      if (inField || !q.options?.length) return;
      const k = e.key.toUpperCase();
      const idx = ["1", "2", "3", "4"].indexOf(k);
      if (idx >= 0 && q.options[idx]) answer(q.options[idx].key);
      else if (q.options.some((o) => o.key === k)) answer(k);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, picked, answer, next, finished]);

  useEffect(() => {
    if (q && typed(q) && !picked) inputRef.current?.focus({ preventScroll: true });
  }, [q, picked]);

  if (!questions.length) return <p className="text-muted">No questions here yet.</p>;

  if (finished) {
    const pct = Math.round((correctCount / order.length) * 100);
    const wrong = order.filter((i) => !right(i));
    return (
      <div className="max-w-[820px] mx-auto space-y-5">
        <div className="glass p-8 text-center">
          <ProgressRing value={pct} size={140} stroke={11}>
            <span className="display text-4xl font-bold">{pct}%</span>
          </ProgressRing>
          <h2 className="display text-3xl font-bold mt-4">{pct >= 80 ? "Passed! Well done" : pct >= 50 ? "Good effort!" : "Keep going!"}</h2>
          <p className="text-muted mt-1">
            {correctCount} of {order.length} correct{pct < 80 && " · 80% needed to pass"}
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {nextHref && pct >= 80 && (
              <Link href={nextHref} className="btn btn-gold">
                {nextLabel ?? "Next"} <ArrowRight size={16} />
              </Link>
            )}
            <button onClick={() => restart(baseOrder, true)} className="btn btn-ghost" disabled={pending}>
              <Shuffle size={16} /> Retry shuffled
            </button>
            {wrong.length > 0 && (
              <button onClick={() => restart(wrong, false)} className="btn btn-ghost">
                <RotateCcw size={16} /> Practise {wrong.length} missed
              </button>
            )}
          </div>
        </div>
        {wrong.length > 0 && (
          <div className="glass p-5 sm:p-6">
            <h3 className="font-extrabold mb-4">Review what you missed</h3>
            <ol className="space-y-4">
              {wrong.map((i) => {
                const w = questions[i];
                return (
                  <li key={i} className="rounded-2xl border border-line p-4">
                    <MathText text={w.question} block className="font-bold" />
                    <p className="text-sm mt-2 text-gold flex gap-1.5">
                      <Check size={15} className="flex-none mt-1" />
                      <span>
                        <MathText text={w.correct} />
                      </span>
                    </p>
                    <div className="text-sm">
                      <Working q={w} />
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
        <RewardModal kind={kind} result={order.length === questions.length ? result : null} onClose={clear} nextHref={nextHref} nextLabel={nextLabel} />
      </div>
    );
  }

  const isRight = picked ? right(qi) : false;
  const correctOption = q.options?.find((o) => o.key === q.answer);

  return (
    <div className="max-w-[820px] mx-auto">
      <div className="flex items-center justify-between gap-3 mb-4">
        <p className="text-sm font-bold text-muted">
          Question {pos + 1} <span className="text-faint">/ {order.length}</span>
          {done && <span className="ml-2 text-gold">· completed before</span>}
        </p>
        <span className="chip !text-gold !border-gold/30">
          <Check size={13} /> {correctCount}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-6" aria-hidden>
        {order.map((i, k) => (
          <Dot key={k} current={k === pos} state={answers[i] ? (right(i) ? "right" : "wrong") : "todo"} />
        ))}
      </div>

      <div key={qi} className="glass p-4 sm:p-8">
        <div className="flex flex-wrap gap-2 mb-4">
          {q.difficulty && <span className="chip">{q.difficulty}</span>}
          {q.typeLabel && <span className="chip">{q.typeLabel}</span>}
        </div>
        <h2 className="text-lg sm:text-xl font-bold leading-relaxed">
          <MathText text={q.question} />
        </h2>
        {q.diagram && <MathsFigure d={q.diagram} />}
        {q.images?.map((d) => <MathsFigure key={d.src} d={d} />)}

        {q.hint && !picked && !shown && (
          <div className="mt-4">
            {hint ? (
              <p className="rounded-2xl border border-line bg-card-2 p-3 text-[0.95rem] flex gap-2">
                <Lightbulb size={18} className="text-gold flex-none mt-0.5" />
                <span>
                  <MathText text={q.hint} />
                </span>
              </p>
            ) : (
              <button onClick={() => setHint(true)} className="text-sm font-bold text-lilac hover:text-white flex items-center gap-1.5">
                <Lightbulb size={15} /> Show a hint
              </button>
            )}
          </div>
        )}

        {q.options?.length ? (
          <div className="grid gap-2.5 sm:gap-3 mt-5 sm:mt-6" role="radiogroup">
            {q.options.map((o, i) => {
              const chosen = picked === o.key;
              const isKey = o.key === q.answer || Boolean(q.answers?.includes(o.key));
              const correct = picked && isKey;
              const wrong = chosen && !isKey;
              return (
                <button
                  key={o.key}
                  role="radio"
                  aria-checked={chosen}
                  onClick={() => answer(o.key)}
                  disabled={Boolean(picked)}
                  className={`group flex items-center gap-3 sm:gap-4 text-left rounded-2xl border-2 px-3.5 sm:px-4 py-3 sm:py-3.5 transition-all ${
                    correct
                      ? "border-gold bg-card-2"
                      : wrong
                        ? "border-lilac bg-card-2 shake"
                        : picked
                          ? "border-line opacity-60"
                          : "border-line bg-card hover:border-neon hover:bg-card-2 hover:-translate-y-0.5"
                  }`}
                >
                  <span
                    className={`grid place-items-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl font-extrabold flex-none ${
                      correct ? "bg-gold text-bg" : wrong ? "bg-royal text-white" : "bg-electric group-hover:bg-violet"
                    }`}
                  >
                    {correct ? <Check size={18} strokeWidth={3} /> : wrong ? <X size={18} strokeWidth={3} /> : o.key}
                  </span>
                  <span className="quiz-choice font-semibold leading-snug">
                    <MathText text={o.text} />
                  </span>
                  <kbd className="ml-auto hidden sm:block text-[10px] text-faint">{i + 1}</kbd>
                </button>
              );
            })}
          </div>
        ) : typed(q) ? (
          <form
            className="mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              answer(input);
            }}
          >
            <label className="sr-only" htmlFor="maths-answer">
              Your answer
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="maths-answer"
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={Boolean(picked)}
                inputMode={q.type === "numeric" ? (showNumericKeyboard ? "none" : "decimal") : "text"}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={q.type === "numeric" ? "Type your answer, e.g. 22" : q.type === "fill_blank" ? "Type the missing part" : "Type your answer"}
                className="input math-text flex-1 !text-lg"
              />
              {!picked && (
                <button type="submit" className="btn btn-gold !min-h-[52px]" disabled={!input.trim()}>
                  Check
                </button>
              )}
            </div>
            {showNumericKeyboard && q.type === "numeric" && !picked && (
              <div className="grid grid-cols-6 gap-1 min-[26rem]:gap-2 mt-3" aria-label="Math keyboard">
                {["7", "8", "9", "÷", "×", "⌫", "4", "5", "6", "(", ")", "Clear", "1", "2", "3", ".", "−", "+", "0", "/", "^", "%", "√", "π", "x", "="].map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-label={key === "⌫" ? "Delete previous character" : key === "Clear" ? "Clear answer" : key}
                    onClick={() => key === "Clear" ? setInput("") : key === "⌫" ? eraseInputText() : insertInputText(key)}
                    className="min-h-11 rounded-xl border border-line bg-card-2 font-semibold text-white transition-colors hover:border-gold hover:text-gold active:bg-electric/40"
                  >
                    {key === "Clear" ? (
                      <>
                        <span className="min-[26rem]:hidden">AC</span>
                        <span className="hidden min-[26rem]:inline">Clear</span>
                      </>
                    ) : key}
                  </button>
                ))}
              </div>
            )}
          </form>
        ) : (
          !picked && (
            <div className="mt-6 rounded-2xl border border-dashed border-line p-4">
              <p className="text-sm text-muted">Work it out on paper first, then check the answer.</p>
              {!shown ? (
                <button onClick={() => setShown(true)} className="btn mt-3">
                  <Eye size={16} /> Show the answer
                </button>
              ) : (
                <div className="mt-3">
                  <p className="font-bold text-gold flex gap-1.5">
                    <Check size={17} className="flex-none mt-1" />
                    <span>
                      <MathText text={q.correct} />
                    </span>
                  </p>
                  <Working q={q} />
                  <p className="text-sm font-bold mt-4">Did you get it right?</p>
                  <div className="grid grid-cols-2 gap-3 mt-2">
                    <button onClick={() => answer(SELF_WRONG)} className="btn btn-ghost !border-lilac">
                      <ThumbsDown size={16} className="text-lilac" /> Not yet
                    </button>
                    <button onClick={() => answer(SELF_RIGHT)} className="btn btn-gold">
                      <ThumbsUp size={16} /> Yes, I got it
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        )}

        {picked && (
          <div ref={feedbackRef} className={`mt-5 sm:mt-6 rounded-2xl p-4 border pop bg-card-2 ${isRight ? "border-gold" : "border-lilac"}`}>
            <p className={`font-extrabold flex gap-1.5 ${isRight ? "text-gold" : "text-lilac"}`}>
              {isRight ? <Check size={17} className="flex-none mt-1" /> : <X size={17} className="flex-none mt-1" />}
              <span>
                {isRight ? "Correct! " : "The answer is "}
                {(!isRight || !q.options?.length) && <MathText text={correctOption && !(q.answers && q.answers.length > 1) ? `${correctOption.key}. ${correctOption.text}` : q.correct} />}
              </span>
            </p>
            {!isRight && typed(q) && (
              <button onClick={() => setAnswers((a) => ({ ...a, [qi]: SELF_RIGHT }))} className="text-xs text-muted hover:text-white underline underline-offset-4 mt-2">
                I wrote the same answer in another way · count it as correct
              </button>
            )}
            <Working q={q} />
          </div>
        )}
      </div>

      <div className="flex justify-end mt-5">
        <button ref={nextRef} onClick={next} disabled={!picked || pending} className="btn btn-gold !min-h-[52px] !px-7 w-full sm:w-auto">
          {pos < order.length - 1 ? "Next" : "See results"} <ArrowRight size={18} />
        </button>
      </div>
      <p className="text-center text-[11px] text-faint mt-4 hidden sm:block">Keys: 1–4 or A–D to answer · Enter to check and for next</p>
    </div>
  );
}
