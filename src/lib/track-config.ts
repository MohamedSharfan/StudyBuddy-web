/** Visitor-tracker settings. Tiny and catalog-free, so the browser tracker can import it. */

/** Visit settings shared by the browser tracker and the admin pages. */
export const TRACK = {
  /** A visit ends after this long without activity. Must match track_visit() in the migration. */
  sessionTimeoutMs: 30 * 60 * 1000,
  /** How often an open, visible tab reports that the visitor is still there. */
  pingMs: 30 * 1000,
  /** How often the admin "Live" panel refreshes. */
  liveRefreshMs: 10 * 1000,
};

/** Pages that are never tracked (admin browsing, auth redirects). */
export function isUntrackedPath(path: string) {
  return /^\/(admin|auth|api|choose)(\/|$)/.test(path);
}
