import { Star } from "lucide-react";

/** A row of gold stars for a 1–5 rating (read-only). Averages fill part of a star, e.g. 4.5 → 4½ stars. */
export function Stars({ rating, size = 16, className = "" }: { rating: number; size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.max(0, Math.min(1, rating - n + 1));
        return (
          <span key={n} className="relative inline-block" style={{ width: size, height: size }} aria-hidden>
            <Star size={size} strokeWidth={1.8} className="absolute inset-0 text-[var(--line-strong)]" />
            {fill > 0 && (
              <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star size={size} strokeWidth={1.5} className="text-gold fill-gold" />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
