"use client";

import { useState, useTransition } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { adminResetPin } from "@/app/actions";
import { useAdminRefresh } from "./useAdminRefresh";

/** Clears a student's login PIN (and any wait after wrong tries): they pick a new one at their next login. */
export function ResetPin({ userId, name }: { userId: string; name: string }) {
  const [pending, start] = useTransition();
  const refresh = useAdminRefresh();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        className="a-btn a-btn-secondary a-btn-sm"
        disabled={pending}
        onClick={() => {
          if (!confirm(`Reset ${name}'s PIN? They will choose a new PIN the next time they log in with their name and mobile number.`)) return;
          start(async () => {
            const r = await adminResetPin(userId);
            setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: "PIN reset. Tell the student to log in and type a new PIN." });
            if (!r.error) await refresh();
          });
        }}
      >
        {pending ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />} Reset PIN
      </button>
      {msg && <p className={`text-xs ${msg.ok ? "text-a-muted" : "text-a-danger"}`}>{msg.text}</p>}
    </div>
  );
}
