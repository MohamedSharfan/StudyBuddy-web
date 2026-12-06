import "server-only";
import { unstable_cache } from "next/cache";
import { createClient as createAnonClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./supabase/env";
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
};

export const SETTINGS_TAG = "site-settings";

const DEFAULTS: SiteSettings = {
  contact: { whatsapp: "", message: "Hi! I would like to unlock a subject on StudyBuddy. My student code is" },
  announcement: { text: "", active: false },
  premium: DEFAULT_PACKAGE,
  freeChapters: {},
  auth: { phone: false },
};

/**
 * Site settings are public and rarely change, so they're cached across requests
 * (admin saves call `revalidateTag(SETTINGS_TAG)`), saving a database round trip per page.
 */
export const getSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    if (!isSupabaseConfigured) return DEFAULTS;
    const supabase = createAnonClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const [{ data }, { data: subjects }] = await Promise.all([
      // 'payment' (the bank details) is for admins only: see lib/bank.ts.
      supabase.from("site_settings").select("key, value").neq("key", "payment"),
      supabase.from("subjects").select("id, free_chapters"),
    ]);
    const out = structuredClone(DEFAULTS);
    for (const row of data ?? []) {
      if (row.key === "contact") out.contact = { ...out.contact, ...(row.value as object) };
      if (row.key === "announcement") out.announcement = { ...out.announcement, ...(row.value as object) };
      if (row.key === "premium") out.premium = { ...out.premium, ...(row.value as object) };
      if (row.key === "auth") out.auth = { ...out.auth, ...(row.value as object) };
    }
    for (const s of (subjects ?? []) as { id: string; free_chapters: number }[]) out.freeChapters[s.id] = s.free_chapters;
    return out;
  },
  ["site-settings-v2"],
  { tags: [SETTINGS_TAG], revalidate: 600 },
);

export function whatsappLink(settings: SiteSettings, studentCode?: string) {
  const number = settings.contact.whatsapp.replace(/[^\d]/g, "");
  if (!number) return null;
  const text = `${settings.contact.message} ${studentCode ?? ""}`.trim();
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
