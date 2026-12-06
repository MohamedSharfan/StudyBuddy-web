import { Stars } from "@/components/reviews/Stars";
import { ReviewCard } from "@/components/reviews/ReviewsSection";
import { WriteReviewButton } from "@/components/reviews/WriteReviewButton";
import { getPublicReviews } from "@/lib/reviews";
import { canonicalUrl } from "@/lib/seo";

export const metadata = {
  title: "Reviews from StudyBuddy learners",
  description: "What Sri Lankan O/L students say about studying with StudyBuddy: notes, flashcards, quizzes and past papers.",
  alternates: { canonical: canonicalUrl("/reviews") },
};

export default async function ReviewsPage() {
  const data = await getPublicReviews();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-3xl font-bold">Reviews</h1>
          {data?.average != null && data.count > 0 ? (
            <p className="mt-1.5 flex items-center gap-2 text-muted">
              <b className="text-white text-lg">{data.average.toFixed(1)}</b>
              <Stars rating={data.average} />
              <span>
                from {data.count} StudyBuddy {data.count === 1 ? "learner" : "learners"}
              </span>
            </p>
          ) : (
            <p className="text-muted mt-1">What StudyBuddy learners say.</p>
          )}
        </div>
        {data && <WriteReviewButton className="btn btn-gold btn-sm" />}
      </div>

      {data && data.reviews.length > 0 ? (
        <div className="grid sm:grid-cols-2 gap-3">
          {data.reviews.map((r) => (
            <ReviewCard key={r.id} review={r} full />
          ))}
        </div>
      ) : !data ? (
        <div className="glass p-6">
          <p className="font-bold">Reviews are opening soon</p>
          <p className="text-sm text-muted mt-1">Check back in a little while to tell us what you think of StudyBuddy.</p>
        </div>
      ) : (
        <div className="glass p-6">
          <p className="font-bold">No reviews yet</p>
          <p className="text-sm text-muted mt-1">Be the first to tell other students what you think of StudyBuddy.</p>
        </div>
      )}
    </div>
  );
}
