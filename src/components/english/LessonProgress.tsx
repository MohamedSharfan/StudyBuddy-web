"use client";

import { useEffect } from "react";
import { ArrowDown, CheckCircle2 } from "lucide-react";
import { useEnglishProgress } from "./progress";

/**
 * How many of the lesson's activities the student has finished (kept on this phone), and a link back to the
 * section they were reading last time. Notes activities are for learning: mistakes are never counted against them.
 */
export function LessonProgress({ chapterId, activities, sections }: { chapterId: string; activities: string[]; sections: { id: string; title: string }[] }) {
  const { state, visit } = useEnglishProgress();
  const done = activities.filter((id) => state.a[id] === "done").length;
  const tried = activities.filter((id) => state.a[id]).length;
  const last = sections.find((s) => s.id === state.last[chapterId]);

  // Remember the section in view.
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    if (!els.length || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) visit(chapterId, (hit.target as HTMLElement).id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [chapterId, sections, visit]);

  if (!activities.length) return null;
  return (
    <div className="en-progress" aria-live="polite">
      <div className="en-progress-top">
        <span>
          <CheckCircle2 size={16} aria-hidden /> {done} of {activities.length} activities done
          {tried > done ? ` · ${tried - done} started` : ""}
        </span>
        {last && last.id !== sections[0]?.id && (
          <a href={`#${last.id}`} className="en-resume">
            <ArrowDown size={14} aria-hidden /> Continue: {last.title}
          </a>
        )}
      </div>
      <progress value={done} max={activities.length} aria-label="Activities done" />
    </div>
  );
}
