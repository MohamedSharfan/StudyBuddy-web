"use client";

import { useState, useTransition } from "react";
import { Check, EyeOff, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { reviewAction, type ReviewOp } from "@/app/admin/reviews/actions";
import { useAdminRefresh } from "./useAdminRefresh";

/** Approve (shows it on the website), hide, move back to waiting, or delete a review. */
export function ReviewActions({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  const [doing, setDoing] = useState<ReviewOp | null>(null);
  const [error, setError] = useState("");
  const refresh = useAdminRefresh();

  const run = (op: ReviewOp) => {
    if (op === "delete" && !confirm("Delete this review for good?")) return;
    setDoing(op);
    setError("");
    start(async () => {
      const r = await reviewAction(id, op).catch((e: Error) => ({ error: e.message }));
      if (r.error) setError(r.error);
      else await refresh({ reviews: true });
      setDoing(null);
    });
  };
  const spin = (op: ReviewOp) => pending && doing === op && <Loader2 size={13} className="animate-spin" />;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "approved" && (
        <button type="button" className="a-btn a-btn-primary a-btn-sm" disabled={pending} onClick={() => run("approve")}>
          {spin("approve") || <Check size={14} />} Approve
        </button>
      )}
      {status !== "hidden" && (
        <button type="button" className="a-btn a-btn-secondary a-btn-sm" disabled={pending} onClick={() => run("hide")}>
          {spin("hide") || <EyeOff size={14} />} {status === "approved" ? "Hide from website" : "Don't show"}
        </button>
      )}
      {status === "hidden" && (
        <button type="button" className="a-btn a-btn-secondary a-btn-sm" disabled={pending} onClick={() => run("pending")}>
          {spin("pending") || <RotateCcw size={14} />} Move to waiting
        </button>
      )}
      <button type="button" className="a-btn a-btn-danger a-btn-sm" disabled={pending} onClick={() => run("delete")}>
        {spin("delete") || <Trash2 size={14} />} Delete
      </button>
      {error && (
        <p role="alert" className="w-full text-xs text-a-danger">
          {error}
        </p>
      )}
    </div>
  );
}
