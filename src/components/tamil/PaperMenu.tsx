import { ArrowUpRight, BookOpen, CheckSquare, Lock, PenLine } from "lucide-react";
import Link from "@/components/ui/Link";
import type { ChapterSummary } from "@/lib/catalog";
import { matchesUnit, paperBase, papers } from "@/lib/tamil-papers";
import { paperUnits } from "@/lib/tamil-paper-notes";
import { sectionForLesson, textbookSections } from "@/lib/tamil-textbooks";

const icons = [CheckSquare, PenLine, BookOpen];

export function PaperMenu({ locked }: { locked: boolean }) {
  return (
    <section lang="ta" aria-labelledby="papers-title" className="mt-7">
      <h2 id="papers-title" className="font-bold leading-7">வினாத்தாள் வாரியாகப் படிக்க</h2>
      <p className="mt-1 text-sm text-muted leading-6">பாடநூல் பகுதிகள், விரிவான குறிப்புகள், பயிற்சிகள், கடந்தகால வினாக்கள்</p>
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
                <p className="font-bold leading-7 [overflow-wrap:anywhere]">{paper.title}</p>
                <p className="text-sm text-muted leading-6">{paper.marks} புள்ளிகள்</p>
              </div>
              <Action size={16} className="sm:hidden shrink-0 ml-auto text-muted" aria-hidden />
              {locked && <span className="sr-only">Premium</span>}
            </Link>
          );
        })}
      </div>
      <h2 className="mt-7 font-bold leading-7">பாடம் வாரியாகப் படிக்க</h2>
    </section>
  );
}

export function PaperLinks({ chapter }: { chapter: ChapterSummary }) {
  return (
    <nav lang="ta" className="mx-auto mb-4 max-w-[42em] flex gap-2 flex-wrap items-center text-sm" aria-label="வினாத்தாள் வாரியாகப் படிக்க">
      <span className="font-bold">வினாத்தாள் வாரியாகப் படிக்க</span>
      {papers.map(({ id, label }) => {
        const unit = paperUnits[id].find((u) => matchesUnit(id, u, chapter));
        const section = textbookSections.find((s) => s.paper === id && sectionForLesson(s, chapter.grade, chapter.number));
        const target = chapter.grade < 20 && section ? `section=${section.id}`
          : unit ? `topic=${unit.id}&lesson=${chapter.id}` : null;
        if (!target) return null;
        return (
          <Link key={id} href={`${paperBase}/${id}?${target}`}
            className="inline-flex items-center gap-1 rounded-xl border border-line-strong px-3 min-h-11 font-bold text-gold hover:border-current">
            {label}<ArrowUpRight size={15} aria-hidden />
          </Link>
        );
      })}
    </nav>
  );
}
