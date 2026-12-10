"use server";

import { catalog } from "@/lib/catalog";
import { ALL_FREE, DEFAULT_PACKAGE, type PremiumPackage } from "@/lib/premium";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export type PremiumFormState = { error?: string; ok?: boolean; message?: string; at?: number };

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

/** Every Premium action on one student: unlock, change the last day, lock again, notes. */
export async function premiumAction(_: PremiumFormState, form: FormData): Promise<PremiumFormState> {
  const op = String(form.get("op") ?? "");
  const user = String(form.get("user") ?? "");
  const note = text(form.get("note"));
  try {
    const supabase = await adminClient();
    let res: { error: { message: string } | null } = { error: null };
    let message = "Saved";
    if (op === "activate") {
      res = await supabase.rpc("admin_premium_activate", { p_user: user, p_payment_ref: null, p_expires: day(form.get("expires")), p_allow_duplicate: true, p_note: note });
      message = "Premium unlocked. Let the student know on WhatsApp.";
    } else if (op === "expiry") {
      res = await supabase.rpc("admin_premium_set_expiry", { p_user: user, p_expires: day(form.get("expires")), p_note: note });
      message = "Access date updated";
    } else if (op === "revoke") {
      if (form.get("confirm") !== "on") return { error: "Tick the box to confirm." };
      res = await supabase.rpc("admin_premium_revoke", { p_user: user, p_note: note });
      message = "Premium chapters locked again";
    } else if (op === "note") {
      if (!note) return { error: "Write a note first." };
      res = await supabase.rpc("admin_premium_note", { p_user: user, p_note: note });
      message = "Note saved";
    } else return { error: "Unknown action" };
    if (res.error) return { error: res.error.message };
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
    const { error } = await supabase.from("site_settings").upsert([
      { key: "premium", value: pkg, updated_at: now },
      { key: "auth", value: { ...settings.auth, phone: form.get("phone_login") === "on" }, updated_at: now },
    ]);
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

/** Bank details for the payment message (Admin → Settings). Only admins can read them back. */
export async function saveBankDetails(_: PremiumFormState, form: FormData): Promise<PremiumFormState> {
  try {
    const supabase = await adminClient();
    const value = {
      bank: text(form.get("bank"), 80),
      account_name: text(form.get("account_name"), 80),
      account_number: text(form.get("account_number"), 40),
      branch: text(form.get("branch"), 80),
    };
    const filled = [value.bank, value.account_name, value.account_number].filter(Boolean).length;
    if (filled > 0 && filled < 3) return { error: "Fill in the bank, the account name and the account number (the branch is optional)." };
    const { error } = await supabase.from("site_settings").upsert({ key: "payment", value, updated_at: new Date().toISOString() });
    if (error) return { error: error.message };
    return { ok: true, message: filled ? "Bank details saved" : "Bank details removed", at: Date.now() };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
