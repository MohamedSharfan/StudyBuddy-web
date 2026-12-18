"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Check, RotateCcw } from "lucide-react";
import Link from "@/components/ui/Link";
import { RichText } from "@/components/RichText";
import type { TamilReview } from "@/lib/content";
import type { PaperQuestion } from "@/lib/tamil-papers";

type Lesson = { id: string; title: string; source: string; href: string; review?: TamilReview };
type Result = "known" | "retry";
type Progress = Record<string, Result>;
type Props = { lessons: Lesson[]; initialLesson?: string; questions: PaperQuestion[]; student?: string };

function LessonNotes({ lesson }: { lesson: Lesson }) {
  const review = lesson.review!;
  return (
    <div className="mt-3">
      <p className="text-lilac text-sm font-bold">{lesson.source}</p>
      <h3 className="font-bold mt-1">{lesson.title}</h3>
      {review.principle && <p className="mt-2">{review.principle}</p>}
      <ul className="list-disc pl-5 marker:text-gold mt-3 space-y-1.5">
        {review.points.map((point, i) => <li key={i}>{point}</li>)}
      </ul>
      {review.recall && (
        <div className="border-t border-line-strong mt-4 pt-4">
          <p className="font-semibold text-lilac mb-1">Answer from memory</p>
          <p>{review.recall.question}</p>
          <details className="mt-1">
            <summary className="text-gold font-bold cursor-pointer py-2">Check the answer</summary>
            <p className="whitespace-pre-line">{review.recall.answer}</p>
          </details>
        </div>
      )}
      <Link href={lesson.href} className="inline-flex gap-2 items-center mt-2 py-2 text-sm font-bold text-lilac hover:text-white">
        <BookOpen size={17} aria-hidden /> Full lesson notes <ArrowRight size={16} aria-hidden />
      </Link>
    </div>
  );
}

const button = "rounded-xl border border-line-strong font-bold text-sm leading-6 min-h-11 px-3 py-2 cursor-pointer hover:border-lilac disabled:cursor-default disabled:opacity-40";

