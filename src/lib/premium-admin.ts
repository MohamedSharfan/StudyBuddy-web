import "server-only";
import { lastDay } from "./premium";

/** Badge tones and labels for the admin Premium pages. */
export const PAYMENT_TONE = { unpaid: "neutral", pending: "warning", verified: "success", rejected: "danger" } as const;
export const ACCESS_TONE = { free: "neutral", active: "success", expired: "neutral", revoked: "danger" } as const;

/** The access end time as an <input type="date"> value (the last day). */
export function lastDayInput(expiresAt: string | null | undefined) {
  if (!expiresAt) return null;
  return new Date(new Date(expiresAt).getTime() - 1000 + 5.5 * 3600e3).toISOString().slice(0, 10);
}

const ACTIONS: Record<string, string> = {
  created: "Asked for Premium",
  whatsapp: "Opened the WhatsApp step",
  payment: "Payment status changed",
  activate: "Premium activated",
  extend: "Access extended",
  expiry: "Access date changed",
  revoke: "Premium revoked",
  note: "Note",
};

/** One audit-log line in words. */
export function describeEvent(action: string, d: Record<string, unknown> | null) {
  const x = d ?? {};
  const bits: string[] = [];
  if (action === "payment") bits.push(`${x.from ?? "?"} → ${x.to ?? "?"}`);
  if (action === "activate" && x.expires_on) bits.push(`until ${lastDay(new Date(new Date(`${x.expires_on}T00:00:00+05:30`).getTime() + 864e5).toISOString())}`);
  if ((action === "extend" || action === "expiry") && x.to) bits.push(`${x.from ? `${lastDay(String(x.from))} → ` : ""}${lastDay(String(x.to))}${x.bulk ? " (all students)" : ""}`);
  if (x.payment_reference) bits.push(`ref ${x.payment_reference}`);
  if (x.duplicate_allowed) bits.push("used reference allowed");
  if (x.reference && action === "created") bits.push(String(x.reference));
  if (x.created_by_admin) bits.push("by an admin");
  return { title: ACTIONS[action] ?? action, detail: bits.join(" · "), note: typeof x.note === "string" ? x.note : "" };
}
