"use client";

import { useEffect, useState } from "react";
import Link from "@/components/ui/Link";
import { Heart, PartyPopper, X } from "lucide-react";
import { lastDay, premiumState, type PurchaseStatus } from "@/lib/premium";

const seenKey = (kind: string, ref: string) => `sb-premium-${kind}-${ref}`;

/**
 * Shown once per purchase: the welcome when Premium has been activated, and the thank-you when it has ended.
 * Progress, coins and badges stay; only the premium chapters lock again.
 */
export function PremiumNotices({ purchase, subjects }: { purchase: PurchaseStatus | null; subjects: string }) {
  const [show, setShow] = useState<"welcome" | "ended" | null>(null);
  const state = premiumState(purchase);
  const ref = purchase?.reference ?? "";

  useEffect(() => {
    if (!ref) return;
    const kind = state === "active" ? "welcome" : state === "expired" ? "ended" : null;
    if (!kind) return;
    try {
      if (localStorage.getItem(seenKey(kind, ref))) return;
      // The welcome is only news for a while: don't show it to a student who has had Premium for weeks.
      if (kind === "welcome" && purchase?.activated_at && Date.now() - new Date(purchase.activated_at).getTime() > 14 * 864e5) return;
    } catch {
      return;
    }
    setShow(kind);
  }, [ref, state, purchase?.activated_at]);

  if (!show) return null;
  const close = () => {
    try {
      localStorage.setItem(seenKey(show, ref), "1");
    } catch {}
    setShow(null);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/70 cursor-default" onClick={close} />
      <div role="dialog" aria-modal="true" aria-labelledby="premium-notice-title" className="relative w-full sm:max-w-[440px] max-h-[92vh] max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-[24px] sm:rounded-[28px] border border-line bg-bg-2 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-8 text-center shadow-2xl">
        <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 grid place-items-center w-9 h-9 rounded-full text-muted hover:text-white hover:bg-white/10">
          <X size={20} />
        </button>
        {show === "welcome" ? (
          <>
            <span className="mx-auto grid place-items-center w-14 h-14 rounded-full bg-gold text-bg">
              <PartyPopper size={26} />
            </span>
            <h2 id="premium-notice-title" className="display text-2xl font-bold mt-4">
              Welcome to StudyBuddy Premium! 🎉
            </h2>
            <p className="mt-3">Your premium access has been activated successfully.</p>
            <p className="text-muted mt-2">You now have complete access to {subjects || "History, Mathematics, Science and Tamil"}.</p>
            <p className="text-muted mt-2">Start learning, keep practising and prepare for your exams with confidence.</p>
            {lastDay(purchase?.expires_at) && <p className="text-sm text-gold font-semibold mt-3">Access until {lastDay(purchase?.expires_at)}</p>}
            <Link href="/subjects" onClick={close} className="btn btn-gold w-full mt-6">
              Start Learning
            </Link>
          </>
        ) : (
          <>
            <span className="mx-auto grid place-items-center w-14 h-14 rounded-full bg-card-2 text-gold border border-gold">
              <Heart size={24} />
            </span>
            <h2 id="premium-notice-title" className="display text-2xl font-bold mt-4">
              Your Premium Access Has Ended
            </h2>
            <p className="mt-3">Thank you for learning with StudyBuddy!</p>
            <p className="text-muted mt-2">You can continue accessing our free learning materials.</p>
            <p className="text-muted mt-2">Stay connected for future learning packages.</p>
            <button type="button" onClick={close} className="btn w-full mt-6">
              Continue Learning
            </button>
          </>
        )}
      </div>
    </div>
  );
}
