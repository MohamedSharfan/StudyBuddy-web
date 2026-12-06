"use server";

import { toLiveView, type LiveData, type LiveView } from "@/lib/analytics";
import { withLiveStudents } from "@/lib/live-students";
import { createClient } from "@/lib/supabase/server";

/** Fresh numbers for the Live panel (polled every few seconds). admin_live_visitors() checks the caller is an admin. */
export async function getLiveVisitors(): Promise<LiveView | { error: string }> {
  const supabase = await createClient();
  if (!supabase) return { error: "Supabase is not configured." };
  const { data, error } = await supabase.rpc("admin_live_visitors");
  if (error) return { error: error.message };
  return toLiveView((await withLiveStudents(supabase, data as LiveData))!);
}
