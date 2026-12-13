"use client";

import { useState, type ReactNode } from "react";

const T = {
  en: {
    next: (k: number, n: number) => `Next step (${k} of ${n})`,
    first: "Show step 1",
    predict: "Predict first: what do you think you will see? Then reveal it.",
    show: (title: string) => `Show: ${title}`,
    all: "Show everything",
    again: "Hide again",
    stepsTitle: "What to do",
  },
  ta: {
    next: (k: number, n: number) => `அடுத்த படி (${k} / ${n})`,
    first: "படி 1 ஐக் காட்டு",
    predict: "முதலில் ஊகியுங்கள்: என்ன காண்பீர்கள்? பின்னர் வெளிப்படுத்துங்கள்.",
    show: (title: string) => `காட்டு: ${title}`,
    all: "எல்லாவற்றையும் காட்டு",
    again: "மீண்டும் மறை",
    stepsTitle: "செய்முறை",
  },
} as const;

/**
 * An experiment, step by step: the steps appear one at a time; then the student predicts the result and reveals
 * what you see, the conclusion and the explanation. `steps` and `results` are already drawn (server side).
 */
export default function ExperimentFlow({
  steps,
  results,
  lang = "en",
}: {
  steps: ReactNode[];
  results: { title: string; node: ReactNode }[];
  lang?: "en" | "ta";
}) {
  const t = T[lang];
  const total = steps.length + results.length;
  const [shown, setShown] = useState(0);
  const stepsShown = Math.min(shown, steps.length);
  const resultsShown = Math.max(0, shown - steps.length);
  const nextResult = results[resultsShown];
  return (
    <div className="m-exp-flow">
      {steps.length > 0 && (
        <div>
          <p className="m-exp-part-title">{t.stepsTitle}</p>
          <ol className="m-exp-steps">
            {steps.slice(0, stepsShown).map((s, i) => (
              <li key={i}>
                <span className="m-step-n">{i + 1}</span>
                <div>{s}</div>
              </li>
            ))}
          </ol>
        </div>
      )}
      {results.slice(0, resultsShown).map((r, i) => (
        <div key={i}>{r.node}</div>
      ))}
      {shown >= steps.length && shown < total && <p className="m-steps-try">{t.predict}</p>}
      <div className="m-steps-bar">
        {shown < total && (
          <button type="button" className="m-steps-next" onClick={() => setShown((s) => s + 1)}>
            {shown < steps.length ? (shown === 0 ? t.first : t.next(shown + 1, steps.length)) : t.show(nextResult?.title ?? "")}
          </button>
        )}
        {shown < total && total - shown > 1 && (
          <button type="button" className="m-steps-all" onClick={() => setShown(total)}>
            {t.all}
          </button>
        )}
        {shown > 0 && (
          <button type="button" className="m-steps-all" onClick={() => setShown(0)}>
            {t.again}
          </button>
        )}
      </div>
    </div>
  );
}
