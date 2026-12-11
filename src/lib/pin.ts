import { randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

/**
 * Accounts made with a mobile number get a made-up email on this address, because Supabase sign-in needs one.
 * Nothing is ever sent to it, and it is never shown: getAuthUser() reads it as "no email".
 */
export const STUDENT_EMAIL_DOMAIN = "students.studybuddy.com.lk";

export const madeUpEmail = () => `${randomUUID()}@${STUDENT_EMAIL_DOMAIN}`;
export const isMadeUpEmail = (email: string | null | undefined) => Boolean(email?.toLowerCase().endsWith(`@${STUDENT_EMAIL_DOMAIN}`));

/** Wrong PINs in a row before the account waits. */
export const MAX_TRIES = 5;

/** "  Mohamed   Sharfan. " and "mohamed sharfan" are the same name when logging in. */
export function nameKey(name: string) {
  return name.normalize("NFC").replace(/[.]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}

/** A name a student can type: letters in any script, spaces, dots, apostrophes and hyphens; 2–60 characters. */
export function cleanName(raw: unknown) {
  const name = String(raw ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
  return /^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,59}$/u.test(name) ? name : null;
}

export const isPin = (raw: unknown): raw is string => typeof raw === "string" && /^\d{4}$/.test(raw);

/** The ways one number may have been saved before numbers were always stored as +94…. */
export function phoneVariants(phone: string) {
  const out = new Set([phone]);
  const m = phone.match(/^\+94(\d{9})$/);
  if (m) {
    out.add(`0${m[1]}`);
    out.add(`94${m[1]}`);
    out.add(`+94 ${m[1].slice(0, 2)} ${m[1].slice(2, 5)} ${m[1].slice(5)}`);
  }
  return [...out];
}

export async function hashPin(pin: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(pin, salt, 32);
  return `s1$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function checkPin(pin: string, stored: string | null | undefined) {
  const [v, salt, hash] = String(stored ?? "").split("$");
  if (v !== "s1" || !salt || !hash) return false;
  const want = Buffer.from(hash, "base64");
  const got = await scrypt(pin, Buffer.from(salt, "base64"), want.length);
  return got.length === want.length && timingSafeEqual(got, want);
}

/** How long to wait after this many wrong PINs in a row (none until every 5th). Longer each time. */
export function lockMinutes(failures: number) {
  if (failures < MAX_TRIES || failures % MAX_TRIES !== 0) return 0;
  if (failures >= 3 * MAX_TRIES) return 24 * 60;
  if (failures >= 2 * MAX_TRIES) return 60;
  return 15;
}

export function waitText(until: Date, now = Date.now()) {
  const min = Math.max(1, Math.ceil((until.getTime() - now) / 60_000));
  if (min >= 120) return `${Math.ceil(min / 60)} hours`;
  return min === 1 ? "1 minute" : `${min} minutes`;
}
