"use server";

import { createClient } from "@/lib/supabase/server";

export type ReviewOp = "approve" | "hide" | "pending" | "delete";

/** Approve, hide or delete a review. The page refreshes itself and clears the website's cached reviews. */
export async function reviewAction(id: string, op: ReviewOp): Promise<{ ok?: boolean; error?: string }> {
  const supabase = await createClient();
  if (!supabase) return { error: "Not configured" };
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return { error: "Admins only" };
  const status = op === "approve" ? "approved" : op === "hide" ? "hidden" : op === "pending" ? "pending" : null;
  const { error } =
    op === "delete"
      ? await supabase.from("reviews").delete().eq("id", id)
      : status
        ? await supabase.from("reviews").update({ status, reviewed_at: op === "pending" ? null : new Date().toISOString() }).eq("id", id)
        : { error: { message: "Unknown action" } };
  return error ? { error: error.message } : { ok: true };
}
