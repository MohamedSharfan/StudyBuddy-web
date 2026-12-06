"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseChapterId } from "@/lib/catalog";
import { loadChapter } from "@/lib/content";
import { isRightAnswer } from "@/lib/maths-check";
import { PROVINCES, type CompletionKind } from "@/lib/gamification";
import { getStream, gradesFor, isLevel } from "@/lib/levels";
import { AL_ENABLED } from "@/lib/config";
import { normalizePhone } from "@/lib/premium";
import { createClient, getAuthUser } from "@/lib/supabase/server";

export type AwardResult = {
  ok: boolean;
  error?: string;
  needsLogin?: boolean;
  passed?: boolean;
  already?: boolean;
  coinsAwarded?: number;
  coins?: number;
  rank?: string;
  streak?: number;
  newBadges?: string[];
  score?: number;
  correct?: number;
  total?: number;
};

/**
 * Records a completed activity and awards coins.
 * Quiz / past-paper scores are computed here from the server copy of the answers.
 */
export async function awardActivity(kind: CompletionKind, itemId: string, answers?: Record<number, string>): Promise<AwardResult> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Sign-in is not configured yet." };
  const user = await getAuthUser(supabase);
  if (!user) return { ok: false, needsLogin: true };

  const parsed = parseChapterId(itemId);
  if (!parsed) return { ok: false, error: "Unknown chapter" };

  let score: number | null = null;
  let correct = 0;
  let total = 0;
  if (kind === "quiz" || kind === "pastpaper") {
    const chapter = await loadChapter(parsed.subjectId, parsed.grade, parsed.number);
    if (!chapter) return { ok: false, error: "Unknown chapter" };
    if (chapter.maths?.paperMcq?.length && kind === "pastpaper") {
      // Science: Paper I practice, marked by the question's place in the chapter's MCQ list.
      const list = chapter.maths.paperMcq;
      total = list.length;
      correct = list.filter((q, i) => isRightAnswer(q, answers?.[i])).length;
    } else if (chapter.maths && kind === "quiz") {
      // Mathematics: answers are keyed by the question's place in the chapter's full quiz (one pathway's questions).
      const marked = Object.entries(answers ?? {}).filter(([i]) => chapter.maths!.quiz[Number(i)]);
      total = Math.max(marked.length, Math.min(...Object.values(chapter.maths.quizOrder).map((o) => o.length)));
      correct = marked.filter(([i, v]) => isRightAnswer(chapter.maths!.quiz[Number(i)], v)).length;
    } else {
      const questions = kind === "quiz" ? chapter.quiz : chapter.pastPapers.mcq;
      total = questions.length;
      correct = questions.reduce((n, q, i) => n + (answers?.[i] === q.answer ? 1 : 0), 0);
    }
    score = total ? Math.round((correct / total) * 100) : 0;
  }

  const { data, error } = await supabase.rpc("award_activity", { p_kind: kind, p_item: itemId, p_score: score });
  if (error) return { ok: false, error: error.message.includes("locked") ? "This chapter is locked." : error.message };

  const r = data as {
    passed: boolean;
    already?: boolean;
    coins_awarded: number;
    coins?: number;
    rank?: string;
    streak?: number;
    new_badges?: string[];
  };
  revalidatePath("/", "layout");
  return {
    ok: true,
    passed: r.passed,
    already: r.already,
    coinsAwarded: r.coins_awarded,
    coins: r.coins,
    rank: r.rank,
    streak: r.streak,
    newBadges: r.new_badges ?? [],
    score: score ?? undefined,
    correct,
    total,
  };
}

// ─────────── profile ───────────

function cleanUsername(v: FormDataEntryValue | null) {
  return String(v ?? "")
    .trim()
    .toLowerCase()
    .replace(/^@/, "");
}

