"use client";

import { Gift } from "lucide-react";
import { FREE_OFFER } from "@/lib/config";
import { usePremium } from "@/components/premium/PremiumProvider";
import { PremiumBanner } from "@/components/premium/PremiumBanner";

const HIGHLIGHT = "100% FREE";

/**
 * Small marketing banner: "100% FREE" while the website is free; while Premium is on, the Premium offer (hidden for
 * students who already have it).
 */
export function FreeOffer({ className = "" }: { className?: string }) {
  const { launch, offer } = usePremium();
  if (launch.accounts)
    return offer ? <PremiumBanner compact priceLabel={offer.priceLabel} subjects={offer.included[0] ?? "every subject"} className={className} /> : null;
  return <FreeBanner className={className} />;
}

export function FreeBanner({ className = "" }: { className?: string }) {
  const [before, after] = FREE_OFFER.includes(HIGHLIGHT) ? FREE_OFFER.split(HIGHLIGHT) : [FREE_OFFER, null];
  return (
    <p className={`flex items-center gap-2.5 rounded-xl border border-gold bg-card-2 px-3.5 py-2.5 text-sm font-semibold text-white ${className}`}>
      <Gift size={18} className="text-gold flex-none" />
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span>
          {before}
          {after !== null && (
            <>
              <b className="text-gold">{HIGHLIGHT}</b>
              {after}
            </>
          )}
        </span>
        <span className="text-gold">Your 75+ Marks Journey Starts Here</span>
      </span>
    </p>
  );
}