// Only review flags are remembered. The student's writing stays in memory on this page.
export function PaperWorkbook({ lessons, initialLesson, questions, student }: Props) {
  const [selected, setSelected] = useState(initialLesson ?? lessons[0].id);
  const lesson = lessons.find((l) => l.id === selected)!;
  const [filter, setFilter] = useState(initialLesson && questions.some((q) => q.lesson === initialLesson) ? initialLesson : "");
  const [retry, setRetry] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Progress>({});
  const storageKey = "sb-ta-papers-v1-" + (student ?? "guest");
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
      if (saved && typeof saved === "object") setResults(saved);
    } catch { /* Practice works without browser storage. */ }
  }, [storageKey]);

  const filtered = filter ? questions.filter((q) => q.lesson === filter) : questions;
  const missed = filtered.filter((q) => results[q.id] === "retry");
  const known = filtered.filter((q) => results[q.id] === "known").length;
  // Freeze the retry round so a correct answer never advances the screen while it is being read.
  const queue = retry ? filtered.filter((q) => retry.includes(q.id)) : filtered;
  const current = queue[index];
  const currentLesson = current && lessons.find((l) => l.id === current.lesson)!;
  const counts = new Map<string, number>();
  for (const q of questions) counts.set(q.lesson, (counts.get(q.lesson) ?? 0) + 1);

  function record(value: Result) {
    const updated = { ...results, [current.id]: value };
    setResults(updated);
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
      localStorage.setItem(storageKey, JSON.stringify({ ...saved, ...updated }));
    } catch { /* Private browsing or storage full. */ }
  }

  function move(position: number) {
    setIndex(position);
    const panel = document.getElementById("practice");
    panel?.focus({ preventScroll: true });
    panel?.scrollIntoView?.({ block: "start" });
  }

  function chooseFilter(id: string) {
    setFilter(id);
    setRetry(null);
    move(0);
  }

  return (
    <>
      {lesson.review && (
        <section className="glass p-4 sm:p-6">
          <label htmlFor="ta-lesson" className="font-bold block mb-3">Lesson summaries · {lessons.length}</label>
          <select id="ta-lesson" className="input max-w-full min-w-0" value={selected} onChange={(e) => setSelected(e.target.value)}>
            {lessons.map((l, i) => <option key={l.id} value={l.id}>{i + 1}. {l.title}</option>)}
          </select>
          <LessonNotes key={lesson.id} lesson={lesson} />
          <div className="flex flex-wrap gap-2 mt-2 items-center">
            {counts.has(lesson.id) && (
              <button className={button + " inline-flex items-center gap-2 text-gold"} onClick={() => chooseFilter(lesson.id)}>
                Questions on this lesson ({counts.get(lesson.id)}) <ArrowDown size={15} aria-hidden />
              </button>
            )}
            {lessons.length > 1 && (
              <button className={button + " inline-flex items-center gap-2"} onClick={() => {
                setSelected(lessons[(lessons.indexOf(lesson) + 1) % lessons.length].id);
                document.getElementById("ta-lesson")?.focus();
              }}>
                {lesson === lessons.at(-1) ? "First summary" : "Next summary"} <ArrowRight size={15} aria-hidden />
              </button>
            )}
          </div>
        </section>
      )}
      <section id="practice" tabIndex={-1} className="glass p-4 sm:p-6 scroll-mt-32 focus:outline-none">
        <h2 className="font-bold text-lg leading-8">Past-paper questions</h2>
        {lesson.review && counts.size > 1 && (
          <select className="input mt-3 max-w-full min-w-0" aria-label="Lesson to practise" value={filter} onChange={(e) => chooseFilter(e.target.value)}>
            <option value="">All lessons ({questions.length})</option>
            {lessons.filter((l) => counts.has(l.id)).map((l) => (
              <option key={l.id} value={l.id}>{l.title} ({counts.get(l.id)})</option>
            ))}
          </select>
        )}
        {current ? (
          <>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-muted">Understood {known} / {filtered.length}</span>
              {(missed.length > 0 || retry) && (
                <button className={button + " inline-flex items-center gap-2 text-gold"} onClick={() => {
                  setRetry(retry ? null : missed.map((q) => q.id));
                  move(0);
                }}>
                  <RotateCcw size={15} />{retry ? "All questions" : `Try again (${missed.length})`}
                </button>
              )}
            </div>
            <progress value={known} max={filtered.length} aria-label="Questions understood" className="block w-full h-1.5 mt-2 mb-4 accent-gold" />
            <div className="flex gap-2 items-center">
              <button className={button + " shrink-0"} disabled={!index} onClick={() => move(index - 1)} aria-label="Previous question"><ArrowLeft size={17} /></button>
              <select aria-label="Choose a question" className="input min-w-0 !font-bold" value={index} onChange={(e) => move(Number(e.target.value))}>
                {queue.map((q, i) => (
                  <option key={q.id} value={i}>{q.year} · {q.label}{results[q.id] === "known" ? " (understood)" : results[q.id] === "retry" ? " (try again)" : ""}</option>
                ))}
              </select>
              <button className={button + " shrink-0"} disabled={index === queue.length - 1} onClick={() => move(index + 1)} aria-label="Next question"><ArrowRight size={17} /></button>
            </div>
            <p className="mt-4 text-sm text-gold font-bold" aria-live="polite">{current.year} · {current.data.reference} · {index + 1} / {queue.length}</p>
            <Question key={`${current.id}-${retry ? "retry" : "all"}`} row={current} result={results[current.id]} record={record}
              draft={drafts[current.id] ?? ""} onDraft={(value) => setDrafts({ ...drafts, [current.id]: value })} />
            <div className="border-t border-line-strong mt-5 pt-4 flex flex-wrap items-center justify-between gap-3">
              <Link className="text-lilac hover:text-white text-sm font-bold leading-7" href={currentLesson.href}>
                <BookOpen size={16} className="inline mr-1" aria-hidden />{currentLesson.title}<ArrowRight size={15} className="inline ml-1" aria-hidden />
              </Link>
              <button className={button + " inline-flex items-center gap-2 bg-electric text-white"} onClick={() => move((index + 1) % queue.length)}>
                {index < queue.length - 1 ? <>Next question <ArrowRight size={15} aria-hidden /></> : "Back to the start"}
              </button>
            </div>
            <p className="mt-4 text-sm text-muted leading-6">Your practice progress is saved on this device only. It is not an exam mark.</p>
          </>
        ) : <p className="mt-3 text-muted">No questions here for these lessons.</p>}
      </section>
    </>
  );
}

