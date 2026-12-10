import Link from "@/components/ui/Link";
import { BadgeCheck, ChevronRight } from "lucide-react";
import type { PublicReview, ReviewSummary } from "@/lib/reviews";
import { Stars } from "./Stars";
import { WriteReviewButton } from "./WriteReviewButton";

const when = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Colombo" });

export function ReviewCard({ review, full = false }: { review: PublicReview; full?: boolean }) {
  const name = review.name.trim();
  return (
    <figure className="glass p-5 flex flex-col">
      <Stars rating={review.rating} />
      <blockquote className={`mt-3 flex-1 text-[0.95rem] leading-relaxed whitespace-pre-line break-words ${full ? "" : "line-clamp-6"}`}>“{review.comment}”</blockquote>
      <figcaption className="mt-4 flex items-center gap-3">
        <span className="grid place-items-center w-9 h-9 shrink-0 rounded-full bg-card-2 border border-line text-sm font-bold text-lilac" aria-hidden>
          {(name[0] ?? "S").toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block font-semibold truncate">{name || "StudyBuddy learner"}</span>
          <span className="flex items-center gap-1 text-xs text-muted">
            <BadgeCheck size={13} className="text-gold shrink-0" /> StudyBuddy learner · {when(review.created_at)}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

/** Approved reviews: the average and the newest few, with a link to all of them. */
export function ReviewsSection({ data, limit = 4, className = "" }: { data: ReviewSummary | null; limit?: number; className?: string }) {
  if (!data) return null;
  const shown = data.reviews.slice(0, limit);
  return (
    <section className={className} aria-labelledby="reviews-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="reviews-title" className="display text-xl sm:text-2xl font-bold">
            What StudyBuddy learners say
          </h2>
          {data.average != null && data.count > 0 ? (
            <p className="mt-1 flex items-center gap-2 text-sm text-muted">
              <b className="text-white text-base">{data.average.toFixed(1)}</b>
              <Stars rating={data.average} size={15} />
              <span>
                from {data.count} {data.count === 1 ? "review" : "reviews"}
              </span>
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted">Loved studying with StudyBuddy? Share it with other students.</p>
          )}
        </div>
        <WriteReviewButton />
      </div>
      {shown.length > 0 ? (
        <div className="grid sm:grid-cols-2 gap-3 mt-4">
          {shown.map((r) => (
            <ReviewCard key={r.id} review={r} />
          ))}
        </div>
      ) : (
        <p className="glass mt-4 p-5 text-sm text-muted">No reviews yet. Be the first to review StudyBuddy!</p>
      )}
      {data.reviews.length > shown.length && (
        <Link href="/reviews" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-lilac hover:underline">
          See all {data.reviews.length} reviews <ChevronRight size={16} />
        </Link>
      )}
    </section>
  );
}
