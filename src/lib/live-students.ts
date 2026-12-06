import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { LiveData, LivePremium, LiveStudent } from "./analytics";
import { getSettings } from "./settings";

/** Same rule as admin_live_visitors(): tab open and seen in the last 75 seconds. */
const LIVE_MS = 75_000;

type SessionRow = Pick<
  LiveStudent,
  "started_at" | "last_seen_at" | "current_path" | "page_count" | "device" | "browser" | "os" | "city" | "country"
> & { id: string; user_id: string };

/**
 * Adds the signed-in students' names and details to the Realtime data when the database doesn't
 * (migration 20261206000010_live_students.sql not run yet). Reads the tables directly: the admin's
 * own access (RLS) allows it. When the migration has run, the data already has them and is returned as is.
 */
export async function withLiveStudents(supabase: SupabaseClient, data: LiveData | null): Promise<LiveData | null> {
  if (!data || Array.isArray(data.students)) return data;

  const since = new Date(Date.now() - LIVE_MS).toISOString();
  const { data: rows, error } = await supabase
    .from("site_sessions")
    .select("id, user_id, started_at, last_seen_at, current_path, page_count, device, browser, os, city, country")
    .eq("is_open", true)
    .gt("last_seen_at", since)
    .not("user_id", "is", null)
    .order("last_seen_at", { ascending: false })
    .limit(500);
  if (error) return data;
  const sessions = (rows ?? []) as SessionRow[];
  const ids = [...new Set(sessions.map((s) => s.user_id))];

  const emptyStudents = (): LiveData => ({ ...data, students: [], signed_in_online: 0, premium_online: 0 });
  if (ids.length === 0) return emptyStudents();

  const code = (await getSettings()).premium.code;
  const [{ data: profiles }, { data: privates }, { data: purchases }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, avatar_url, grade, medium, student_code").in("id", ids),
    supabase.from("student_private").select("user_id, email, phone").in("user_id", ids),
    // Missing (error) until the Premium migration runs: then everyone counts as free.
    supabase.from("premium_purchases").select("user_id, access_status, expires_at").eq("package_code", code).in("user_id", ids),
  ]);

  type Profile = { id: string; display_name: string | null; avatar_url: string | null; grade: number | null; medium: string | null; student_code: string | null };
  type Private = { user_id: string; email: string | null; phone: string | null };
  type Purchase = { user_id: string; access_status: string; expires_at: string | null };
  const prof = new Map(((profiles ?? []) as Profile[]).map((p) => [p.id, p]));
  const priv = new Map(((privates ?? []) as Private[]).map((p) => [p.user_id, p]));
  const buy = new Map(((purchases ?? []) as Purchase[]).map((p) => [p.user_id, p]));

  const premiumOf = (id: string): LivePremium => {
    const p = buy.get(id);
    if (!p) return "free";
    if (p.access_status === "active" && p.expires_at && new Date(p.expires_at).getTime() <= Date.now()) return "expired";
    if (p.access_status === "free") return "requested";
    return p.access_status as LivePremium;
  };

  // One row per student, from their newest tab (rows are newest first).
  const seen = new Set<string>();
  const students: LiveStudent[] = [];
  for (const s of sessions) {
    if (seen.has(s.user_id)) continue;
    seen.add(s.user_id);
    const p = prof.get(s.user_id);
    const pv = priv.get(s.user_id);
    const buyRow = buy.get(s.user_id);
    students.push({
      user_id: s.user_id,
      session_id: s.id,
      started_at: s.started_at,
      last_seen_at: s.last_seen_at,
      current_path: s.current_path,
      page_count: s.page_count,
      device: s.device,
      browser: s.browser,
      os: s.os,
      city: s.city,
      country: s.country,
      name: p?.display_name || "Student",
      avatar_url: p?.avatar_url ?? null,
      grade: p?.grade ?? null,
      student_medium: p?.medium ?? null,
      student_code: p?.student_code ?? null,
      email: pv?.email ?? null,
      phone: pv?.phone ?? null,
      premium: premiumOf(s.user_id),
      premium_until: buyRow?.expires_at ?? null,
    });
  }
  students.sort((a, b) => a.started_at.localeCompare(b.started_at));

  const userOfSession = new Map(sessions.map((s) => [s.id, s.user_id]));
  return {
    ...data,
    students,
    signed_in_online: students.length,
    premium_online: students.filter((s) => s.premium === "active").length,
    sessions: data.sessions.map((s) => {
      const uid = s.user_id ?? userOfSession.get(s.id);
      if (!uid) return s;
      const st = students.find((x) => x.user_id === uid);
      return { ...s, user_id: uid, name: st?.name ?? prof.get(uid)?.display_name ?? null, avatar_url: st?.avatar_url ?? null, grade: st?.grade ?? null, phone: st?.phone ?? null, premium: premiumOf(uid) };
    }),
  };
}
