"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ClipboardCheck, Eye, EyeOff, Loader2, Save, Sparkles, TriangleAlert } from "lucide-react";
import { countWords, type EnCriterion } from "@/lib/english";
import { Rich, RichParagraphs } from "./Rich";
import { loadDraft, saveDraft } from "./progress";

type Feedback = {
  summary: string;
  issues: { type: string; text: string; fix: string; why: string }[];
  missing: string[];
  format: string[];
  improve: string[];
  estimate?: string;
};

/**
 * A place to write an answer: live word count against the task's length, an automatic draft on this phone (and a
 * Save button), the model answer behind a button, the marking criteria, a self-check list and, where the tutor is
 * available, "Check my writing" (AI guidance, never an official mark).
 */
export function WritingPad({
  id,
  question,
  points,
  words,
  model,
  modelLabel = "Model answer (StudyBuddy)",
  checklist,
  criteria,
  initial,
  format,
  onSaved,
  back,
}: {
  id: string;
  question: string;
  points?: string[];
  /** [min, max] or an approximate target ("about 100"). */
  words?: [number, number] | number;
  model?: string;
  modelLabel?: string;
  checklist?: string[];
  criteria?: EnCriterion[] | { name: string; marks: number; look: string }[];
  initial?: string;
  format?: string;
  onSaved?: () => void;
  back?: () => void;
}) {
  const [text, setText] = useState(initial ?? "");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [showModel, setShowModel] = useState(false);
  const [ticks, setTicks] = useState<Record<number, boolean>>({});
  const [check, setCheck] = useState<{ state: "idle" | "busy" | "done" | "error"; result?: Feedback; message?: string }>({ state: "idle" });
  const loaded = useRef(false);

  // Open the saved draft (unless this pad starts from the student's own builder text).
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    if (initial) return;
    const d = loadDraft(id);
    if (d) {
      setText(d.text);
      setSavedAt(d.at);
    }
  }, [id, initial]);

  // Keep the draft as the student types (a second after they stop).
  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => {
      const at = saveDraft(id, text);
      if (at && text.trim()) setSavedAt(at);
    }, 1000);
    return () => clearTimeout(t);
  }, [id, text]);

  const n = countWords(text);
  const [min, max] = Array.isArray(words) ? words : words ? [Math.round(words * 0.85), Math.round(words * 1.2)] : [0, 0];
  const lengthNote = !words ? "" : n < min ? `${min - n} more to go` : n > max ? "a little long" : "good length";

  async function askTutor() {
    setCheck({ state: "busy" });
    try {
      const res = await fetch("/api/english/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: [question, ...(points ?? []).map((p) => `- ${p}`)].join("\n"), text, format, words: Array.isArray(words) ? `${words[0]}-${words[1]}` : words }),
      });
      if (res.status === 401) return setCheck({ state: "error", message: "Sign in to use Check my writing." });
      if (res.status === 404) return setCheck({ state: "error", message: "Check my writing isn't available right now. Use the checklist and the model answer." });
      if (!res.ok) return setCheck({ state: "error", message: (await res.text()) || "Something went wrong. Please try again." });
      setCheck({ state: "done", result: (await res.json()) as Feedback });
    } catch {
      setCheck({ state: "error", message: "No connection. Please try again." });
    }
  }

  return (
    <div className="en-pad">
      {back && (
        <button type="button" className="tl-btn ghost mb-3" onClick={back}>
          <ArrowLeft size={16} aria-hidden /> Back to the steps
        </button>
      )}
      <div className="en-task">
        <RichParagraphs text={question} />
        {points && points.length > 0 && (
          <ul>
            {points.map((p) => (
              <li key={p}>
                <Rich text={p} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <textarea
        className="en-input en-write"
        value={text}
        rows={8}
        aria-label="Your answer"
        placeholder="Write your answer here..."
        spellCheck
        onChange={(e) => setText(e.target.value)}
      />
      <div className="en-padbar">
        <span className={`en-count ${words && n >= min && n <= max ? "is-ok" : ""}`}>
          {n} {n === 1 ? "word" : "words"}
          {words ? ` · aim for ${Array.isArray(words) ? `${words[0]}–${words[1]}` : `about ${words}`}${n ? ` · ${lengthNote}` : ""}` : ""}
        </span>
        <span className="en-saved">{savedAt ? `Draft saved ${new Date(savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""}</span>
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        <button
          type="button"
          className="tl-btn ghost"
          onClick={() => {
            const at = saveDraft(id, text);
            if (at) setSavedAt(at);
            onSaved?.();
          }}
        >
          <Save size={16} aria-hidden /> Save draft
        </button>
        {model && (
          <button type="button" className="tl-btn ghost" onClick={() => setShowModel(!showModel)} aria-expanded={showModel}>
            {showModel ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />} {showModel ? "Hide" : "View"} model answer
          </button>
        )}
        <button type="button" className="tl-btn" disabled={n < 15 || check.state === "busy"} onClick={askTutor} title={n < 15 ? "Write at least 15 words first" : undefined}>
          {check.state === "busy" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />} Check my writing
        </button>
      </div>

      {check.state === "error" && (
        <p className="en-hint mt-3">
          <TriangleAlert size={15} aria-hidden /> {check.message}
        </p>
      )}
      {check.state === "done" && check.result && <TutorFeedback f={check.result} />}

      {showModel && model && (
        <div className="en-modelbox">
          <p className="tl-label">{modelLabel}</p>
          <div className="tl-model">
            <Rich text={model} />
          </div>
          <p className="en-help">Use it to see how the parts fit together, then write your own answer. Don&apos;t learn it by heart: the exam topic will be different.</p>
        </div>
      )}

      {criteria && criteria.length > 0 && (
        <details className="en-fold">
          <summary>How the examiner marks it</summary>
          <ul className="en-criteria">
            {criteria.map((c) => (
              <li key={c.name}>
                <b>
                  {c.name}
                  {c.marks > 0 && ` · ${c.marks} ${c.marks === 1 ? "mark" : "marks"}`}
                </b>
                {"look" in c ? (
                  <span>
                    <Rich text={c.look} />
                  </span>
                ) : (
                  <span>{c.levels.map(([m, d]) => `${m}: ${d}`).join(" · ")}</span>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}

      {checklist && checklist.length > 0 && (
        <div className="en-checklist">
          <p className="tl-label">
            <ClipboardCheck size={15} aria-hidden /> Check before you finish
          </p>
          <ul>
            {checklist.map((c, k) => (
              <li key={k}>
                <label>
                  <input type="checkbox" checked={Boolean(ticks[k])} onChange={(e) => setTicks({ ...ticks, [k]: e.target.checked })} />
                  <span>
                    <Rich text={c} />
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function TutorFeedback({ f }: { f: Feedback }) {
  return (
    <div className="en-tutor" role="status">
      <p className="tl-label">
        <Sparkles size={15} aria-hidden /> Check my writing · AI guidance, not an official mark
      </p>
      {f.summary && <p>{f.summary}</p>}
      {f.issues.length > 0 && (
        <>
          <p className="en-sub">Mistakes to fix</p>
          <ul className="en-issues">
            {f.issues.map((x, k) => (
              <li key={k}>
                <span className="en-tag">{x.type}</span>
                <span>
                  <s>{x.text}</s> <Check size={14} className="inline" aria-hidden /> <b>{x.fix}</b>
                  {x.why && <span className="block text-[0.92em] mt-0.5">{x.why}</span>}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {f.missing.length > 0 && (
        <>
          <p className="en-sub">Missing from your answer</p>
          <ul>{f.missing.map((x, k) => <li key={k}>{x}</li>)}</ul>
        </>
      )}
      {f.format.length > 0 && (
        <>
          <p className="en-sub">Format</p>
          <ul>{f.format.map((x, k) => <li key={k}>{x}</li>)}</ul>
        </>
      )}
      {f.improve.length > 0 && (
        <>
          <p className="en-sub">To make it better</p>
          <ul>{f.improve.map((x, k) => <li key={k}>{x}</li>)}</ul>
        </>
      )}
      {f.estimate && <p className="en-help">Estimated: {f.estimate}. This is only a guide; an examiner may mark differently.</p>}
    </div>
  );
}
