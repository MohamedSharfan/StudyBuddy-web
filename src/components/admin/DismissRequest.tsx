"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { adminResolveRequest } from "@/app/actions";

export function DismissRequest({ id }: { id: number }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="a-btn a-btn-ghost a-btn-sm"
      disabled={pending}
      onClick={() => {
        if (confirm("Dismiss this request without unlocking?")) start(() => adminResolveRequest(id, "dismissed").then(() => undefined));
      }}
    >
      {pending && <Loader2 size={13} className="animate-spin" />} Dismiss
    </button>
  );
}
