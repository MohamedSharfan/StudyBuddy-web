"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Heart, Loader2, Send, Star, X } from "lucide-react";
import { reviewsOpen, submitReview } from "@/app/review-actions";
import { visitorId } from "@/components/VisitTracker";
import { examWishesPage } from "@/lib/exam-wishes";
import { TRACK } from "@/lib/track-config";
import { markReviewShown, REVIEW_END, reviewDay, scheduleReview, startReviewDay } from "./review-schedule";

/**
 * Asks for a star rating and a short review, once per device:
 *   - existing users (this device used StudyBuddy before reviews came in, or a signed-in student): on their
 *     next visit, straight away (after a few seconds on a page);
 *   - brand-new visitors: not on their first visit (that's for looking around), but on their next one.
 * "Write a review" buttons on the website open the same form with `openReviewForm()`.
 *
 * localStorage "sb_review": { first: when this device was first seen, existing: an existing user, last: when
 * it was last on the website, asked: the pop-up has been shown, sent: a review was sent }. A visit is new
 * after 30 minutes away, the same rule as the analytics.
 */

const KEY = "sb_review";
const ARMED = "sb_review_armed";
const OPEN_EVENT = "sb:review";
/** How long a visitor is on a page before the pop-up shows. */
const SHOW_AFTER_MS = 12_000;
const LABELS = ["Poor", "Okay", "Good", "Very good", "Excellent"];

type Saved = { first?: number; existing?: boolean; last?: number; asked?: boolean; sent?: boolean };

/** Pages that never show the pop-up: sign-in, admin, practice the student is in the middle of, and the Islam
 *  pages around the Islam exam (students there get exam wishes, not a request). */
const quietPath = (p: string) =>
  /^\/(admin|auth|api|choose|login|onboarding|reset-password)(\/|$)/.test(p) || /\/(quiz|flashcards|map)(\/|$)/.test(p) || examWishesPage(p);

function load(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}
function save(patch: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...(load() ?? {}), ...patch }));
  } catch {
    // Storage blocked: the pop-up just won't show.
  }
}

// When this device was last here, read before the visit tracker updates it: a device that used the website
// before reviews existed is an existing user.
let earlierVisit: number | null = null;
if (typeof window !== "undefined") {
  try {
    const v = JSON.parse(localStorage.getItem("sb_visit") ?? "null") as { last?: number } | null;
    earlierVisit = typeof v?.last === "number" ? v.last : null;
  } catch {
    earlierVisit = null;
  }
}

/** A signed-in student (their Supabase session cookie is there): an existing user on any device. */
function signedIn() {
  try {
    return /(?:^|;\s*)sb-[^=]+-auth-token/.test(document.cookie);
  } catch {
    return false;
  }
}

/** Opens the review form (used by the "Write a review" buttons). */
export function openReviewForm() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/** Whether this device has sent a review already. */
export function reviewSent() {
  return Boolean(load()?.sent);
}

export function ReviewPrompt() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [special, setSpecial] = useState(() => reviewDay());
  const armed = useRef(false);

  useEffect(() => {
    if (!special) return;
    const expiry = window.setTimeout(() => setSpecial(false), Math.max(0, REVIEW_END - Date.now()));
    return () => window.clearTimeout(expiry);
  }, [special]);

  // Once per page load: should this device be asked? Keep "last seen" fresh while the website is open.
  useEffect(() => {
    const now = Date.now();
    const saved = load();
    const info: Saved = saved
      ? // A device seen by the first version of reviews (no "first"): it was already using StudyBuddy.
        saved.first == null
        ? { first: saved.last ?? now, existing: true }
        : {}
      : { first: now, existing: earlierVisit != null };
    if (signedIn()) info.existing = true;
    const existing = info.existing ?? saved?.existing ?? false;
    if (!saved?.sent) startReviewDay(Boolean(saved) || existing);
    const returning = Boolean(saved?.last && now - saved.last > TRACK.sessionTimeoutMs);
    try {
      if (sessionStorage.getItem(ARMED)) armed.current = true;
      else if (!saved?.asked && !saved?.sent && (existing || returning)) {
        armed.current = true;
        sessionStorage.setItem(ARMED, "1");
      }
    } catch {
      // sessionStorage blocked
    }
    save({ ...info, last: now });
    const keepFresh = window.setInterval(() => document.visibilityState === "visible" && save({ last: Date.now() }), 60_000);
    const onOpen = () => {
      markReviewShown();
      save({ asked: true });
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.clearInterval(keepFresh);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  // A shared link with ?review=1 (e.g. studybuddy.com.lk/reviews?review=1 on WhatsApp) opens the form straight away.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("review")) return;
    url.searchParams.delete("review");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    void reviewsOpen()
      .catch(() => false)
      .then((ready) => {
        if (!ready) return;
        markReviewShown();
        save({ asked: true });
        setOpen(true);
      });
  }, [pathname]);

  // The December 18 invitation replaces the normal return-visit timer for one day.
  useEffect(() => {
    if (special) {
      const quiet = quietPath(pathname);
      return scheduleReview(
        reviewSent,
        () => !quiet && !document.querySelector('[aria-modal="true"]'),
        reviewsOpen,
        openReviewForm,
      );
    }
    if (!armed.current || quietPath(pathname)) return;
    let shown = 0;
    const tick = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      shown += 1000;
      if (shown < SHOW_AFTER_MS || document.querySelector('[aria-modal="true"]')) return;
      window.clearInterval(tick);
      armed.current = false;
      try {
        sessionStorage.removeItem(ARMED);
      } catch {}
      const s = load();
      if (s?.asked || s?.sent) return;
      // Not until the reviews database is ready: then the next return visit asks.
      void reviewsOpen()
        .catch(() => false)
        .then((ready) => {
          if (!ready || load()?.asked) return;
          save({ asked: true });
          setOpen(true);
        });
    }, 1000);
    return () => window.clearInterval(tick);
  }, [pathname, special]);

  const close = useCallback(() => setOpen(false), []);
  if (!open) return null;
  return <ReviewDialog onClose={close} />;
}

