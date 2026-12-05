"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { adminResolveRequest } from "@/app/actions";
import { useAdminRefresh } from "./useAdminRefresh";

export function DismissRequest({ id }: { id: number }) {
  const [pending, start] = useTransition();
  const refresh = useAdminRefresh();
  return (
    <button
      type="button"
      className="a-btn a-btn-ghost a-btn-sm"
      disabled={pending}
      onClick={() => {
        if (confirm("Dismiss this request without unlocking?")) start(() => adminResolveRequest(id, "dismissed").then(() => refresh()));
      }}
    >
      {pending && <Loader2 size={13} className="animate-spin" />} Dismiss
    </button>
  );
}