function Question({ row, result, record, draft, onDraft }: {
  row: PaperQuestion; result?: Result; record: (result: Result) => void; draft: string; onDraft: (draft: string) => void;
}) {
  const [picked, setPicked] = useState("");
  const [shown, setShown] = useState(false);
  const q = row.data;
  const mcq = "options" in q;
  const count = draft.split(/\s+/u).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const writing = row.paper === "2";
  const targets: Record<number, string> = { 2: "about 250", 3: "40–45", 5: "about 100" };
  const target = writing && targets[row.number];
  const question = mcq ? q.prompt : q.question;
  // In the anthology questions a slash separates lines of verse. Keep slashes
  // between alternative answers and the original prose elsewhere.
  const prompt = row.paper === "3" ? question.replace(/ \/ /g, "\n") : question;
  const label = q.status === "Official Marking Scheme" ? "Official marking scheme" : "StudyBuddy suggested answer";
  const needsReview = Boolean(q.verification);
  return (
    <div className="mt-3">
      <RichText className="!text-white" text={prompt} />
      {needsReview && <p className="my-3 text-sm leading-7 text-gold">Check this answer with a teacher. It is not marked automatically.</p>}
      {mcq ? (
        <div className="grid gap-2 mt-4">
          {q.options.map((o) => (
            <button key={o.key} disabled={shown} aria-pressed={picked === o.key}
              className={`flex gap-3 text-left items-start rounded-xl px-3 py-2.5 border enabled:cursor-pointer enabled:hover:border-lilac ${shown && q.answer === o.key ? "border-gold bg-card-2" : picked === o.key ? "border-lilac bg-card-2" : "border-line-strong"}`}
              onClick={() => {
                setPicked(o.key);
                setShown(true);
                if (!needsReview) record(o.key === q.answer ? "known" : "retry");
              }}>
              <span className="font-bold text-lilac">{o.key}.</span>
              <span className="min-w-0 whitespace-pre-line">{o.text}</span>
              {shown && q.answer === o.key && !needsReview && <Check className="ml-auto mt-1 shrink-0 text-gold" size={18} />}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-4">
          <label className="label" htmlFor="ta-draft">Practise writing your answer</label>
          <textarea id="ta-draft" rows={5} value={draft} className="input resize-y" onChange={(e) => onDraft(e.target.value)} />
          <div className="flex flex-wrap justify-between gap-2 text-sm text-muted leading-6">
            <span>Your answer is lost if you leave the page.</span>
            <b className="text-lilac">{count} words{target && ` · target ${target}`}</b>
          </div>
          <button className={button + " mt-3 text-gold"} aria-expanded={shown} onClick={() => setShown(!shown)}>
            {shown ? "Hide the answer" : "Compare with the answer"}
          </button>
        </div>
      )}
      {shown && (
        <div className="border-t border-line-strong mt-5 pt-4 space-y-3">
          <div role="status">
            {mcq && !needsReview && <p className="font-bold">{picked === q.answer ? "Correct!" : "Your choice does not match."}</p>}
            <p className="text-gold text-sm font-bold leading-7">{label}{mcq && ` · ${q.answer}. ${q.answerText}`}</p>
          </div>
          {writing && row.number === 2 && (
            <p className="text-sm leading-7 text-lilac">These are points to build your answer on. In the exam, write about 250 words.</p>
          )}
          {!mcq && <RichText text={q.answer.replace(/[ \t]+• /g, "\n• ")} />}
          {q.explanation && (
            <div>
              <p className="font-bold text-sm leading-7 text-lilac">StudyBuddy explanation</p>
              <RichText text={mcq ? q.explanation.split(`(${q.status})`)[0].trim() : q.explanation} />
            </div>
          )}
          {!mcq && q.guidance && (
            <details>
              <summary className="cursor-pointer font-bold text-lilac py-2">Marking guide</summary>
              <RichText text={needsReview ? q.guidance.replace(q.verification, "").trim() : q.guidance} />
            </details>
          )}
          {(!mcq || needsReview) && (
            <div className="flex flex-wrap gap-2">
              <button className={button + (result === "retry" ? " !border-gold text-gold" : "")} aria-pressed={result === "retry"} onClick={() => record("retry")}>Review again</button>
              <button className={button + (result === "known" ? " !border-gold text-gold" : "")} aria-pressed={result === "known"} onClick={() => record("known")}>Got it</button>
            </div>
          )}
          {mcq && <button className={button} onClick={() => { setShown(false); setPicked(""); }}>Try again</button>}
        </div>
      )}
    </div>
  );
}
