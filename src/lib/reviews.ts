import "server-only";
import { cache } from "react";
import { createClient as createAnonClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, fetchWithTimeout, isSupabaseConfigured } from "./supabase/env";

/** An approved review as the website shows it (who wrote it stays private). */
export type PublicReview = { id: string; rating: number; comment: string; name: string; created_at: string };
export type ReviewSummary = { count: number; average: number | null; reviews: PublicReview[] };

/**
 * Approved reviews for the website, read fresh on every page load (one small query), so a review shows the
 * moment an admin approves it. null until migration 20261206000013_reviews.sql runs: then the review pop-up
 * and the reviews section stay hidden.
 */
export const getPublicReviews = cache(async (): Promise<ReviewSummary | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = createAnonClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false }, global: { fetch: fetchWithTimeout } });
  const { data, error } = await supabase.rpc("public_reviews", { p_limit: 60 });
  if (error || !data) return null;
  const d = data as { count: number; average: number | string | null; reviews: PublicReview[] | null };
  return { count: Number(d.count ?? 0), average: d.average == null ? null : Number(d.average), reviews: d.reviews ?? [] };
});
