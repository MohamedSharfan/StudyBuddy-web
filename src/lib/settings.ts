import "server-only";
import { unstable_cache } from "next/cache";
import { createClient as createAnonClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, fetchWithTimeout, isSupabaseConfigured } from "./supabase/env";
import { DEFAULT_PACKAGE, type PremiumPackage } from "./premium";

export type SiteSettings = {
  contact: { whatsapp: string; message: string };
  announcement: { text: string; active: boolean };
  /** The Premium package. While `enabled` is false the whole website is free and accounts are off. */
  premium: PremiumPackage;
  /** Free chapters per grade for each subject (admins set these). Missing until the premium migration runs. */
  freeChapters: Record<string, number>;
  /** Sign-in options. `phone`: sign in with a mobile number and an SMS code (needs an SMS provider in Supabase). */
  auth: { phone: boolean };
  /** AI Panda: who can use it ('off', 'admins' while testing, 'beta' for admins and chosen students, 'students' for
   *  everyone signed in), how close
   *  the notes must be (cosine similarity, 0–1) before Panda answers from them alone without searching the web,
   *  and the daily limits (0 means no limit): questions per student, and AI answers across the whole site. */
  panda: PandaSettings;
};

export type PandaAudience = "off" | "admins" | "beta" | "students";
export type PandaSettings = { audience: PandaAudience; minSimilarity: number; studentDailyLimit: number; siteDailyLimit: number };

export const SETTINGS_TAG = "site-settings";

/**
 * How often (in seconds) the cached settings are read from the database again on their own. Every admin save clears
 * the cache straight away (Admin → Settings, Premium and AI Panda all call /api/admin/settings-cache), so this is
 * only a safety net for edits made directly in the database. Each refresh is a database call that can time out, so
 * once an hour is plenty (it was every 10 minutes).
 */
export const SETTINGS_REVALIDATE_SECONDS = 60 * 60;

const DEFAULTS: SiteSettings = {
  contact: { whatsapp: "", message: "Hi! I would like to unlock a subject on StudyBuddy. My student code is" },
  announcement: { text: "", active: false },
  premium: DEFAULT_PACKAGE,
  freeChapters: { "tamil-ol": 0, "english-ol": 1 },
  auth: { phone: false },
  panda: { audience: "admins", minSimilarity: 0.68, studentDailyLimit: 30, siteDailyLimit: 500 },
};

/** A column the database doesn't have yet (an older schema): not a failure. */
const UNDEFINED_COLUMN = "42703";

/**
 * Site settings are public and rarely change, so they're cached across requests
 * (admin saves call `revalidateTag(SETTINGS_TAG)`), saving a database round trip per page.
 * A failed read throws, so it is never cached: caching the defaults would switch Premium and accounts off
 * for everyone until the next refresh.
 */
const loadSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    if (!isSupabaseConfigured) return DEFAULTS;
    const supabase = createAnonClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
      global: { fetch: fetchWithTimeout },
    });
    const [{ data, error }, { data: subjects, error: subjectsError }] = await Promise.all([
      // 'payment' (the bank details) is for admins only: see lib/bank.ts.
      supabase.from("site_settings").select("key, value").neq("key", "payment"),
      supabase.from("subjects").select("id, free_chapters"),
    ]);
    if (error) throw new Error(`site settings: ${error.message}`);
    if (subjectsError && subjectsError.code !== UNDEFINED_COLUMN) throw new Error(`subjects: ${subjectsError.message}`);
    const out = structuredClone(DEFAULTS);
    for (const row of data ?? []) {
      if (row.key === "contact") out.contact = { ...out.contact, ...(row.value as object) };
      if (row.key === "announcement") out.announcement = { ...out.announcement, ...(row.value as object) };
      if (row.key === "premium") out.premium = { ...out.premium, ...(row.value as object) };
      if (row.key === "auth") out.auth = { ...out.auth, ...(row.value as object) };
      if (row.key === "panda") out.panda = { ...out.panda, ...(row.value as object) };
    }
    for (const s of (subjects ?? []) as { id: string; free_chapters: number }[]) out.freeChapters[s.id] = s.free_chapters;
    return out;
  },
  ["site-settings-v4"],
  { tags: [SETTINGS_TAG], revalidate: SETTINGS_REVALIDATE_SECONDS },
);

/** The last settings read on this server, used while the database can't be reached. */
let lastGood: SiteSettings | null = null;

export async function getSettings(): Promise<SiteSettings> {
  try {
    lastGood = await loadSettings();
    return lastGood;
  } catch (e) {
    console.error("getSettings failed, using the last good settings", e);
    return lastGood ?? DEFAULTS;
  }
}

export function whatsappLink(settings: SiteSettings, studentCode?: string) {
  const number = settings.contact.whatsapp.replace(/[^\d]/g, "");
  if (!number) return null;
  const text = `${settings.contact.message} ${studentCode ?? ""}`.trim();
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
