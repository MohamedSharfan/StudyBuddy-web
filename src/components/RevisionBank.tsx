import {
  AlertTriangle,
  ArrowLeftRight,
  Atom,
  BookOpen,
  FlaskConical,
  ImageIcon,
  ListChecks,
  Ruler,
  Sigma,
  type LucideIcon,
} from "lucide-react";
import type { RevisionSection } from "@/lib/content";
import { MathText } from "@/components/MathText";
import { MathsFigure } from "@/components/MathsNotes";

const ICON: Record<string, LucideIcon> = {
  formulae: Sigma,
  equations: FlaskConical,
  symbols: Atom,
  definitions: BookOpen,
  units: Ruler,
  conversions: ArrowLeftRight,
  experiments: FlaskConical,
  diagrams: ImageIcon,
  common_mistakes: AlertTriangle,
};

/** Short items (a unit, a conversion, a symbol) sit three to a row; the rest two to a row. */
const COMPACT = new Set(["units", "conversions", "symbols", "definitions"]);

/** A Science chapter's revision bank: formulae, equations, definitions, units, food tests, diagrams and common mistakes. */
export function RevisionBank({ sections }: { sections: RevisionSection[] }) {
  const list = sections.filter((s) => s.items.length);
  if (!list.length) return <p className="text-muted">Nothing to revise in this chapter yet.</p>;
  return (
    <div className="space-y-7">
      {list.map((s, k) => {
        const I = ICON[s.type] ?? ListChecks;
        return (
          <section key={k} className="space-y-3">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <I size={18} className="text-gold flex-none" aria-hidden /> {s.title}
              <span className="text-sm font-semibold text-muted">{s.items.length}</span>
            </h3>
            <ol className={`grid gap-3 items-start ${COMPACT.has(s.type) ? "sm:grid-cols-2 xl:grid-cols-3" : "xl:grid-cols-2"}`}>
              {s.items.map((it, i) => (
                <li key={i} className="glass p-4 sm:p-5 math-text">
                  <p className="font-bold text-white leading-snug">
                    <MathText text={it.heading} />
                  </p>
                  {it.math && <MathText text={it.math} block className="mt-2 text-xl font-bold text-gold leading-snug" />}
                  {it.image && (
                    <div className="maths-notes">
                      <MathsFigure d={it.image} />
                    </div>
                  )}
                  {it.lines.length > 0 && (
                    <div className="mt-2 space-y-1 text-[0.95rem] leading-relaxed">
                      {it.lines.map((l, j) => (
                        <p key={j} className="text-muted">
                          {l.label && <span className="font-bold text-white">{l.label}: </span>}
                          <MathText text={l.text} />
                        </p>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
