import { CalendarCheck, CheckCircle2, MessageCircle, Sparkles } from "lucide-react";

/** Everything the offer needs, worked out on the server (see lib/premium-offer.ts). */
export type OfferData = {
  name: string;
  priceLabel: string;
  description: string;
  subjects: string[];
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
      <p className="flex items-center justify-between gap-2 text-gold font-bold text-xs sm:text-sm tracking-[0.14em]">
        <span>2026 O/L FINAL REVISION</span>
        <Sparkles size={20} className="flex-none" aria-hidden />
      </p>
      <h2 id="premium-title" className="display text-[1.8rem] sm:text-3xl font-bold leading-tight mt-3 sm:mt-4 pr-8">
        The Final Push.
      </h2>
      <p className="text-lilac text-base sm:text-lg mt-2">Every remaining day matters.</p>

      <div className="mt-4 sm:mt-5 rounded-2xl border border-lilac/40 bg-card-2 px-4 py-4 sm:p-5">
        <p className="flex items-center gap-2 text-gold font-semibold text-base sm:text-lg">
          <Sparkles size={18} className="flex-none" aria-hidden /> Newly Updated Mathematics
        </p>
        <p className="text-white leading-relaxed mt-1.5">Expanded content. Better organisation. Smarter revision.</p>
      </div>

      <p className="text-lilac mt-3 sm:mt-4">Unlock all {offer.subjects.length} premium subjects</p>
      <p className="flex items-baseline gap-2 mt-1">
        <span className="display text-[2.2rem] sm:text-4xl font-bold leading-none text-gold">{offer.priceLabel}</span>
        <span className="font-semibold text-white">in total</span>
      </p>
      <ul className="grid grid-cols-2 gap-2 mt-3 sm:mt-4 text-sm sm:text-base">
        {offer.subjects.map((subject) => (
          <li key={subject} className="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-card-2 px-3 py-2.5">
            <CheckCircle2 size={18} strokeWidth={2} className="text-gold flex-none" aria-hidden />
            <span>{subject === "Tamil" ? "Tamil Language" : subject}</span>
          </li>
        ))}
      </ul>
      {offer.until && <p className="flex items-center gap-1.5 text-sm text-muted mt-3"><CalendarCheck size={16} className="text-gold flex-none" /> Full access until {offer.until}</p>}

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
                <>Unlock Premium</>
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
