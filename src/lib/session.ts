import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSubject, schoolGrades } from "./catalog";
import { AL_ENABLED } from "./config";
import { DEFAULT_FREE_CHAPTERS, type PurchaseStatus } from "./premium";
import { getSettings } from "./settings";
import { createClient, getAuthUser } from "./supabase/server";

export type Profile = {
  id: string;
  username: string | null;
  display_name: string;
  student_code: string;
  education_level: "O/L" | "A/L";
  stream: string | null;
  grade: number;
  medium: string;
  province: string | null;
  bio: string;
  headline: string;
  avatar_url: string | null;
  onboarded: boolean;
  coins: number;
  streak_days: number;
  current_rank: string;
  lifetime_earned: number;
  last_activity_day: string | null;
  badge_codes: string[];
  created_at: string;
};

export const PROFILE_COLUMNS =
  "id, username, display_name, student_code, education_level, stream, grade, medium, province, bio, headline, avatar_url, onboarded, coins, streak_days, current_rank, lifetime_earned, last_activity_day, badge_codes, created_at";

export type Completion = { item_id: string; kind: string; score_percent: number | null; completed_at: string };

/** A subject the student may open beyond its free chapters (until expires_at; only `grades` when set). */
export type Unlock = { subject_id: string; expires_at: string | null; grades: number[] | null };

export type Viewer = {
  userId: string;
  email: string | null;
  /** The mobile number the student signed in with (+94…), when they used an SMS code. */
  phone: string | null;
  profile: Profile | null;
  isAdmin: boolean;
  /** Subjects unlocked right now (ended unlocks left out). */
  unlocked: string[];
  unlocks: Unlock[];
  completions: Completion[];
  /** The student's Premium purchases, newest first (empty until they ask for Premium). */
  purchases: PurchaseStatus[];
};

type ViewerState = { profile: Profile | null; is_admin: boolean; unlocks: Unlock[]; completions: Completion[]; purchases: PurchaseStatus[] };

/** Until when to skip viewer_state() because the database doesn't have it yet. */
let viewerRpcMissingUntil = 0;

function withoutEndedUnlocks(unlocks: Unlock[]) {
  const now = Date.now();
  return unlocks.filter((u) => !u.expires_at || new Date(u.expires_at).getTime() > now);
}

/** Current signed-in student (or null). Cached for the request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  if (!supabase) return null;
  const user = await getAuthUser(supabase);
  if (!user) return null;

  // One database request for everything (migration 15). Before it runs, the five tables are read one by one below
  // (and this server stops asking for the missing function for a while, so it doesn't cost an extra request).
  const state = Date.now() > viewerRpcMissingUntil ? await supabase.rpc("viewer_state") : null;
  if (state?.error?.code === "PGRST202") viewerRpcMissingUntil = Date.now() + 10 * 60 * 1000;
  if (state && !state.error && state.data) {
    const v = state.data as ViewerState;
    const unlocks = withoutEndedUnlocks(v.unlocks ?? []);
    return {
      userId: user.id,
      email: user.email,
      phone: user.phone,
      profile: v.profile ?? null,
      isAdmin: Boolean(v.is_admin),
      unlocked: unlocks.map((u) => u.subject_id),
      unlocks,
      completions: v.completions ?? [],
      purchases: v.purchases ?? [],
    };
  }

  const [profile, admin, unlockRows, completions, purchases] = await Promise.all([
    supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", user.id).maybeSingle(),
    supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle(),
    supabase.from("subject_unlocks").select("subject_id, expires_at, grades").eq("user_id", user.id),
    supabase.from("study_completions").select("item_id, kind, score_percent, completed_at").eq("user_id", user.id),
    supabase
      .from("premium_purchases")
      .select("reference, package_code, package_name, price, payment_status, access_status, activated_at, expires_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);
  // Before the premium migration, unlocks have no end date.
  let unlocks = (unlockRows.data as Unlock[] | null) ?? [];
  if (unlockRows.error) {
    const legacy = await supabase.from("subject_unlocks").select("subject_id").eq("user_id", user.id);
    unlocks = ((legacy.data ?? []) as { subject_id: string }[]).map((u) => ({ subject_id: u.subject_id, expires_at: null, grades: null }));
  }
  unlocks = withoutEndedUnlocks(unlocks);

  // Until the levels migration is applied, read the profile without the `stream` column.
  let profileRow = profile.data as Profile | null;
  if (profile.error?.message.includes("stream")) {
    const legacy = await supabase.from("profiles").select(PROFILE_COLUMNS.replace("stream, ", "")).eq("id", user.id).maybeSingle();
    profileRow = legacy.data ? ({ ...(legacy.data as object), stream: null } as Profile) : null;
  }

  return {
    userId: user.id,
    email: user.email,
    phone: user.phone,
    profile: profileRow,
    isAdmin: Boolean(admin.data),
    unlocked: unlocks.map((u) => u.subject_id),
    unlocks,
    completions: (completions.data as Completion[] | null) ?? [],
    purchases: (purchases.data as PurchaseStatus[] | null) ?? [],
  };
});

/** Accounts (sign-in, progress, coins, ranks) are on while Premium is on. Admins can always sign in. */
export async function accountsOn() {
  return (await getSettings()).premium.enabled;
}