export type FormState = { error?: string; ok?: boolean; message?: string; at?: number };

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  if (!supabase) return { error: "Not configured" };
  const user = await getAuthUser(supabase);
  if (!user) return { error: "Please sign in again." };

  const autoUsername = form.get("auto_username") === "1";
  let username = cleanUsername(form.get("username"));
  const displayName = String(form.get("display_name") ?? "").trim();
  // Only O/L is open for now: every student is O/L, whatever the form sends.
  const level = AL_ENABLED ? form.get("education_level") : "O/L";
  const stream = level === "A/L" ? String(form.get("stream") ?? "") : null;
  const grade = Number(form.get("grade") ?? 0);
  const province = String(form.get("province") ?? "");
  const medium = String(form.get("medium") ?? "Tamil");
  const bio = String(form.get("bio") ?? "").trim();
  const headline = String(form.get("headline") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const next = String(form.get("next") ?? "");

  if (!displayName) return { error: "Please enter your name." };
  // Usernames are only chosen while public profiles are on; otherwise one is made from the name.
  const makeUsername = () =>
    `${
      displayName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 12) || "student"
    }${Math.floor(1000 + Math.random() * 9000)}`;
  if (autoUsername && !/^[a-z0-9_]{3,20}$/.test(username)) username = makeUsername();
  if (!/^[a-z0-9_]{3,20}$/.test(username)) return { error: "Username: 3–20 letters, numbers or _" };
  if (!isLevel(level)) return { error: "Choose O/L or A/L." };
  if (level === "A/L" && !getStream(stream)) return { error: "Choose your A/L stream." };
  if (!gradesFor(level).includes(grade)) return { error: "Choose your grade." };
  if (province && !PROVINCES.includes(province as (typeof PROVINCES)[number])) return { error: "Choose a province." };
  const mobile = normalizePhone(phone);
  if (!phone) return { error: "Please enter a mobile number (a parent's number is fine)." };
  if (!mobile) return { error: "That mobile number looks wrong. Use 07X XXX XXXX, or +country code for a number outside Sri Lanka." };

  const update = () =>
    supabase
      .from("profiles")
      .update({
        username,
        display_name: displayName.slice(0, 60),
        education_level: level,
        stream,
        grade,
        province: province || null,
        medium,
        // Headline and bio are only on the form while public profiles are on: keep what's there otherwise.
        ...(form.has("bio") ? { bio: bio.slice(0, 280) } : {}),
        ...(form.has("headline") ? { headline: headline.slice(0, 80) } : {}),
        onboarded: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);
  let { error } = await update();
  // A made-up username can clash with someone else's: try a few others.
  for (let i = 0; autoUsername && error?.code === "23505" && i < 5; i++) {
    username = makeUsername();
    ({ error } = await update());
  }
  if (error) {
    if (error.code === "23505") return { error: "That username is taken — try another." };
    if (error.message.includes("stream")) return { error: "Please ask the admin to run the latest database update (levels and streams)." };
    return { error: error.message };
  }
  await supabase.from("student_private").update({ phone: mobile }).eq("user_id", user.id);

  revalidatePath("/", "layout");
  if (next) redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/home");
  return { ok: true, message: "Profile saved" };
}

// ─────────── connections ───────────

export async function connect(targetId: string) {
  const supabase = await createClient();
  if (!supabase) return;
  const user = await getAuthUser(supabase);
  if (!user || user.id === targetId) return;
  // If they already asked us, accept instead.
  const { data: incoming } = await supabase
    .from("student_connections")
    .select("status")
    .eq("from_user_id", targetId)
    .eq("to_user_id", user.id)
    .maybeSingle();
  if (incoming) {
    await supabase.from("student_connections").update({ status: "accepted" }).eq("from_user_id", targetId).eq("to_user_id", user.id);
  } else {
    await supabase.from("student_connections").insert({ from_user_id: user.id, to_user_id: targetId, status: "pending" });
  }
  revalidatePath("/", "layout");
}

export async function disconnect(targetId: string) {
  const supabase = await createClient();
  if (!supabase) return;
  const user = await getAuthUser(supabase);
  if (!user) return;
  await supabase.from("student_connections").delete().eq("from_user_id", user.id).eq("to_user_id", targetId);
  await supabase.from("student_connections").delete().eq("from_user_id", targetId).eq("to_user_id", user.id);
  revalidatePath("/", "layout");
}

// ─────────── admin ───────────
// These don't revalidate: revalidating from an admin server action could leave the button spinning. The admin
// components refresh the page themselves (components/admin/useAdminRefresh.ts).

async function adminClient() {
  const supabase = await createClient();
  if (!supabase) throw new Error("Not configured");
  const { data } = await supabase.rpc("is_admin");
  if (!data) throw new Error("Admins only");
  return supabase;
}

export async function adminSetUnlock(userId: string, subjectId: string, unlock: boolean, note = "") {
  const supabase = await adminClient();
  const { error } = await supabase.rpc("admin_set_unlock", { p_user: userId, p_subject: subjectId, p_unlock: unlock, p_note: note });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function adminResolveRequest(id: number, status: "done" | "dismissed") {
  const supabase = await adminClient();
  const { error } = await supabase.from("unlock_requests").update({ status, resolved_at: new Date().toISOString() }).eq("id", id);
  if (error) return { error: error.message };
  return { ok: true };
}

export async function adminAddAdmin(_: FormState, form: FormData): Promise<FormState> {
  try {
    const supabase = await adminClient();
    const { error } = await supabase.rpc("admin_add_admin", { p_email: String(form.get("email") ?? "") });
    if (error) return { error: error.message };
    return { ok: true, message: "Admin added", at: Date.now() };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function adminRemoveAdmin(userId: string) {
  const supabase = await adminClient();
  const { error } = await supabase.rpc("admin_remove_admin", { p_user: userId });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function adminSaveSettings(_: FormState, form: FormData): Promise<FormState> {
  try {
    const supabase = await adminClient();
    const whatsappRaw = String(form.get("whatsapp") ?? "").trim();
    const whatsapp = whatsappRaw ? normalizePhone(whatsappRaw)?.replace(/^\+/, "") : "";
    if (whatsapp === undefined) return { error: "The WhatsApp number looks wrong. Use 07X XXX XXXX, or + and the country code." };
    const message = String(form.get("message") ?? "").slice(0, 300);
    const announcement = String(form.get("announcement") ?? "").slice(0, 200);
    const active = form.get("announcement_active") === "on";
    const { error } = await supabase.from("site_settings").upsert([
      { key: "contact", value: { whatsapp, message }, updated_at: new Date().toISOString() },
      { key: "announcement", value: { text: announcement, active }, updated_at: new Date().toISOString() },
    ]);
    if (error) return { error: error.message };
    return { ok: true, message: "Settings saved", at: Date.now() };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
