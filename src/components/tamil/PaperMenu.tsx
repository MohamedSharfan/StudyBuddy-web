import { ArrowUpRight, BookOpen, CheckSquare, Lock, PenLine } from "lucide-react";
import Link from "@/components/ui/Link";
import type { ChapterSummary } from "@/lib/catalog";
import { matchesUnit, paperBase, papers } from "@/lib/tamil-papers";
import { paperUnits } from "@/lib/tamil-paper-notes";

const icons = [CheckSquare, PenLine, BookOpen];

/** Exam practice: every past-paper question of Paper I, II or III, by skill or by year. */
export function PaperMenu({ locked }: { locked: boolean }) {
  return (
    <section aria-labelledby="papers-title" className="mt-8">
      <h2 id="papers-title" className="font-bold leading-7">Exam practice by paper</h2>
      <p className="mt-1 text-sm text-muted leading-6">After studying, do the past-paper questions by skill or by year and compare with the answers.</p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
        {papers.map((paper, i) => {
          const Icon = icons[i];
          const Action = locked ? Lock : ArrowUpRight;
          return (
            <Link href={`${paperBase}/${paper.id}`} key={paper.id}
              className="glass glass-hover flex gap-3 items-center p-4 sm:items-stretch sm:flex-col">
              <div className="flex items-center gap-2.5">
                <Icon size={20} className="text-gold shrink-0" aria-hidden />
                <span lang="en" className="font-bold text-gold whitespace-nowrap">{paper.label}</span>
                <Action size={16} className="hidden sm:block ml-auto text-muted" aria-hidden />
              </div>
              <div className="min-w-0">
                <p lang="ta" className="font-bold leading-7 [overflow-wrap:anywhere]">{paper.title}</p>
                <p className="text-sm text-muted leading-6">{paper.marks} marks</p>
              </div>
              <Action size={16} className="sm:hidden shrink-0 ml-auto text-muted" aria-hidden />
              {locked && <span className="sr-only">Premium</span>}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** From a lesson's notes to the same skill in the paper practice. */
export function PaperLinks({ chapter }: { chapter: ChapterSummary }) {
  return (
    <nav className="mx-auto mb-4 max-w-[42em] flex gap-2 flex-wrap items-center text-sm" aria-label="Exam practice">
      <span className="font-bold">Exam practice</span>
      {papers.map(({ id, label }) => {
        const unit = paperUnits[id].find((u) => matchesUnit(id, u, chapter));
        if (!unit) return null;
        return (
          <Link key={id} href={`${paperBase}/${id}?topic=${unit.id}&lesson=${chapter.id}`}
            className="inline-flex items-center gap-1 rounded-xl border border-line-strong px-3 min-h-11 font-bold text-gold hover:border-current">
            {label}<ArrowUpRight size={15} aria-hidden />
          </Link>
        );
      })}
    </nav>
  );
}
