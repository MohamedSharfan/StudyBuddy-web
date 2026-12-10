import { CalendarCheck, Check, MessageCircle, Sparkles } from "lucide-react";

/** Everything the offer needs, worked out on the server (see lib/premium-offer.ts). */
export type OfferData = {
  name: string;
  priceLabel: string;
  description: string;
  /** "31 March 2027", when the admin has set it. */
  until: string | null;
  included: string[];
  /** Where "Unlock Premium" goes: sign-in for guests, the WhatsApp step for students. */
  ctaHref: string;
  /** The student already asked: the button continues on WhatsApp. */
  waiting: boolean;
  /** Students can ask for it now (Premium on, available, within the offer dates). */
  available: boolean;
};

/**
 * The StudyBuddy Premium offer: price, what's included and the button to unlock. Shown in the pop-up when a
 * locked chapter is opened, on a locked chapter's page and on the Premium page. No bank details, ever.
 */
export function PremiumOffer({ offer, onFree, freeHref, popup = false }: { offer: OfferData; onFree?: () => void; freeHref?: string; popup?: boolean }) {
  return (
    <div className={popup ? "px-5 pt-5 sm:px-8 sm:pt-8" : "p-5 sm:p-8"}>
      <p className="flex items-center gap-2 text-lilac font-bold text-sm">
        <Sparkles size={16} /> StudyBuddy Premium
      </p>
      <h2 id="premium-title" className="display text-[1.4rem] sm:text-[1.7rem] font-bold leading-tight mt-1.5 sm:mt-2 pr-8">
        Unlock {offer.name}
      </h2>
      <p className="text-muted text-[0.95rem] sm:text-base mt-1 sm:mt-1.5">{offer.description}</p>

      <div className="mt-4 sm:mt-5 rounded-2xl border border-lilac/50 bg-card px-4 py-3.5 sm:p-5 text-center">
        <p className="text-xs font-bold tracking-[0.14em] text-gold">SPECIAL EXAM OFFER</p>
        <p className="display text-[2.4rem] sm:text-5xl font-bold leading-none mt-1.5 sm:mt-2 text-white">{offer.priceLabel}</p>
        <p className="text-[0.82rem] sm:text-sm text-muted mt-2">One-time payment. Full access until your exams end.</p>
        {offer.until && (
          <p className="mt-2.5 sm:mt-3 inline-flex items-center gap-1.5 rounded-full bg-card-2 border border-line px-3 py-1 text-[0.82rem] sm:text-sm font-semibold">
            <CalendarCheck size={15} className="text-gold" /> Access until {offer.until}
          </p>
        )}
      </div>

      <p className="font-bold mt-4 sm:mt-5 mb-1.5 sm:mb-2">What&apos;s included:</p>
      <ul className="grid gap-1 sm:gap-1.5 text-[0.9rem] sm:text-[0.95rem]">
        {offer.included.map((x) => (
          <li key={x} className="flex gap-2.5">
            <Check size={17} strokeWidth={2.5} className="text-gold flex-none mt-0.5" /> {x}
          </li>
        ))}
      </ul>

      <p className="text-center text-sm mt-3">
        <span className="font-bold text-gold">Islam</span> is completely <b>FREE</b> for everyone.
      </p>

      <div
        className={
          popup
            ? "sticky bottom-0 -mx-5 sm:-mx-8 mt-4 border-t border-line bg-bg-2/95 px-5 sm:px-8 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6 backdrop-blur"
            : "mt-5 sm:mt-6"
        }
      >
        {offer.available ? (
          <>
            <a href={offer.ctaHref} data-autofocus className="btn btn-gold w-full !min-h-[50px] !text-base">
              {offer.waiting ? (
                <>
                  <MessageCircle size={18} /> Continue on WhatsApp
                </>
              ) : (
                <>Unlock Premium — {offer.priceLabel}</>
              )}
            </a>
            <p className="text-center text-[0.82rem] sm:text-sm text-muted mt-1.5">Easy payment and activation via WhatsApp.</p>
          </>
        ) : (
          <p className="rounded-xl border border-line bg-card-2 p-3 text-center text-sm text-muted">
            This offer isn&apos;t open right now. Keep learning with the free chapters, and check back soon.
          </p>
        )}

        {onFree ? (
          <button type="button" onClick={onFree} className="btn btn-ghost w-full mt-2.5">
            Continue Learning for Free
          </button>
        ) : freeHref ? (
          <a href={freeHref} className="btn btn-ghost w-full mt-2.5">
            Continue Learning for Free
          </a>
        ) : null}
      </div>
    </div>
  );
}
