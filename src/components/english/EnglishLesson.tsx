import { BookOpen, ChevronDown, CircleAlert, Flag, GraduationCap, Languages, ListChecks, MessageCircle, NotebookPen, PenLine, Puzzle, ScrollText, Sparkles, Star } from "lucide-react";
import type { EnActivity, EnLesson, EnSection, EnSectionKind } from "@/lib/english";
import { Activity } from "./Activities";
import { Blocks } from "./Blocks";
import { LessonProgress } from "./LessonProgress";
import { Rich } from "./Rich";
import "../tamil/lesson.css";
import "./english.css";

const KIND: Record<EnSectionKind, { label: string; icon: typeof BookOpen }> = {
  intro: { label: "Start", icon: Flag },
  vocabulary: { label: "Vocabulary", icon: Languages },
  grammar: { label: "Grammar", icon: Puzzle },
  sentences: { label: "Sentence building", icon: Puzzle },
  reading: { label: "Reading", icon: BookOpen },
  expressions: { label: "Everyday English", icon: MessageCircle },
  writing: { label: "Writing", icon: PenLine },
  workbook: { label: "Workbook", icon: NotebookPen },
  mistakes: { label: "Common mistakes", icon: CircleAlert },
  takeaways: { label: "Key takeaways", icon: Star },
  exam: { label: "In the exam", icon: GraduationCap },
};

/** Activity ids of a lesson, in order (for the progress bar). */
export function lessonActivities(lesson: EnLesson): EnActivity[] {
  return lesson.sections.flatMap((s) => [
    ...(s.blocks ?? []).flatMap((b) => (b.type === "activity" ? [b.activity] : [])),
    ...(s.learn ?? []).flatMap((b) => (b.type === "activity" ? [b.activity] : [])),
    ...(s.practice ?? []),
  ]);
}

export const lessonHeadings = (lesson: EnLesson) => lesson.sections.map((s) => ({ depth: 2, text: s.title, id: s.id }));

/** An English unit as a guided lesson: sections you can fold, each concept taught as learn, see, try and remember. */
export function EnglishLesson({ lesson, chapterId }: { lesson: EnLesson; chapterId: string }) {
  const activities = lessonActivities(lesson);
  return (
    <div className="prose-sb tl en">
      <div className="tl-card en-intro">
        <p className="tl-intro">
          <Rich text={lesson.intro} />
        </p>
        {(lesson.book.pupil || lesson.book.workbook) && (
          <p className="en-book">
            <ScrollText size={15} aria-hidden /> {[lesson.book.pupil, lesson.book.workbook].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
      <LessonProgress chapterId={chapterId} activities={activities.map((a) => a.id)} sections={lesson.sections.map((s) => ({ id: s.id, title: s.title }))} />
      <nav className="tl-jump" aria-label="Sections">
        {lesson.sections.map((s) => {
          const I = KIND[s.kind].icon;
          return (
            <a key={s.id} href={`#${s.id}`}>
              <I size={14} aria-hidden />
              {s.title}
            </a>
          );
        })}
      </nav>
      {lesson.sections.map((s, i) => (
        <Section key={s.id} s={s} n={i + 1} />
      ))}
    </div>
  );
}

function Section({ s, n }: { s: EnSection; n: number }) {
  const { label, icon: I } = KIND[s.kind];
  const concept = Boolean(s.learn || s.examples || s.practice || s.remember);
  const tries = (s.practice?.length ?? 0) + (s.blocks ?? []).filter((b) => b.type === "activity").length;
  return (
    <details open className="en-sec" id={s.id} data-section={s.id}>
      <summary>
        <span className="en-sec-kind">
          <I size={15} aria-hidden /> {label}
          {tries > 0 && (
            <span className="en-sec-count">
              <ListChecks size={14} aria-hidden /> {tries} {tries === 1 ? "activity" : "activities"}
            </span>
          )}
        </span>
        <h2>
          <span className="h-num">{n}</span>
          {s.title}
        </h2>
        {s.summary && (
          <p className="en-sec-sum">
            <Rich text={s.summary} />
          </p>
        )}
        <ChevronDown size={20} className="en-chev" aria-hidden />
      </summary>
      <div className="en-sec-body">
        <Blocks blocks={s.blocks} />
        {concept && (
          <ol className="en-steps-flow">
            {s.learn && (
              <li>
                <p className="en-step">
                  <span>1</span> Learn
                </p>
                <Blocks blocks={s.learn} />
              </li>
            )}
            {s.examples && (
              <li>
                <p className="en-step">
                  <span>2</span> See examples
                </p>
                <Blocks blocks={s.examples} />
              </li>
            )}
            {s.practice && s.practice.length > 0 && (
              <li>
                <p className="en-step">
                  <span>3</span> Try it yourself
                </p>
                {s.practice.map((a) => (
                  <Activity key={a.id} activity={a} />
                ))}
              </li>
            )}
            {s.remember && s.remember.length > 0 && (
              <li>
                <p className="en-step">
                  <span>4</span> Remember
                </p>
                <div className="tl-card en-remember">
                  <span className="tl-label">
                    <Sparkles size={15} aria-hidden /> Quick revision
                  </span>
                  <ul className="tl-points">
                    {s.remember.map((r, i) => (
                      <li key={i}>
                        <Star size={14} aria-hidden />
                        <span>
                          <Rich text={r} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            )}
          </ol>
        )}
      </div>
    </details>
  );
}
