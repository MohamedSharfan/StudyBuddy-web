"use server";

import { normalizePhone } from "@/lib/premium";
import { MAX_TRIES, checkPin, cleanName, hashPin, isPin, lockMinutes, madeUpEmail, nameKey, phoneVariants, waitText } from "@/lib/pin";
import { createClient } from "@/lib/supabase/server";
import { serviceDb } from "@/lib/supabase/service";

/** What the login form shows after a try. `next` means signed in: the form opens that page. */
export type PinState = { error?: string; next?: string; at?: number };

type Db = NonNullable<ReturnType<typeof serviceDb>>;
type Account = { id: string; pinHash: string | null; failed: number; lockedUntil: Date | null; admin: boolean };

const NOT_READY = "Logging in isn't working right now. Please message our tutor on WhatsApp so we can fix it.";
const fail = (error: string): PinState => ({ error, at: Date.now() });

function safeNext(raw: FormDataEntryValue | null) {
  const next = String(raw ?? "");
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/home";
}

/** The form's fields, checked. */
function read(form: FormData) {
  const rawPhone = String(form.get("phone") ?? "").trim();
  const rawName = String(form.get("name") ?? "").trim();
  const pin = form.get("pin");
  if (!rawName) return { error: "Please type your name." };
  const name = cleanName(rawName);
  if (!name) return { error: "Please type your name with letters only (2 to 60 letters)." };
  if (!rawPhone) return { error: "Please type your mobile number." };
  const phone = normalizePhone(rawPhone);
  if (!phone) return { error: "That mobile number doesn't look right. Type it like 0771234567." };
  if (!isPin(pin)) return { error: "Your PIN is 4 numbers, like 2580." };
  return { name, phone, pin, next: safeNext(form.get("next")) };
}

/** Accounts saved with this mobile number and this name (null when the database can't be read). */
async function accountsFor(db: Db, phone: string, name: string): Promise<Account[] | null> {
  // Also finds the table missing (migration not run yet) before anything is changed.
  const ready = await db.from("phone_logins").select("user_id", { head: true, count: "exact" }).limit(1);
  if (ready.error) {
    console.error("phone_logins can't be read: run migration 20261211000020_phone_pin_login.sql", ready.error.message);
    return null;
  }
  const priv = await db.from("student_private").select("user_id").in("phone", phoneVariants(phone));
  if (priv.error) return null;
  const ids = [...new Set((priv.data ?? []).map((r) => r.user_id as string))];
  if (!ids.length) return [];
  const [profiles, logins, admins] = await Promise.all([
    db.from("profiles").select("id, display_name").in("id", ids),
    db.from("phone_logins").select("user_id, pin_hash, failed_attempts, locked_until").in("user_id", ids),
    db.from("admin_users").select("user_id").in("user_id", ids),
  ]);
  if (profiles.error || logins.error || admins.error) return null;
  const key = nameKey(name);
  const login = new Map((logins.data ?? []).map((l) => [l.user_id as string, l]));
  const admin = new Set((admins.data ?? []).map((a) => a.user_id as string));
  return (profiles.data ?? [])
    .filter((p) => nameKey(String(p.display_name ?? "")) === key)
    .map((p) => {
      const l = login.get(p.id);
      return {
        id: p.id,
        pinHash: (l?.pin_hash as string | null) ?? null,
        failed: (l?.failed_attempts as number | undefined) ?? 0,
        lockedUntil: l?.locked_until ? new Date(l.locked_until as string) : null,
        admin: admin.has(p.id),
      };
    });
}

const savePinRow = (db: Db, userId: string, row: { pin_hash?: string | null; failed_attempts: number; locked_until: string | null }) =>
  db.from("phone_logins").upsert({ user_id: userId, ...row, updated_at: new Date().toISOString() }, { onConflict: "user_id" });

/** Signs the browser in as this account (no email is sent), then says which page to open. */
async function signIn(db: Db, userId: string, next: string): Promise<PinState> {
  const { data: got, error } = await db.auth.admin.getUserById(userId);
  if (error || !got.user) return fail(NOT_READY);
  let email = got.user.email;
  // Accounts made with an SMS code have no email: give them a made-up one (never shown, never sent to).
  if (!email) {
    email = madeUpEmail();
    const { error: e } = await db.auth.admin.updateUserById(userId, { email, email_confirm: true });
    if (e) return fail(NOT_READY);
  }
  const { data: link, error: linkError } = await db.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link?.properties?.hashed_token;
  if (linkError || !tokenHash) {
    console.error("generateLink failed", linkError?.message);
    return fail(NOT_READY);
  }
  const supabase = await createClient();
  if (!supabase) return fail(NOT_READY);
  const { error: verifyError } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (verifyError) {
    console.error("verifyOtp failed", verifyError.message);
    return fail(verifyError.message.toLowerCase().includes("banned") ? "This account is blocked. Please message our tutor on WhatsApp." : NOT_READY);
  }
  const { data: profile } = await db.from("profiles").select("onboarded").eq("id", userId).maybeSingle();
  return { next: profile && !profile.onboarded ? `/onboarding?next=${encodeURIComponent(next)}` : next };
}

