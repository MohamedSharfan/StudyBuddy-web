const KEY = "sb_review_20261218";
const START = Date.parse("2026-12-18T00:00:00+05:30");
export const REVIEW_END = Date.parse("2026-12-19T00:00:00+05:30");
const GUEST_DELAY = 10 * 60 * 1000;

export function reviewDay(now = Date.now()) {
  return now >= START && now < REVIEW_END;
}

// Keep this one-day invitation separate from the normal visit history.
type ReviewState = { activeMs: number; countedUntil?: number; asked?: boolean };
let fallback: ReviewState | null = null;

function read(): ReviewState | null {
  try {
    const raw = localStorage.getItem(KEY);
    return fallback ?? (raw ? JSON.parse(raw) : null);
  } catch {
    return fallback;
  }
}

function write(state: ReviewState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    fallback = null;
  } catch {
    fallback = state;
  }
}

export function startReviewDay(existing: boolean) {
  if (reviewDay() && !read()) write({ activeMs: existing ? GUEST_DELAY : 0 });
}

export function markReviewShown() {
  if (reviewDay()) write({ activeMs: GUEST_DELAY, asked: true });
}

export function scheduleReview(
  sent: () => boolean,
  canShow: () => boolean,
  ready: () => Promise<boolean>,
  show: () => void,
) {
  if (!reviewDay() || sent() || read()?.asked) return;

  let visibleSince = document.visibilityState === "visible" ? Date.now() : null;
  let cancelled = false;
  let checking = false;
  let timer: number;

  // Persist on navigation and hiding as well as periodically. Overlapping
  // visible tabs count the same time only once.
  function checkpoint() {
    const state = read();
    if (!reviewDay() || !state || sent() || state.asked) return null;
    const now = Date.now();
    const from = Math.max(visibleSince ?? now, state.countedUntil ?? 0);
    const elapsed = Math.max(0, now - from);
    const previous = state.activeMs ?? 0;
    const activeMs = Math.min(GUEST_DELAY, previous + elapsed);
    if (activeMs !== previous) write({ ...state, activeMs, countedUntil: now });
    visibleSince = document.visibilityState === "visible" ? now : null;
    return GUEST_DELAY - activeMs;
  }

  async function tick() {
    window.clearTimeout(timer);
    const remaining = checkpoint();
    if (remaining === null || visibleSince === null || checking) return;
    if (remaining > 0 || !canShow()) {
      timer = window.setTimeout(tick, remaining > 0 ? Math.min(remaining, 10_000) : 1000);
      return;
    }
    checking = true;
    const available = await ready().catch(() => false);
    checking = false;
    if (cancelled || document.visibilityState !== "visible" || checkpoint() === null) return;
    if (!available || !canShow()) {
      timer = window.setTimeout(tick, available ? 1000 : 30_000);
      return;
    }
    show();
  }

  timer = window.setTimeout(tick, 0);
  document.addEventListener("visibilitychange", tick);
  window.addEventListener("pagehide", checkpoint);
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", tick);
    window.removeEventListener("pagehide", checkpoint);
    checkpoint();
  };
}