function ReviewDialog({ onClose }: { onClose: () => void }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(() => reviewSent());
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    // Focus the pop-up itself, so no star looks chosen before the student taps one.
    (box.current?.querySelector<HTMLElement>("[data-autofocus]") ?? box.current)?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return setError("Tap the stars to choose a rating.");
    setBusy(true);
    setError("");
    const r = await submitReview({ rating, comment, name, device: visitorId() }).catch(() => ({ error: "Couldn't send your review. Check your internet and try again." }));
    setBusy(false);
    if ("error" in r && r.error) return setError(r.error);
    save({ sent: true, asked: true });
    setDone(true);
  };

  const shown = hover || rating;
  return (
    <div className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center sm:p-4">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/70 cursor-default" onClick={onClose} />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-title"
        tabIndex={-1}
        style={{ outline: "none" }}
        className="pop relative w-full sm:max-w-[440px] max-h-[92vh] max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-[24px] sm:rounded-[28px] border border-line bg-bg-2 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-8 shadow-2xl"
      >
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid place-items-center w-9 h-9 rounded-full text-muted hover:text-white hover:bg-white/10">
          <X size={20} />
        </button>

        {done ? (
          <div className="text-center py-2">
            <span className="mx-auto grid place-items-center w-14 h-14 rounded-full bg-card-2 text-gold border border-gold">
              <Heart size={24} />
            </span>
            <h2 id="review-title" className="display text-2xl font-bold mt-4">
              Thank you! 💜
            </h2>
            <p className="text-muted mt-2">You&apos;ve just helped another O/L student find a smarter way to study. Your review will appear on StudyBuddy soon.</p>
            <button type="button" data-autofocus onClick={onClose} className="btn btn-gold w-full mt-6">
              Continue learning
            </button>
          </div>
        ) : (
          <form onSubmit={send} noValidate>
            <div className="text-center">
              <span className="mx-auto grid place-items-center w-14 h-14 rounded-full bg-gold text-bg">
                <Star size={26} className="fill-bg" />
              </span>
              <h2 id="review-title" className="display text-2xl font-bold mt-4">
                Enjoying StudyBuddy? 💜
              </h2>
              <p className="text-muted mt-1.5">Share what you love! Your words help other O/L students find StudyBuddy and get ready for their exams. It only takes 10 seconds.</p>
            </div>

            <div className="mt-5 flex flex-col items-center">
              <div role="radiogroup" aria-label="Your rating" className="flex gap-1" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} ${n === 1 ? "star" : "stars"}: ${LABELS[n - 1]}`}
                    onClick={() => {
                      setRating(n);
                      setError("");
                    }}
                    onMouseEnter={() => setHover(n)}
                    className="grid place-items-center w-12 h-12 rounded-xl transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-gold"
                  >
                    <Star size={34} strokeWidth={1.6} className={n <= shown ? "text-gold fill-gold" : "text-faint"} />
                  </button>
                ))}
              </div>
              <p className="h-5 mt-1 text-sm font-semibold text-gold" aria-live="polite">
                {shown ? LABELS[shown - 1] : <span className="text-faint font-normal">Tap the stars to rate</span>}
              </p>
            </div>

            <div className="mt-4">
              <label className="label" htmlFor="review-comment">
                Your review <span className="text-faint font-normal">(optional)</span>
              </label>
              <textarea
                id="review-comment"
                className="input !h-auto min-h-[96px] py-3 resize-none"
                maxLength={600}
                placeholder="What do you love most about StudyBuddy?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
            <div className="mt-3">
              <label className="label" htmlFor="review-name">
                Your name <span className="text-faint font-normal">(optional)</span>
              </label>
              <input id="review-name" className="input" maxLength={60} autoComplete="given-name" placeholder="Shown with your review" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            {error && (
              <p role="alert" className="mt-3 text-sm rounded-xl px-3 py-2 bg-card-2 border border-lilac">
                {error}
              </p>
            )}

            <button className="btn btn-gold w-full mt-5" disabled={busy || !rating}>
              {busy ? <Loader2 size={18} className="animate-spin" /> : <Send size={17} />} Send review
            </button>
            <button type="button" onClick={onClose} className="btn btn-ghost w-full mt-2">
              Maybe later
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
