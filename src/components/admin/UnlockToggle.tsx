"use client";

import { useState, useTransition } from "react";
import { Loader2, Lock, Unlock } from "lucide-react";
import { adminSetUnlock } from "@/app/actions";

/** Unlock / lock a subject for one student, with an optional payment note. */
export function UnlockToggle({ userId, subjectId, unlocked, compact = false }: { userId: string; subjectId: string; unlocked: boolean; compact?: boolean }) {
  const [pending, start] = useTransition();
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
      }
    });

  if (unlocked)
    return (
      <button
        onClick={() => {
          if (confirm("Lock this subject for the student again?")) run(false);
        }}
        disabled={pending}
        className={`btn btn-ghost btn-sm !border-gold !text-gold hover:!border-lilac hover:!text-lilac group ${compact ? "" : "min-w-[118px]"}`}
        title="Click to lock again"
      >
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Unlock size={14} />}
        <span className="group-hover:hidden">Unlocked</span>
        <span className="hidden group-hover:inline">Lock</span>
      </button>
    );

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} disabled={pending} className={`btn btn-gold btn-sm ${compact ? "" : "min-w-[118px]"}`}>
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />} Unlock
      </button>
      {open && (
        <>
        {/* Phones: a sheet at the bottom of the screen, so it never opens off-screen. */}
        <button type="button" aria-label="Close" className="sm:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setOpen(false)} />
        <div className="fixed inset-x-3 bottom-3 z-50 glass p-4 pop shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-full sm:mt-2 sm:z-20 sm:w-[280px] sm:p-3">
          <label className="label" htmlFor={`note-${userId}`}>
            Payment note (optional)
          </label>
          <input
            id={`note-${userId}`}
            className="input !min-h-[44px] sm:!min-h-[40px] text-base sm:text-sm"
            placeholder="e.g. Paid via bank · ref 1234"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && run(true)}
          />
          {err && <p className="text-xs text-lilac mt-2">{err}</p>}
          <div className="flex gap-2 mt-3">
            <button className="btn btn-gold btn-sm flex-1" onClick={() => run(true)} disabled={pending}>
              {pending && <Loader2 size={14} className="animate-spin" />} Confirm unlock
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
        </>
      )}
    </div>
  );
}
