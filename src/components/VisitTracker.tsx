"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { TRACK, isUntrackedPath } from "@/lib/track-config";

/**
 * Counts visitors for Admin → Analytics. No cookies: an anonymous visitor id lives in localStorage.
 *   view  → when a page opens. The first page of a visit goes through /api/track, which records the device,
 *           browser, location and signed-in student; later pages go straight to the database (track_page),
 *           so a visit costs one Vercel function call, not one per page. After signing in or out, the next
 *           page goes through /api/track again so the visit gets the right student.
 *   ping  → every 30 s while the tab is visible (keeps the visitor "online now" and measures time on page).
 *           Sent straight to the database, so it costs no Vercel function call.
 *   leave → when the tab is hidden or closed (through /api/track, which works while the page unloads)
 */

const VISITOR_KEY = "sb_vid";
const SESSION_KEY = "sb_visit";

/** `server`: /api/track recorded a page of this visit while this student (or nobody, "") was signed in.
 *  `serverOnly`: the database didn't know this visit (an admin's, which isn't recorded): keep using /api/track. */
type Visit = { id: string; last: number; server?: string; serverOnly?: boolean };

function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16),
  );
}

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode / storage blocked: the ids just won't survive a reload.
  }
}

let memoryVisitor: string | null = null;
let memoryVisit: Visit | null = null;

/** The anonymous visitor id for this browser (also used to ask for a review only once per device). */
export function visitorId() {
  const v = read(VISITOR_KEY) ?? memoryVisitor ?? uuid();
  memoryVisitor = v;
  write(VISITOR_KEY, v);
  return v;
}

/** The current visit, or a new one after 30 minutes of inactivity. */
function currentVisit(): { visit: Visit; isNew: boolean } {
  let visit = memoryVisit;
  try {
    const raw = read(SESSION_KEY);
    if (raw) visit = JSON.parse(raw) as Visit;
  } catch {
    // ignore broken value
  }
  const now = Date.now();
  const isNew = !visit?.id || now - visit.last > TRACK.sessionTimeoutMs;
  const next: Visit = isNew ? { id: uuid(), last: now } : { ...visit!, last: now };
  memoryVisit = next;
  write(SESSION_KEY, JSON.stringify(next));
  return { visit: next, isNew };
}

function updateVisit(patch: Partial<Visit>) {
  const { visit } = currentVisit();
  const next = { ...visit, ...patch };
  memoryVisit = next;
  write(SESSION_KEY, JSON.stringify(next));
}

/** The signed-in student's id from the Supabase sign-in cookie, or "" for a visitor who isn't signed in. */
function signedInAs() {
  try {
    const parts = document.cookie
      .split(/;\s*/)
      .map((c) => c.split("="))
      .filter(([name]) => /^sb-.+-auth-token(\.\d+)?$/.test(name))
      .sort(([a], [b]) => Number(a.split(".").pop()) - Number(b.split(".").pop()));
    if (!parts.length) return "";
    let raw = decodeURIComponent(parts.map(([, ...v]) => v.join("=")).join(""));
    if (raw.startsWith("base64-")) {
      const b64 = raw.slice(7).replace(/-/g, "+").replace(/_/g, "/");
      raw = new TextDecoder().decode(Uint8Array.from(atob(b64 + "===".slice((b64.length + 3) % 4)), (ch) => ch.charCodeAt(0)));
    }
    return String((JSON.parse(raw) as { user?: { id?: string } }).user?.id ?? "signed-in");
  } catch {
    return "signed-in";
  }
}

/** Whether track_page() is there (false once the database said it isn't: then every page uses /api/track). */
let directPages = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** A later page of a visit, straight to the database. Resolves false when it wasn't recorded. */
async function sendPageDirect(sid: string, vid: string, pvid: string, path: string, title: string) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/track_page`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${SUPABASE_ANON_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ p_session: sid, p_visitor: vid, p_view: pvid, p_path: path, p_title: title }),
    });
    if (r.status === 404) directPages = false; // the migration hasn't run yet
    return r.ok && (await r.json()) === true;
  } catch {
    return false;
  }
}

function send(payload: Record<string, unknown>, beacon = false) {
  const body = JSON.stringify(payload);
  try {
    if (beacon && navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "text/plain" }));
      return;
    }
    void fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "content-type": "text/plain" } }).catch(() => {});
  } catch {
    // Analytics must never break the page.
  }
}

/** A heartbeat straight to track_visit() (the same function /api/track calls; it only updates an open visit). */
function sendPing(sid: string, vid: string, pvid: string) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return send({ kind: "ping", sid, vid, pvid });
  try {
    void fetch(`${SUPABASE_URL}/rest/v1/rpc/track_visit`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${SUPABASE_ANON_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ p_kind: "ping", p_session: sid, p_visitor: vid, p_view: pvid }),
    }).catch(() => {});
  } catch {
    // Analytics must never break the page.
  }
}

export function VisitTracker() {
  const pathname = usePathname();
  const view = useRef<{ pvid: string; sid: string } | null>(null);

  // A page view on every route change.
  useEffect(() => {
    if (!pathname || isUntrackedPath(pathname)) {
      view.current = null;
      return;
    }
    if (navigator.webdriver) return;

    const { visit, isNew } = currentVisit();
    const vid = visitorId();
    const pvid = uuid();
    view.current = { pvid, sid: visit.id };

    const params = new URLSearchParams(window.location.search);
    // document.title updates a moment after client-side navigation.
    const timer = window.setTimeout(async () => {
      const who = signedInAs();
      if (directPages && !isNew && !visit.serverOnly && visit.server === who) {
        if (await sendPageDirect(visit.id, vid, pvid, pathname, document.title)) return;
        // Not recorded (the visit isn't in the database, e.g. an admin's): use /api/track for the rest of it.
        updateVisit({ serverOnly: true });
      }
      updateVisit({ server: who });
      send({
        kind: "view",
        sid: visit.id,
        vid,
        pvid,
        path: pathname,
        title: document.title,
        referrer: isNew ? document.referrer : "",
        utmSource: isNew ? (params.get("utm_source") ?? params.get("ref") ?? undefined) : undefined,
        utmCampaign: isNew ? (params.get("utm_campaign") ?? undefined) : undefined,
        screen: window.innerWidth,
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  // Heartbeat while visible; "leave" when hidden or closed.
  useEffect(() => {
    const ping = (kind: "ping" | "leave") => {
      const path = window.location.pathname;
      if (isUntrackedPath(path) || navigator.webdriver) return;
      const { visit } = currentVisit();
      const v = view.current;
      if (!v || v.sid !== visit.id) {
        // The visit timed out while the tab was in the background: count a fresh visit on this page.
        if (kind === "leave") return;
        const pvid = uuid();
        view.current = { pvid, sid: visit.id };
        updateVisit({ server: signedInAs() });
        send({ kind: "view", sid: visit.id, vid: visitorId(), pvid, path, title: document.title, screen: window.innerWidth });
        return;
      }
      if (kind === "ping") sendPing(v.sid, visitorId(), v.pvid);
      else send({ kind, sid: v.sid, vid: visitorId(), pvid: v.pvid }, true);
    };

    let timer: number | undefined;
    const start = () => {
      window.clearInterval(timer);
      timer = window.setInterval(() => ping("ping"), TRACK.pingMs);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        window.clearInterval(timer);
        ping("leave");
      } else {
        ping("ping");
        start();
      }
    };
    const onHide = () => ping("leave");

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onHide);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);

  return null;
}
