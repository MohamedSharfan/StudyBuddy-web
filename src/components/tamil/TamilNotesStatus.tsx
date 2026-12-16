import { RefreshCw } from "lucide-react";
import { TAMIL_SUBJECT } from "@/lib/tamil-papers";

export function TamilNotesStatus({ subjectId, compact = false }: { subjectId: string; compact?: boolean }) {
  if (subjectId !== TAMIL_SUBJECT) return null;

  return (
    <span lang="en" className={compact
      ? "mt-1 block text-xs font-semibold text-lilac [overflow-wrap:anywhere]"
      : "mt-2 inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line-strong bg-card-2 px-2.5 py-1 text-xs font-semibold leading-5 text-gold"}>
      {!compact && <RefreshCw size={13} className="shrink-0" aria-hidden />}
      {compact ? "Updating notes" : "Notes are being updated"}
    </span>
  );
}
