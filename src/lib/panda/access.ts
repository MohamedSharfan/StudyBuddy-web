import "server-only";
import { unstable_cache } from "next/cache";
import { catalog, getChapterSummary, parseChapterId, subjectsFor } from "@/lib/catalog";
import { isChapterOpen } from "@/lib/progress";
import { subjectAccess, type Access, type Viewer } from "@/lib/session";
import { SETTINGS_REVALIDATE_SECONDS, SETTINGS_TAG, type SiteSettings } from "@/lib/settings";
import { pandaDb } from "./db";

/** The site_settings key holding the beta students' codes. Only admins and the server can read it (migration 20). */
export const PANDA_BETA_KEY = "panda_beta";

/** Student codes such as "SB-7K3QXM", upper case, without duplicates. */
export function parseStudentCodes(text: string) {
  return [...new Set(text.toUpperCase().match(/SB-[A-Z0-9]{6}/g) ?? [])];
}

/**
 * The beta students' codes, read with the service role (the row is hidden from everyone else) and cached with the
 * site settings, so saving Admin → AI Panda clears it too.
 */
const loadBetaCodes = unstable_cache(
  async (): Promise<string[]> => {
    const db = pandaDb();
    if (!db) return [];
    const { data, error } = await db.from("site_settings").select("value").eq("key", PANDA_BETA_KEY).maybeSingle();
    if (error) throw new Error(`panda beta: ${error.message}`);
    const codes = (data?.value as { codes?: unknown } | null)?.codes;
    return Array.isArray(codes) ? codes.filter((c): c is string => typeof c === "string") : [];
  },
  ["panda-beta-v1"],
  { tags: [SETTINGS_TAG], revalidate: SETTINGS_REVALIDATE_SECONDS },
);

export async function getBetaCodes() {
  try {
    return await loadBetaCodes();
  } catch (e) {
    console.error(e);
    return [];
  }
}

/**
 * Whether this visitor may use AI Panda, from Admin → AI Panda:
 *   'off' nobody · 'admins' admins only · 'beta' admins and the students listed there · 'students' everyone signed in.
 */
export async function canUsePanda(viewer: Viewer | null, settings: SiteSettings) {
  if (!viewer) return false;
  const audience = settings.panda.audience;
  if (audience === "students") return true;
  if (audience === "admins") return viewer.isAdmin;
  if (audience === "beta") {
    if (viewer.isAdmin) return true;
    const code = viewer.profile?.student_code?.toUpperCase();
    return Boolean(code && (await getBetaCodes()).includes(code));
  }
  return false;
}

/**
 * Which chapters this person may read: admins everything; students their own subjects and only the chapters they
 * can open (free, unlocked, their level). Panda only searches and links these.
 */
export async function chapterReader(viewer: Viewer) {
  const subjects = viewer.isAdmin ? catalog.subjects.map((s) => s.id) : subjectsFor(viewer.profile).map((s) => s.id);
  const access = new Map<string, Access>(await Promise.all(subjects.map(async (id) => [id, await subjectAccess(viewer, id)] as const)));
  const canRead = (chapterId: string) => {
    if (viewer.isAdmin) return true;
    const p = parseChapterId(chapterId);
    const s = p && getChapterSummary(p.subjectId, p.grade, p.number);
    const a = p && access.get(p.subjectId);
    return Boolean(s && a && isChapterOpen(s, a));
  };
  return { subjects, canRead };
}
