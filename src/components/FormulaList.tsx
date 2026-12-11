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

function Row({ icon: I, label, tone, children }: { icon: typeof Tag; label: string; tone?: "example" | "mistake"; children: React.ReactNode }) {
  return (
    <div className={`fb-row ${tone ? `fb-${tone}` : ""}`}>
      <I size={16} className="fb-icon flex-none mt-1" aria-hidden />
      <div className="min-w-0">
        <span className="fb-label">{label}: </span>
        <span className="fb-text">{children}</span>
      </div>
    </div>
  );
}

/**
 * Formula bank entries for one pathway: a warm yellow card with the formula on a pale yellow "highlighter" strip,
 * then what the letters mean, when to use it, an example (boxed) and the usual mistake (in red).
 */
export function FormulaList({ entries, pathway }: { entries: MathsFormula[]; pathway: string }) {
  const list = entries.filter((e) => e.pathways.includes(pathway));
  if (!list.length) return <p className="text-muted">No formulas in this chapter for your pathway.</p>;
  return (
    <ol className="grid gap-4 xl:grid-cols-2 items-start">
      {list.map((e, i) => (
        <li key={i} className="fb-card math-text">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-bold text-lg leading-snug">
              <MathText text={e.name} />
            </h3>
            <span className="fb-chip flex-none">{TYPE_LABEL[e.type] ?? e.type}</span>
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
              <Row icon={Calculator} label="Example" tone="example">
                <MathText text={e.example} />
              </Row>
            )}
            {e.note && (
              <Row icon={Info} label="Note">
                <MathText text={e.note} />
              </Row>
            )}
            {e.mistake && (
              <Row icon={AlertTriangle} label="Common mistake" tone="mistake">
                <MathText text={e.mistake} />
              </Row>
            )}
          </div>
          {e.notes?.[pathway] && (
            <p className="fb-tip">
              <MathText text={e.notes[pathway]} />
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
