/**
 * Helpers for the visitor tracker (/api/track) and the Admin → Analytics page.
 * Reads the chapter catalog, so keep it out of client components (use ./track-config there).
 */
import { getChapterSummary, getSubject } from "./catalog";

export { TRACK, isUntrackedPath } from "./track-config";

const BOT_UA = /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|whatsapp\/|telegrambot|preview|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|go-http/i;

export function isBot(ua: string) {
  return !ua || BOT_UA.test(ua);
}

export function parseUserAgent(ua: string) {
  const device = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)
    ? "Tablet"
    : /Mobi|iPhone|iPod|Android|Opera Mini|IEMobile/i.test(ua)
      ? "Mobile"
      : "Desktop";

  const os = /Windows/i.test(ua)
    ? "Windows"
    : /iPhone|iPad|iPod/i.test(ua)
      ? "iOS"
      : /Android/i.test(ua)
        ? "Android"
        : /CrOS/i.test(ua)
          ? "ChromeOS"
          : /Mac OS X|Macintosh/i.test(ua)
            ? "macOS"
            : /Linux/i.test(ua)
              ? "Linux"
              : "Other";

  // In-app browsers first: they also contain "Chrome"/"Safari".
  const browser = /FBAN|FBAV|FB_IAB/i.test(ua)
    ? "Facebook app"
    : /Instagram/i.test(ua)
      ? "Instagram app"
      : /TikTok|musical_ly|BytedanceWebview/i.test(ua)
        ? "TikTok app"
        : /SamsungBrowser/i.test(ua)
          ? "Samsung Internet"
          : /Edg\//i.test(ua)
            ? "Edge"
            : /OPR\/|Opera/i.test(ua)
              ? "Opera"
              : /UCBrowser/i.test(ua)
                ? "UC Browser"
                : /Firefox|FxiOS/i.test(ua)
                  ? "Firefox"
                  : /Chrome|CriOS/i.test(ua)
                    ? "Chrome"
                    : /Safari/i.test(ua)
                      ? "Safari"
                      : "Other";

  return { device, os, browser };
}

const SOURCES: [RegExp, string][] = [
  [/(^|\.)google\./, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)yahoo\./, "Yahoo"],
  [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, "Facebook"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "WhatsApp"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
  [/(^|\.)tiktok\.com$/, "TikTok"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "X (Twitter)"],
  [/(^|\.)(t\.me|telegram\.org)$/, "Telegram"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, "LinkedIn"],
  [/(^|\.)reddit\.com$/, "Reddit"],
  [/(^|\.)(chatgpt\.com|openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com)$/, "AI assistants"],
];

/**
 * Where a visit came from: UTM tag, then the referring site, then in-app browser hints.
 * WhatsApp and most apps send no referrer, so those visits show as "Direct".
 */
export function classifySource(opts: { referrerHost: string | null; utmSource: string | null; ua: string; ownHost: string }) {
  const utm = opts.utmSource?.trim().toLowerCase();
  if (utm) {
    for (const [re, name] of SOURCES) if (re.test(utm) || utm === name.toLowerCase()) return name;
    if (utm === "wa" || utm.includes("whatsapp")) return "WhatsApp";
    if (utm === "fb") return "Facebook";
    if (utm === "ig") return "Instagram";
    return opts.utmSource!.trim().slice(0, 40);
  }
  const host = opts.referrerHost?.toLowerCase().replace(/^www\./, "") ?? null;
  if (host && host !== opts.ownHost.replace(/^www\./, "")) {
    for (const [re, name] of SOURCES) if (re.test(host)) return name;
    return "Other websites";
  }
  if (/FBAN|FBAV|FB_IAB/i.test(opts.ua)) return "Facebook";
  if (/Instagram/i.test(opts.ua)) return "Instagram";
  if (/TikTok|musical_ly/i.test(opts.ua)) return "TikTok";
  return "Direct";
}

const TABS: Record<string, string> = {
  notes: "Notes",
  flashcards: "Flashcards",
  quiz: "Quiz",
  "past-papers": "Past papers",
  map: "Map practice",
  pictures: "Pictures",
};

const STATIC: Record<string, string> = {
  "/": "Start screen",
  "/subjects": "Subjects",
  "/login": "Sign in",
  "/home": "Home",
  "/leaderboard": "Leaderboard",
  "/profile": "Profile",
  "/rewards": "Rewards",
  "/unlock": "Unlock",
  "/premium": "Premium",
  "/panda": "AI Panda",
  "/onboarding": "Onboarding",
};

/** A readable name for a tracked path, e.g. "/learn/islam-ol/10/3/quiz" → "Islam (Tamil) · G10 Ch 3 · Quiz". */
export function describePath(path: string): { label: string; detail: string | null } {
  const clean = path.split("?")[0].replace(/\/+$/, "") || "/";
  if (STATIC[clean]) return { label: STATIC[clean], detail: null };

  const learn = clean.match(/^\/learn\/([^/]+)\/(\d+)\/(\d+)(?:\/([^/]+))?$/);
  if (learn) {
    const [, subjectId, grade, num, tab] = learn;
    const subject = getSubject(subjectId);
    const chapter = getChapterSummary(subjectId, Number(grade), Number(num));
    const subj = subject ? subjectShort(subject) : subjectId;
    return {
      label: `${subj} · G${grade} Ch ${num}${tab ? ` · ${TABS[tab] ?? tab}` : ""}`,
      detail: chapter?.title ?? null,
    };
  }

  const subj = clean.match(/^\/subjects\/([^/]+)(\/.*)?$/);
  if (subj) {
    const subject = getSubject(subj[1]);
    const rest = subj[2] ?? "";
    const name = subject ? subjectShort(subject) : subj[1];
    if (!rest) return { label: `${name} · Chapters`, detail: null };
    if (rest.startsWith("/maps")) return { label: `${name} · Maps`, detail: rest.replace(/^\/maps\/?/, "") || null };
    if (rest.startsWith("/pictures")) return { label: `${name} · Pictures`, detail: rest.replace(/^\/pictures\/?/, "") || null };
    return { label: name, detail: rest };
  }

  if (clean.startsWith("/u/")) return { label: "Student profile", detail: clean.slice(3) };
  return { label: clean, detail: null };
}

