/**
 * StudyBuddy Premium: the package, its wording, the WhatsApp message and mobile-number checks.
 * Safe to import from client and server code (no secrets here).
 */
import { TEACHER_PHONE } from "./config";

export type PremiumPackage = {
  /** Website-wide switch: off = everything free and accounts hidden (the free launch). */
  enabled: boolean;
  /** Identifies this offer; a future annual package gets a new code. */
  code: string;
  name: string;
  /** LKR */
  price: number;
  /** Subject ids (one per medium) that the package unlocks. */
  subjects: string[];
  grades: number[];
  /** Last day of access (YYYY-MM-DD), the end of the exams. Access ends at midnight Sri Lanka time. */
  expires_on: string | null;
  promo_start: string | null;
  promo_end: string | null;
  /** Can students ask for it now? */
  available: boolean;
  description: string;
};

export const DEFAULT_PACKAGE: PremiumPackage = {
  enabled: false,
  code: "premium-2026",
  name: "StudyBuddy Premium",
  price: 500,
  subjects: ["history-ol", "history-ol-en", "maths-ol", "maths-ol-en", "science-ol", "science-ol-en", "tamil-ol", "english-ol"],
  grades: [10, 11],
  expires_on: null,
  promo_start: null,
  promo_end: null,
  available: true,
  description: "Learn smarter. Revise better. Prepare with confidence.",
};

/** Free chapters per grade when a subject has no setting yet. */
export const DEFAULT_FREE_CHAPTERS = 3;
/** Stored as the free chapter count for a subject that is completely free (Islam). */
export const ALL_FREE = 999;

const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); // Asia/Colombo

/** Can a student ask for the package right now? */
export function offerOpen(pkg: PremiumPackage) {
  const d = today();
  return pkg.enabled && pkg.available && (!pkg.promo_start || d >= pkg.promo_start) && (!pkg.promo_end || d <= pkg.promo_end);
}

export const rupees = (n: number) => `Rs. ${n.toLocaleString("en-LK")}`;

