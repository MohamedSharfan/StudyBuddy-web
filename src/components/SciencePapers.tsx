"use client";

import { useState } from "react";
import { FileText, Target } from "lucide-react";
import type { MathsPaper, MathsQuestion } from "@/lib/content";
import { MathsPaperVault, type PaperLink } from "@/components/MathsPaperVault";
import { MathsQuizRunner } from "@/components/MathsQuizRunner";

type Tab = "practice" | "structured";

/** Science past papers: Paper I MCQ practice (completes the step at 80%) and the Paper II structured questions. */
export function SciencePapers({
  mcq,
  papers,
  pathway,
  also,
  itemId,
  done,
  nextHref,
  nextLabel,
}: {
  mcq: MathsQuestion[];
  papers: MathsPaper[];
  pathway: string;
  also: PaperLink[][];
  itemId: string;
  done: boolean;
  nextHref: string;
  nextLabel: string;
}) {
  const [tab, setTab] = useState<Tab>(mcq.length ? "practice" : "structured");
  const tabs = [
    { id: "practice" as const, label: "MCQ practice", icon: Target, count: mcq.length },
    { id: "structured" as const, label: "Structured", icon: FileText, count: papers.length },
  ];

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6" role="tablist">
        {tabs.map(({ id, label, icon: I, count }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`chip flex-none !py-2 !px-4 !text-sm ${tab === id ? "chip-active" : "hover:!text-white"}`}
          >
            <I size={15} /> {label}
            <span className="opacity-70">{count}</span>
          </button>
        ))}
      </div>

      {tab === "practice" &&
        (mcq.length ? (
          <MathsQuizRunner
            kind="pastpaper"
            showNumericKeyboard={false}
            itemId={itemId}
            done={done}
            nextHref={nextHref}
            nextLabel={nextLabel}
            questions={mcq.map((q, i) => ({ ...q, index: i }))}
          />
        ) : (
          <p className="glass p-6 text-muted">No Paper I MCQs map to this chapter. Try the structured questions.</p>
        ))}

      {tab === "structured" &&
        (papers.length ? (
          <MathsPaperVault key={pathway} papers={papers} pathway={pathway} also={also} nextHref={nextHref} nextLabel={nextLabel} />
        ) : (
          <p className="glass p-6 text-muted">No Paper II questions from 2016–2025 map to this chapter.</p>
        ))}
    </div>
  );
}
