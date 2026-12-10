"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, LockOpen } from "lucide-react";
import { adminSetUnlock } from "@/app/actions";
import { useAdminRefresh } from "./useAdminRefresh";

/** Unlock / lock a subject for one student, with an optional payment note. */
export function UnlockToggle({ userId, subjectId, unlocked, subjectName }: { userId: string; subjectId: string; unlocked: boolean; subjectName?: string; compact?: boolean }) {
  const [pending, start] = useTransition();
  const refresh = useAdminRefresh();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const run = (unlock: boolean) =>
    start(async () => {
      setErr(null);
      const r = await adminSetUnlock(userId, subjectId, unlock, note);
      if (r?.error) setErr(r.error);
      else {
        setOpen(false);
        setNote("");
        await refresh();
      }
    });

  if (unlocked)
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className="a-badge a-badge-success">
          <Check size={12} /> Unlocked
        </span>
        <button
          type="button"
          className="a-btn a-btn-ghost a-btn-sm"
          disabled={pending}
          onClick={() => {
            if (confirm(`Lock ${subjectName ?? "this subject"} for this student again?`)) run(false);
          }}
        >
          {pending ? <Loader2 size={13} className="animate-spin" /> : null} Lock
        </button>
      </span>
    );

  return (
    <div className="relative inline-block">
      <button type="button" onClick={() => setOpen((o) => !o)} disabled={pending} className="a-btn a-btn-primary a-btn-sm" aria-expanded={open}>
        {pending ? <Loader2 size={13} className="animate-spin" /> : <LockOpen size={13} />} Unlock
      </button>
      {open && (
        <>
          <button type="button" aria-label="Close" className="fixed inset-0 z-40 bg-black/30 sm:bg-transparent" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-label="Confirm unlock"
            className="fixed inset-x-3 bottom-3 z-50 rounded-xl border border-a-border bg-a-surface p-4 text-left shadow-[var(--a-shadow-lg)] sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[300px]"
          >
            <p className="text-sm font-semibold text-a-fg">Unlock {subjectName ?? "subject"}</p>
            <p className="mt-0.5 text-xs text-a-muted">The student gets access to every chapter straight away.</p>
            <label className="a-label mt-3" htmlFor={`note-${userId}-${subjectId}`}>
              Payment note <span className="font-normal text-a-faint">(optional)</span>
            </label>
            <input
              id={`note-${userId}-${subjectId}`}
              className="a-input"
              placeholder="e.g. Bank transfer, ref 1234"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && run(true)}
            />
            {err && <p className="mt-2 text-xs text-a-danger">{err}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="a-btn a-btn-secondary a-btn-sm" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="button" className="a-btn a-btn-primary a-btn-sm" onClick={() => run(true)} disabled={pending}>
                {pending && <Loader2 size={13} className="animate-spin" />} Confirm unlock
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
