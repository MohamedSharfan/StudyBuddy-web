/** Marking typed Mathematics quiz answers. Client-safe (used by the quiz and by the server when awarding). */

type Markable = { options?: { key: string }[]; answer?: string; answers?: string[]; accepted?: string[]; tolerance?: number };

/** "Rs. 11,000" → "rs11000", "x = 5" → "x=5", "25 cm²" → "25cm2", "−3" → "-3", "3 × 10²³" → "3x1023". */
export function normalizeAnswer(s: string) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[−–—]/g, "-")
    .replace(/[×✕]/g, "x")
    .replace(/\^/g, "")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/\brs\.?/g, "rs")
    .replace(/\s+/g, "")
    .replace(/\.$/, "");
}

/** A plain number ("0.7", "0,7", "-3", "7/10", "x = 4") as a value, else null. */
function numberOf(s: string) {
  const t = normalizeAnswer(s)
    .replace(/^[a-z]=/, "")
    .replace(/^(-?\d+),(\d{1,2}|\d{4,})$/, "$1.$2");
  if (/^-?\d*\.?\d+$/.test(t)) return Number(t);
  const f = t.match(/^(-?\d+)\/(\d+)$/);
  return f && Number(f[2]) !== 0 ? Number(f[1]) / Number(f[2]) : null;
}

/** Self-marked answers (problem solving) are stored as "self:right" / "self:wrong". */
export const SELF_RIGHT = "self:right";
export const SELF_WRONG = "self:wrong";

/** Is this answer right? MCQ: the option key. Typed: matches an accepted answer. Self-marked: what the student said. */
export function isRightAnswer(q: Markable, value: string | undefined) {
  if (!value) return false;
  if (value === SELF_RIGHT) return true;
  if (value === SELF_WRONG) return false;
  if (q.options?.length) return value === q.answer || Boolean(q.answers?.includes(value));
  const typed = normalizeAnswer(value);
  if (!typed) return false;
  const n = numberOf(value);
  const within = Math.max(q.tolerance ?? 0, 0) + 1e-9;
  return (q.accepted ?? []).some((a) => {
    if (normalizeAnswer(a) === typed) return true;
    const m = numberOf(a);
    return n !== null && m !== null && Math.abs(n - m) <= within;
  });
}
