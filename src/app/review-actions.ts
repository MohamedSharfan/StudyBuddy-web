"use server";

import { createClient } from "@/lib/supabase/server";

export type ReviewResult = { ok: true } | { ok?: false; error: string };

/** A student's star rating and review. It waits for an admin before it shows on the website. */
export async function submitReview(input: { rating: number; comment: string; name: string; device: string }): Promise<ReviewResult> {
  const rating = Math.round(Number(input.rating));
  if (!(rating >= 1 && rating <= 5)) return { error: "Tap the stars to choose a rating." };
  const supabase = await createClient();
  if (!supabase) return { error: "Reviews aren't open yet." };
  const { error } = await supabase.rpc("submit_review", {
    p_rating: rating,
    p_comment: String(input.comment ?? "").slice(0, 600),
    p_name: String(input.name ?? "").slice(0, 60),
    p_device: String(input.device ?? "").slice(0, 64),
  });
  if (!error) return { ok: true };
  const m = error.message.toLowerCase();
  if (m.includes("too many")) return { error: "Lots of reviews are coming in right now. Please try again in a while." };
  if (m.includes("function") || m.includes("schema cache")) return { error: "Reviews aren't open yet. Please try again later." };
  return { error: "Couldn't send your review. Check your internet and try again." };
}

/** Whether reviews are set up (migration 13 has run), checked before the pop-up shows. */
export async function reviewsOpen(): Promise<boolean> {
  const { getPublicReviews } = await import("@/lib/reviews");
  return (await getPublicReviews()) !== null;
}
