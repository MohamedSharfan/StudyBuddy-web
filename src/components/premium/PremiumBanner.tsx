import { ArrowRight, Sparkles } from "lucide-react";
import { OfferButton } from "./PremiumProvider";

/** "Exams Are Almost Here!" banner for the start screen and subject pages while Premium is on. */
export function PremiumBanner({ priceLabel, subjects, href = "/premium", compact = false, className = "" }: { priceLabel: string; subjects: string; href?: string; compact?: boolean; className?: string }) {
  if (compact)
    return (
      <OfferButton
        href={href}
        className={`flex items-center gap-3 rounded-xl border border-gold bg-card-2 px-3.5 py-2.5 text-sm hover:border-gold/80 ${className}`}
      >
        <Sparkles size={18} className="text-gold flex-none" />
        <span className="flex-1 min-w-0">
          <b className="text-white">Exams Are Almost Here!</b>{" "}
          <span className="text-muted">
            Unlock {subjects} for just <b className="inline-block whitespace-nowrap text-gold">{priceLabel}</b>.
          </span>
        </span>
        <span className="font-semibold text-gold flex-none hidden sm:inline">Explore Premium</span>
        <ArrowRight size={16} className="text-gold flex-none" />
      </OfferButton>
    );
  return (
    <section className={`rounded-2xl border border-gold/70 bg-gradient-to-br from-electric/30 via-card to-card p-5 sm:p-6 ${className}`}>
      <p className="flex items-center gap-2 text-gold font-bold text-sm">
        <Sparkles size={16} /> StudyBuddy Premium
      </p>
      <h2 className="display text-2xl sm:text-[1.7rem] font-bold leading-tight mt-2">Exams Are Almost Here!</h2>
      <p className="mt-1.5 text-white">Learn smarter with StudyBuddy Premium.</p>
      <p className="mt-1 text-muted">
        Unlock {subjects} for just <b className="inline-block whitespace-nowrap text-gold">{priceLabel}</b>.
      </p>
      <p className="mt-3 text-sm font-semibold text-lilac">Notes • Flashcards • Quizzes • Past Papers</p>
      <p className="text-sm text-muted mt-0.5">Full access until your exams end.</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4">
        <OfferButton href={href} className="btn btn-gold">
          Explore Premium <ArrowRight size={17} />
        </OfferButton>
        <span className="text-sm font-semibold text-gold">Islam remains completely FREE!</span>
      </div>
    </section>
  );
}