function subjectShort(s: { name: string; medium?: string | null }) {
  const name = s.name.replace(/\s*\(.*\)\s*$/, "");
  return s.medium ? `${name} (${s.medium})` : name;
}

/** 0 → "0s", 75 → "1m 15s", 3700 → "1h 1m". */
export function formatDuration(secs: number) {
  const s = Math.max(0, Math.round(secs));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

/** "LK" → "Sri Lanka". */
export function countryName(code: string | null | undefined) {
  if (!code || code === "??") return "Unknown";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

// ───────────── data shapes returned by the admin_* analytics functions ─────────────

export type NameCount = { name: string | null; count: number };

export type AnalyticsSummary = {
  days: number;
  visitors: number;
  sessions: number;
  page_views: number;
  avg_session_secs: number;
  total_secs: number;
  bounce_rate: number;
  pages_per_session: number;
  new_visitors: number;
  returning_visitors: number;
  signed_in_visitors: number;
  prev: { visitors: number; sessions: number; page_views: number };
  series: { label: string; visitors: number; sessions: number; views: number }[];
  hours: { hour: number; sessions: number }[];
  weekdays: { dow: number; sessions: number }[];
  top_pages: { path: string; views: number; visitors: number; avg_secs: number }[];
  landing_pages: NameCount[];
  exit_pages: NameCount[];
  sources: NameCount[];
  referrers: NameCount[];
  campaigns: NameCount[];
  devices: NameCount[];
  browsers: NameCount[];
  os: NameCount[];
  countries: NameCount[];
  cities: NameCount[];
  mediums: NameCount[];
  visit_lengths: NameCount[];
  loyalty: NameCount[];
};

export type LiveSession = {
  id: string;
  visitor_id: string;
  started_at: string;
  last_seen_at: string;
  is_new_visitor: boolean;
  page_count: number;
  landing_path: string;
  current_path: string;
  source: string;
  device: string | null;
  browser: string | null;
  os: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  medium: string | null;
  signed_in: boolean;
  /** The signed-in student (after migration 20261206000010_live_students.sql). */
  user_id?: string | null;
  name?: string | null;
  avatar_url?: string | null;
  grade?: number | null;
  phone?: string | null;
  premium?: LivePremium | null;
};

/** free | requested (asked to unlock) | active | expired | revoked */
export type LivePremium = "free" | "requested" | "active" | "expired" | "revoked";

/** A signed-in student with the website open now (one row per student, from their newest tab). */
export type LiveStudent = {
  user_id: string;
  session_id: string;
  started_at: string;
  last_seen_at: string;
  current_path: string;
  page_count: number;
  device: string | null;
  browser: string | null;
  os: string | null;
  city: string | null;
  country: string | null;
  name: string;
  avatar_url: string | null;
  grade: number | null;
  student_medium: string | null;
  student_code: string | null;
  email: string | null;
  phone: string | null;
  premium: LivePremium;
  premium_until: string | null;
};

export type LiveData = {
  online: number;
  /** Missing until migration 20261206000010_live_students.sql is run. */
  signed_in_online?: number;
  premium_online?: number;
  students?: LiveStudent[];
  last_30_min: number;
  views_30_min: number;
  today: number;
  pages: { path: string; visitors: number }[];
  sessions: LiveSession[];
  per_minute: { minute: string; views: number }[];
};

/** LiveData with readable page names, ready for the client panel. */
export type LiveView = Omit<LiveData, "pages" | "sessions" | "students"> & {
  pages: { path: string; label: string; detail: string | null; visitors: number }[];
  students: (LiveStudent & { page: { label: string; detail: string | null } })[];
  /** False until the live-students migration is run (then names can't be shown). */
  hasStudents: boolean;
  sessions: (LiveSession & { page: { label: string; detail: string | null } })[];
  at: string;
};

export function toLiveView(d: LiveData): LiveView {
  return {
    ...d,
    pages: d.pages.map((p) => ({ ...p, ...describePath(p.path) })),
    sessions: d.sessions.map((s) => ({ ...s, page: describePath(s.current_path) })),
    students: (d.students ?? []).map((s) => ({ ...s, page: describePath(s.current_path) })),
    hasStudents: Array.isArray(d.students),
    at: new Date().toISOString(),
  };
}

export type RecentVisit = {
  id: string;
  visitor_id: string;
  started_at: string;
  last_seen_at: string;
  is_open: boolean;
  is_new_visitor: boolean;
  page_count: number;
  landing_path: string;
  source: string;
  referrer_host: string | null;
  utm_source: string | null;
  device: string | null;
  browser: string | null;
  os: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  medium: string | null;
  signed_in: boolean;
  visit_number: number;
  pages: { path: string; title: string | null; at: string; secs: number }[];
};

export function placeName(s: { city: string | null; country: string | null }) {
  const country = countryName(s.country);
  return s.city ? `${s.city}, ${country}` : country;
}