export async function requireViewer(next = "/home") {
  const [viewer, accounts] = await Promise.all([getViewer(), accountsOn()]);
  if (!accounts && !viewer?.isAdmin) redirect("/");
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (viewer.profile && !viewer.profile.onboarded) redirect(`/onboarding?next=${encodeURIComponent(next)}`);
  return viewer;
}

export async function requireAdmin() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login/admin?next=/admin");
  if (!viewer.isAdmin) redirect("/home");
  return viewer;
}

/** Supabase client for pages that already require sign-in. */
export async function getDb() {
  const supabase = await createClient();
  if (!supabase) redirect("/login");
  return supabase;
}

/**
 * What a visitor may open in a subject: every chapter (`all`), or the first `free` chapters of each grade plus
 * any `grades` unlocked for them. While Premium is off everything is open. Checked on the server for every
 * chapter page; locked chapter content is never loaded or sent.
 */
export type Access = { all: boolean; free: number; grades: number[] | null; premium: boolean };

export async function subjectAccess(viewer: Viewer | null, subjectId: string): Promise<Access> {
  const settings = await getSettings();
  if (!settings.premium.enabled) return { all: true, free: Infinity, grades: null, premium: false };
  const free = settings.freeChapters[subjectId] ?? DEFAULT_FREE_CHAPTERS;
  if (viewer?.isAdmin) return { all: true, free, grades: null, premium: true };
  const unlock = viewer?.unlocks.find((u) => u.subject_id === subjectId);
  // Premium unlocks list the grades they cover ([10, 11]); one that covers every grade of the subject opens all of it.
  const grades = getSubject(subjectId) ? schoolGrades(getSubject(subjectId)!) : [];
  const every = Boolean(unlock?.grades && grades.length && grades.every((g) => unlock.grades!.includes(g)));
  return { all: Boolean(unlock && (!unlock.grades || every)), free, grades: unlock?.grades ?? null, premium: true };
}

export function completionSet(viewer: Viewer | null) {
  return new Set((viewer?.completions ?? []).map((c) => `${c.item_id}:${c.kind}`));
}

/** O/L students see O/L subjects, A/L students see their stream's subjects. Guests and admins see everything. */
export function canSeeSubject(viewer: Viewer | null, subject: { level: string; streams?: string[] }) {
  const p = viewer?.profile;
  if (!p || viewer.isAdmin) return true;
  // While A/L is off, A/L students use the O/L lessons.
  if (!AL_ENABLED) return subject.level === "O/L";
  if (subject.level !== p.education_level) return false;
  return !subject.streams?.length || (p.stream !== null && subject.streams.includes(p.stream));
}
