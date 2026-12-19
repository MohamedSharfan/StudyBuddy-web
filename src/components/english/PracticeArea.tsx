"use client";

import { useState } from "react";
import type { EnWritingModule } from "@/lib/english";
import { Chart } from "./Chart";
import { Rich } from "./Rich";
import { WritingPad } from "./WritingPad";

/** Independent writing: pick a question, write, check against the criteria and the self-check list. */
export function PracticeArea({ module: w }: { module: EnWritingModule }) {
  const [k, setK] = useState(0);
  const p = w.practice[k];
  if (!p) return null;
  return (
    <div>
      {w.practice.length > 1 && (
        <div className="en-levels" role="tablist" aria-label="Practice questions">
          {w.practice.map((q, i) => (
            <button key={q.id} type="button" role="tab" aria-selected={i === k} className={i === k ? "on" : ""} onClick={() => setK(i)}>
              Question {i + 1}
            </button>
          ))}
        </div>
      )}
      {p.chart && <Chart chart={p.chart} />}
      {p.opening && (
        <p className="en-help">
          Begin with: <Rich text={p.opening} />
        </p>
      )}
      <WritingPad
        key={p.id}
        id={`${w.id}-${p.id}`}
        question={p.question}
        points={p.points}
        words={p.words}
        model={p.model}
        checklist={w.checklist}
        criteria={w.marking}
        format={w.id}
      />
    </div>
  );
}
