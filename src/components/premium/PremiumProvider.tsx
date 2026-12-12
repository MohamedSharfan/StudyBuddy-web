"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "@/components/ui/Link";
import { X } from "lucide-react";
import { PremiumOffer, type OfferData } from "./PremiumOffer";

/** accounts: sign-in, progress and coins are on (Premium is on). */
export type Launch = { accounts: boolean; signedIn: boolean };

type Ctx = { launch: Launch; offer: OfferData | null; openOffer: () => void };
const PremiumContext = createContext<Ctx>({ launch: { accounts: false, signedIn: false }, offer: null, openOffer: () => {} });

export const useLaunch = () => useContext(PremiumContext).launch;
export const usePremium = () => useContext(PremiumContext);

function PremiumModal({ offer, onClose }: { offer: OfferData; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    // Focus the Unlock button without scrolling to it: the pop-up opens at the top (title and price first).
    ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
    if (ref.current) ref.current.scrollTop = 0;
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/70 cursor-default" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="premium-title"
        className="relative w-full sm:max-w-[460px] max-h-[92vh] max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-[24px] sm:rounded-[28px] border border-line bg-bg-2 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid place-items-center w-9 h-9 rounded-full text-muted hover:text-white hover:bg-white/10"
        >
          <X size={20} />
        </button>
        <PremiumOffer offer={offer} onFree={onClose} popup />
      </div>
    </div>
  );
}

/** Gives pages the launch mode and the Premium offer, and shows the offer when a locked chapter is opened. */
export function PremiumProvider({ launch, offer, children }: { launch: Launch; offer: OfferData | null; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const openOffer = useCallback(() => setOpen(true), []);
  return (
    <PremiumContext.Provider value={{ launch, offer, openOffer }}>
      {children}
      {open && offer && <PremiumModal offer={offer} onClose={close} />}
    </PremiumContext.Provider>
  );
}

/** A link to a locked chapter: shows the Premium offer instead (the link still works without JavaScript). */
export function LockedLink({ href, className, children, ...rest }: React.ComponentProps<typeof Link> & { href: string }) {
  const { offer, openOffer } = usePremium();
  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        if (!offer) return;
        e.preventDefault();
        openOffer();
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}

/** A button that opens the Premium offer. */
export function OfferButton({ className, children, href }: { className?: string; children: React.ReactNode; href?: string }) {
  const { offer, openOffer } = usePremium();
  if (!offer) return href ? <Link href={href} className={className}>{children}</Link> : null;
  return (
    <button type="button" className={className} onClick={openOffer} aria-haspopup="dialog">
      {children}
    </button>
  );
}
