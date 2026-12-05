"use server";

import { catalog } from "@/lib/catalog";
import { ALL_FREE, DEFAULT_PACKAGE, type PremiumPackage } from "@/lib/premium";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export type PremiumFormState = { error?: string; ok?: boolean; message?: string; duplicate?: boolean; at?: number };

// Admin and student pages are rendered per request, so these actions don't revalidate paths: the form refreshes
// the page itself on success (revalidatePath here could leave the form spinning in some browsers).

async function adminClient() {
  const supabase = await createClient();
  if (!supabase) throw new Error("Not configured");
  const { data } = await supabase.rpc("is_admin");
  if (!data) throw new Error("Admins only");
  return supabase;
}

const day = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
};
const text = (v: FormDataEntryValue | null, max = 500) => String(v ?? "").trim().slice(0, max);

/** Every Premium action on one student: payment status, activate, change expiry, revoke, notes. */
export async function premiumAction(_: PremiumFormState, form: FormData): Promise<PremiumFormState> {
  const op = String(form.get("op") ?? "");
  const user = String(form.get("user") ?? "");
  const note = text(form.get("note"));
  const ref = text(form.get("payment_ref"), 80) || null;
  const allow = form.get("allow_duplicate") === "on";
  try {
    const supabase = await adminClient();
    let res: { error: { message: string } | null } = { error: null };
    let message = "Saved";
    if (op === "payment") {
      const status = String(form.get("status") ?? "");
      res = await supabase.rpc("admin_premium_set_payment", { p_user: user, p_status: status, p_payment_ref: ref, p_allow_duplicate: allow, p_note: note });
      message = "Payment status updated";
    } else if (op === "activate") {
      res = await supabase.rpc("admin_premium_activate", { p_user: user, p_payment_ref: ref, p_expires: day(form.get("expires")), p_allow_duplicate: allow, p_note: note });
      message = "Premium activated. Send the activation message on WhatsApp.";
    } else if (op === "expiry") {
      res = await supabase.rpc("admin_premium_set_expiry", { p_user: user, p_expires: day(form.get("expires")), p_note: note });
      message = "Access date updated";
    } else if (op === "revoke") {
      if (form.get("confirm") !== "on") return { error: "Tick the box to confirm." };
      res = await supabase.rpc("admin_premium_revoke", { p_user: user, p_note: note });
      message = "Premium revoked";
    } else if (op === "note") {
      if (!note) return { error: "Write a note first." };
      res = await supabase.rpc("admin_premium_note", { p_user: user, p_note: note });
      message = "Note saved";
    } else return { error: "Unknown action" };
    if (res.error) {
      const m = res.error.message;
      if (m.startsWith("DUPLICATE_REF:")) return { error: m.replace("DUPLICATE_REF:", "").trim(), duplicate: true };
      return { error: m };
    }
    return { ok: true, message, at: Date.now() };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

/** Moves every active student's access to a new last day (e.g. the exam timetable changed). */
export async function premiumBulkExpiry(_: PremiumFormState, form: FormData): Promise<PremiumFormState> {
  try {
    const supabase = await adminClient();
    const expires = day(form.get("expires"));
    if (!expires) return { error: "Choose a date." };
    if (form.get("confirm") !== "on") return { error: "Tick the box to confirm." };
    const { data, error } = await supabase.rpc("admin_premium_bulk_expiry", { p_expires: expires });
    if (error) return { error: error.message };
    return { ok: true, message: `Updated ${data ?? 0} students`, at: Date.now() };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

/** Admin → Settings → Premium package, with the free chapters per subject. */
export async function savePremiumPackage(_: PremiumFormState, form: FormData): Promise<PremiumFormState> {
  try {
    const supabase = await adminClient();
    const current = (await getSettings()).premium;
    const known = new Set(catalog.subjects.map((s) => s.id));
    const subjects = form.getAll("subjects").map(String).filter((id) => known.has(id));
    const grades = form
      .getAll("grades")
      .map(Number)
      .filter((g) => [10, 11].includes(g));
    const price = Math.round(Number(form.get("price")));
    const pkg: PremiumPackage = {
      ...DEFAULT_PACKAGE,
      ...current,
      enabled: form.get("enabled") === "on",
      available: form.get("available") === "on",
      name: text(form.get("name"), 60) || DEFAULT_PACKAGE.name,
      price,
      description: text(form.get("description"), 160) || DEFAULT_PACKAGE.description,
      subjects,
      grades: grades.length ? grades : [10, 11],
      expires_on: day(form.get("expires_on")),
      promo_start: day(form.get("promo_start")),
      promo_end: day(form.get("promo_end")),
    };
    if (!Number.isFinite(price) || price < 0 || price > 100000) return { error: "Enter a price in rupees." };
    if (pkg.promo_start && pkg.promo_end && pkg.promo_end < pkg.promo_start) return { error: "The offer end date is before its start date." };
    if (pkg.enabled && !pkg.expires_on) return { error: "Set the access expiry date (the end of the exams) before switching Premium on." };
    if (pkg.enabled && subjects.length === 0) return { error: "Choose at least one subject for the package." };

    const settings = await getSettings();

    const now = new Date().toISOString();
    const { error } = await supabase.from("site_settings").upsert([{ key: "premium", value: pkg, updated_at: now }]);
    if (error) return { error: error.message };

    // Free chapters per grade, per subject.
    for (const s of catalog.subjects) {
      const raw = form.get(`free_${s.id}`);
      if (raw === null) continue;
      const free = form.get(`allfree_${s.id}`) === "on" ? ALL_FREE : Math.max(0, Math.min(99, Math.round(Number(raw) || 0)));
      if (settings.freeChapters[s.id] === free) continue;
      const r = await supabase.rpc("admin_set_free_chapters", { p_subject: s.id, p_free: free });
      if (r.error) return { error: r.error.message };
    }

    // The form clears the settings cache and refreshes (useAdminRefresh).
    return { at: Date.now(), ok: true, message: pkg.enabled ? "Saved. Premium is ON." : "Saved. Premium is off: the website stays free." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
