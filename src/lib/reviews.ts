import "server-only";
import { unstable_cache } from "next/cache";
import { createClient as createAnonClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./supabase/env";

/** An approved review as the website shows it (who wrote it stays private). */
export type PublicReview = { id: string; rating: number; comment: string; name: string; created_at: string };
export type ReviewSummary = { count: number; average: number | null; reviews: PublicReview[] };

/** Admin → Reviews clears this after approving or hiding a review. */
export const REVIEWS_TAG = "reviews";

/**
 * Approved reviews for the website, cached across requests. null until migration
 * 20261206000013_reviews.sql runs: then the review pop-up and the reviews section stay hidden.
 */
export const getPublicReviews = unstable_cache(
  async (): Promise<ReviewSummary | null> => {
    if (!isSupabaseConfigured) return null;
    const supabase = createAnonClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const { data, error } = await supabase.rpc("public_reviews", { p_limit: 60 });
    if (error || !data) return null;
    const d = data as { count: number; average: number | string | null; reviews: PublicReview[] | null };
    return { count: Number(d.count ?? 0), average: d.average == null ? null : Number(d.average), reviews: d.reviews ?? [] };
  },
  ["public-reviews-v1"],
  { tags: [REVIEWS_TAG], revalidate: 600 },
);