/** "31 March 2027" */
export function longDate(day: string | null | undefined) {
  if (!day) return null;
  const d = new Date(`${day.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Colombo" });
}

/** An access end time (midnight after the last day) as the last day: "31 March 2027". */
export function lastDay(expiresAt: string | null | undefined) {
  if (!expiresAt) return null;
  const t = new Date(new Date(expiresAt).getTime() - 1000 + 5.5 * 3600e3);
  return longDate(t.toISOString().slice(0, 10));
}

export type PurchaseStatus = {
  reference: string;
  package_code: string;
  package_name: string;
  price: number;
  payment_status: "unpaid" | "pending" | "verified" | "rejected";
  access_status: "free" | "active" | "revoked";
  activated_at: string | null;
  expires_at: string | null;
};

/** What the student's Premium looks like now: none, waiting for payment, active, ended or revoked. */
export function premiumState(p: PurchaseStatus | null | undefined): "none" | "waiting" | "active" | "expired" | "revoked" {
  if (!p) return "none";
  if (p.access_status === "revoked") return "revoked";
  if (p.access_status === "active") return p.expires_at && new Date(p.expires_at).getTime() <= Date.now() ? "expired" : "active";
  return "waiting";
}

/**
 * The Premium button for a student without active Premium (sidebar, profile). Always about Premium, so it
 * isn't mixed up with "Ask a tutor" (subject doubts): "Premium status" once the payment is in, else "Unlock Premium".
 */
export function premiumButtonLabel(p: PurchaseStatus | null | undefined) {
  return premiumState(p) === "waiting" && (p?.payment_status === "pending" || p?.payment_status === "verified") ? "Premium status" : "Unlock Premium";
}

export const PAYMENT_LABEL: Record<string, string> = { unpaid: "Unpaid", pending: "Pending verification", verified: "Verified", rejected: "Rejected" };
export const ACCESS_LABEL: Record<string, string> = { free: "Free", active: "Active", expired: "Expired", revoked: "Revoked" };

/** The official WhatsApp number (Admin → Settings), or the tutor's number. Digits only. */
export function whatsappNumber(configured: string | null | undefined) {
  return (configured || TEACHER_PHONE).replace(/[^\d]/g, "");
}

/**
 * The message a student sends to ask for Premium. Their details are filled in for them, so the tutor can find
 * their account in Admin → Premium by name, mobile number or email: no codes to copy.
 */
export function premiumMessage(pkg: Pick<PremiumPackage, "name" | "price">, s: { name: string; phone: string; email?: string | null }) {
  return [
    "Hi StudyBuddy! 👋",
    "",
    `I would like to unlock ${pkg.name} (${rupees(pkg.price)}).`,
    "",
    `Name: ${s.name}`,
    `Mobile: ${s.phone}`,
    ...(s.email ? [`Email: ${s.email}`] : []),
    "",
    "Please send me the payment details. Thank you!",
  ].join("\n");
}

export const waLink = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

/**
 * A mobile number as +94XXXXXXXXX (Sri Lanka: 07X XXX XXXX, 7X XXX XXXX, 94…, +94…) or another country's
 * number given with + and its country code. null when it doesn't look like a phone number.
 */
export function normalizePhone(raw: string | null | undefined): string | null {
  const s = String(raw ?? "").trim();
  if (!/^[+\d\s()-]{7,24}$/.test(s)) return null;
  let digits = s.replace(/\D/g, "");
  if (/^0\d{9}$/.test(digits)) digits = `94${digits.slice(1)}`;
  else if (/^7\d{8}$/.test(digits)) digits = `94${digits}`;
  else if (/^0094\d{9}$/.test(digits)) digits = digits.slice(2);
  if (/^94\d{9}$/.test(digits)) return `+${digits}`;
  if (s.startsWith("+") && /^\d{8,15}$/.test(digits) && !digits.startsWith("94")) return `+${digits}`;
  return null;
}

/** "+94 77 123 4567" */
export function prettyPhone(p: string | null | undefined) {
  if (!p) return "";
  const m = p.match(/^\+94(\d{2})(\d{3})(\d{4})$/);
  return m ? `+94 ${m[1]} ${m[2]} ${m[3]}` : p;
}

/** Where students pay. Saved in Admin → Settings and only ever shown to admins (never on a student page). */
export type BankDetails = { bank: string; account_name: string; account_number: string; branch: string };

export const EMPTY_BANK: BankDetails = { bank: "", account_name: "", account_number: "", branch: "" };

export function hasBankDetails(b: BankDetails | null | undefined): b is BankDetails {
  return Boolean(b && b.bank && b.account_name && b.account_number);
}

/** The two WhatsApp Business replies the admin sends. The bank details come from Admin → Settings. */
export function paymentReply(pkg: PremiumPackage, subjectsLine: string, bank?: BankDetails | null) {
  const until = longDate(pkg.expires_on) ?? "[Expiry Date]";
  const b = hasBankDetails(bank) ? bank : null;
  const bankLines = b
    ? [`Bank: *${b.bank}*`, "", `Account Name: *${b.account_name}*`, "", `Account Number: *${b.account_number}*`, "", ...(b.branch ? [`Branch: ${b.branch}`, ""] : [])]
    : ["Bank: [Bank Name]", "", "Account Name: [Account Holder Name]", "", "Account Number: [Account Number]", "", "Branch: [Branch, if applicable]", ""];
  return [
    "Welcome to StudyBuddy! 💜",
    "",
    `Unlock ${subjectsLine} for just ${rupees(pkg.price)}!`,
    "",
    `You will receive complete access to Grade 10 & 11 learning materials until ${until}.`,
    "",
    "*Payment Details*",
    "",
    ...bankLines,
    `Amount: ${rupees(pkg.price)}`,
    "",
    "After completing the payment, please send us your payment receipt.",
    "",
    `Once your payment is verified, we will activate ${pkg.name} on your registered account.`,
    "",
    "Happy Learning! 📚",
    "",
    "Team StudyBuddy",
  ].join("\n");
}

export function activationReply(pkg: Pick<PremiumPackage, "name">, subjectsLine: string, until: string | null, site: string) {
  return [
    "Congratulations! 🎉",
    "",
    `Your ${pkg.name} account has been successfully activated.`,
    "",
    `You now have full access to ${subjectsLine} until ${until ?? "[Expiry Date]"}.`,
    "",
    `Visit ${site} and start learning.`,
    "",
    "Best wishes for your exams! 💜",
    "",
    "Team StudyBuddy",
  ].join("\n");
}