/** Checks the PIN against the accounts that have this name and number, and signs in to the one it opens. */
async function logInTo(db: Db, accounts: Account[], pin: string, next: string): Promise<PinState> {
  // Admins have email accounts with more power: they never sign in with a 4-digit PIN.
  const students = accounts.filter((a) => !a.admin);
  if (!students.length) return fail("This is an admin account. Please use the admin sign-in page.");
  const now = Date.now();
  const open = students.filter((a) => !a.lockedUntil || a.lockedUntil.getTime() <= now);
  if (!open.length) {
    const until = new Date(Math.min(...students.map((a) => a.lockedUntil!.getTime())));
    return fail(`Too many wrong PINs. Please wait ${waitText(until, now)} and try again, or ask our tutor on WhatsApp to reset your PIN.`);
  }

  for (const a of open.filter((x) => x.pinHash)) {
    if (await checkPin(pin, a.pinHash)) {
      if (a.failed || a.lockedUntil) await savePinRow(db, a.id, { failed_attempts: 0, locked_until: null });
      return signIn(db, a.id, next);
    }
  }

  // An account without a PIN yet (made before PINs, or an admin reset it): this PIN becomes its PIN.
  const fresh = open.find((a) => !a.pinHash);
  if (fresh) {
    const { error } = await savePinRow(db, fresh.id, { pin_hash: await hashPin(pin), failed_attempts: 0, locked_until: null });
    if (error) return fail(NOT_READY);
    return signIn(db, fresh.id, next);
  }

  // Wrong PIN: count it, and make the account wait after every 5 wrong tries in a row.
  const tries = open.map((a) => ({ id: a.id, failed: a.failed + 1, minutes: lockMinutes(a.failed + 1) }));
  await Promise.all(
    tries.map((t) => savePinRow(db, t.id, { failed_attempts: t.failed, locked_until: t.minutes ? new Date(now + t.minutes * 60_000).toISOString() : null })),
  );
  const stillOpen = tries.filter((t) => !t.minutes);
  if (!stillOpen.length) {
    const wait = new Date(now + Math.min(...tries.map((t) => t.minutes)) * 60_000);
    return fail(`Wrong PIN. Too many wrong tries: please wait ${waitText(wait, now)}, or ask our tutor on WhatsApp to reset your PIN.`);
  }
  const left = Math.min(...stillOpen.map((t) => MAX_TRIES - (t.failed % MAX_TRIES)));
  return fail(left === 1 ? "Wrong PIN. You have 1 more try, then you'll have to wait." : `Wrong PIN. Please try again (${left} tries left).`);
}

/** "Log in": mobile number + name + PIN. */
export async function pinLogin(_: PinState, form: FormData): Promise<PinState> {
  const f = read(form);
  if ("error" in f) return fail(f.error!);
  const db = serviceDb();
  if (!db) {
    console.error("SUPABASE_SERVICE_ROLE_KEY is not set: students can't log in.");
    return fail(NOT_READY);
  }
  const accounts = await accountsFor(db, f.phone, f.name);
  if (!accounts) return fail(NOT_READY);
  if (!accounts.length)
    return fail("We couldn't find an account with this name and mobile number. Check the spelling of your name, or tap “Create account”.");
  return logInTo(db, accounts, f.pin, f.next);
}

/** "Create account": name + mobile number + a new PIN (typed twice). */
export async function pinSignup(_: PinState, form: FormData): Promise<PinState> {
  const f = read(form);
  if ("error" in f) return fail(f.error!);
  if (form.get("pin2") !== f.pin) return fail("The two PINs are not the same. Please type the same 4 numbers twice.");
  const db = serviceDb();
  if (!db) {
    console.error("SUPABASE_SERVICE_ROLE_KEY is not set: students can't create accounts.");
    return fail(NOT_READY);
  }
  const accounts = await accountsFor(db, f.phone, f.name);
  if (!accounts) return fail(NOT_READY);
  if (accounts.some((a) => a.pinHash))
    return fail("You already have an account with this name and mobile number. Tap “Log in” and type your PIN.");
  // An older account (Google or email) saved with this number and name: it gets this PIN and keeps its progress.
  if (accounts.length) return logInTo(db, accounts, f.pin, f.next);

  const { data, error } = await db.auth.admin.createUser({ email: madeUpEmail(), email_confirm: true, user_metadata: { full_name: f.name } });
  if (error || !data.user) {
    console.error("createUser failed", error?.message);
    return fail("We couldn't create your account. Please try again in a minute.");
  }
  const id = data.user.id;
  const [priv, login] = await Promise.all([
    // The sign-up trigger saved the made-up email: keep the number instead.
    db.from("student_private").update({ phone: f.phone, email: null }).eq("user_id", id),
    db.from("phone_logins").insert({ user_id: id, pin_hash: await hashPin(f.pin) }),
  ]);
  if (priv.error || login.error) {
    console.error("new account not saved", priv.error?.message, login.error?.message);
    await db.auth.admin.deleteUser(id);
    return fail(NOT_READY);
  }
  return signIn(db, id, f.next);
}
