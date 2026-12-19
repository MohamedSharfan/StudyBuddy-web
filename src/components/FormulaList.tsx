import { AlertTriangle, Calculator, Info, Lightbulb, Ruler, Tag } from "lucide-react";
import type { MathsFormula } from "@/lib/content";
import { MathText } from "@/components/MathText";

const TYPE_LABEL: Record<string, string> = {
  formula: "Formula",
  rule: "Rule",
  theorem: "Theorem",
  property: "Property",
  method: "Method",
  definition: "Definition",
  table: "Table",
};

function Row({ icon: I, label, children }: { icon: typeof Tag; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 text-[0.9rem] sm:text-[0.95rem] leading-relaxed">
      <I size={16} className="text-lilac flex-none mt-1" aria-hidden />
      <div className="min-w-0">
        <span className="font-bold text-white">{label}: </span>
        <span className="text-muted">{children}</span>
      </div>
    </div>
  );
}

/** Formula bank entries for one pathway: the formula in large type (one per line, in gold on a soft gold tint), then what the letters mean, when to use it, an example and the usual mistake. */
export function FormulaList({ entries, pathway }: { entries: MathsFormula[]; pathway: string }) {
  const list = entries.filter((e) => e.pathways.includes(pathway));
  if (!list.length) return <p className="text-muted">No formulas in this chapter for your pathway.</p>;
  return (
    <ol className="grid gap-3 sm:gap-4 xl:grid-cols-2 items-start">
      {list.map((e, i) => (
        <li key={i} className="glass p-4 sm:p-5 math-text min-w-0 [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <h3 className="font-bold text-base sm:text-lg leading-snug min-w-0">
              <MathText text={e.name} />
            </h3>
            <span className="chip flex-none !text-xs !text-gold">{TYPE_LABEL[e.type] ?? e.type}</span>
          </div>
          {e.formula && (
            <div className="fb-formula">
              <MathText text={e.formula.replace(/\s*;\s+/g, "\n")} />
            </div>
          )}
          <div className="mt-3 space-y-2">
            {Array.isArray(e.symbols) && e.symbols.length > 0 && (
              <Row icon={Tag} label="Where">
                {e.symbols.map((s, k) => (
                  <span key={k}>
                    {k > 0 && " · "}
                    <MathText text={s} />
                  </span>
                ))}
              </Row>
            )}
            {e.when && (
              <Row icon={Lightbulb} label="Use it when">
                <MathText text={e.when} />
              </Row>
            )}
            {e.conditions && (
              <Row icon={Tag} label="Only when">
                <MathText text={e.conditions} />
              </Row>
            )}
            {e.units && (
              <Row icon={Ruler} label="Units">
                <MathText text={e.units} />
              </Row>
            )}
            {e.example && (
              <Row icon={Calculator} label="Example">
                <MathText text={e.example} />
              </Row>
            )}
            {e.note && (
              <Row icon={Info} label="Note">
                <MathText text={e.note} />
              </Row>
            )}
            {e.mistake && (
              <Row icon={AlertTriangle} label="Common mistake">
                <MathText text={e.mistake} />
              </Row>
            )}
          </div>
          {e.notes?.[pathway] && (
            <p className="mt-3 rounded-xl border border-line px-3 py-2 text-sm text-lilac">
              <MathText text={e.notes[pathway]} />
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
