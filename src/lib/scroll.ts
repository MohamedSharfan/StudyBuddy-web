/**
 * Scrolls just enough that `last` (e.g. a Next button) sits above the phone's bottom menu, but never so far that
 * the top of `first` (e.g. an answer's explanation) goes under the header. Does nothing when both already show.
 */
export function revealBelow(first: HTMLElement | null, last: HTMLElement | null) {
  if (!first) return;
  const header = 72; // sticky top bar
  const bottom = window.innerWidth < 1024 ? 100 : 24; // phones and tablets: bottom menu and floating buttons
  const end = (last ?? first).getBoundingClientRect().bottom;
  const room = window.innerHeight - bottom;
  if (end <= room) return;
  const by = Math.min(end - room, first.getBoundingClientRect().top - header);
  if (by > 0) window.scrollBy({ top: by, behavior: "smooth" });
}
