import "server-only";
import type { pandaDb } from "./db";

type Db = NonNullable<ReturnType<typeof pandaDb>>;

/** Questions a student may ask in an hour (admins have no limit). Stops one person using up the free AI quota in a burst. */
export const HOURLY_LIMIT = Number(process.env.PANDA_HOURLY_LIMIT) || 40;

/** Sri Lanka is UTC+5:30 all year (no daylight saving), so "today" starts at midnight there. */
const COLOMBO_OFFSET_MS = 5.5 * 3_600_000;

/** When today began in Sri Lanka, as a UTC time. */
export function startOfDayColombo(now = Date.now()) {
  const local = now + COLOMBO_OFFSET_MS;
  return new Date(local - (local % 86_400_000) - COLOMBO_OFFSET_MS);
}

/**
 * Today's AI answers across the whole site (every user, admins included). Reused answers and off-topic replies
 * make no AI call and are logged with no provider, so they aren't counted.
 */
export async function siteAnswersToday(db: Db) {
  const { count, error } = await db
    .from("panda_logs")
    .select("id", { count: "exact", head: true })
    .gte("created_at", startOfDayColombo().toISOString())
    .not("provider", "is", null);
  return error ? null : (count ?? 0);
}

async function userQuestionsSince(db: Db, userId: string, since: Date) {
  const { count, error } = await db
    .from("panda_logs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since.toISOString());
  return error ? 0 : (count ?? 0);
}

export type LimitCheck = { blocked: string | null; remainingToday: number | null };

/**
 * Whether a student may ask another question now. Three limits, counted from panda_logs (no extra service):
 *   - the hourly limit per student (PANDA_HOURLY_LIMIT),
 *   - the daily limit per student (Admin → AI Panda; 0 means no limit),
 *   - the site-wide daily limit on AI answers, so the free AI quota isn't used up before the day ends (0 means no limit).
 * Days start at midnight Sri Lanka time. Admins are never blocked. `remainingToday` is the student's questions
 * left after this one (null when there is no daily limit).
 */
export async function checkLimits(
  db: Db | null,
  viewer: { userId: string; isAdmin: boolean },
  limits: { studentDailyLimit: number; siteDailyLimit: number },
): Promise<LimitCheck> {
  if (viewer.isAdmin || !db) return { blocked: null, remainingToday: null };
  const today = startOfDayColombo();
  const [hour, day, site] = await Promise.all([
    userQuestionsSince(db, viewer.userId, new Date(Date.now() - 3_600_000)),
    limits.studentDailyLimit > 0 ? userQuestionsSince(db, viewer.userId, today) : Promise.resolve(0),
    limits.siteDailyLimit > 0 ? siteAnswersToday(db) : Promise.resolve(0),
  ]);

  if (limits.studentDailyLimit > 0 && day >= limits.studentDailyLimit)
    return {
      blocked: `You've asked Panda ${limits.studentDailyLimit} questions today, which is today's limit. Revise what you've learnt, and Panda will be ready for more questions after midnight. 🐼\n\nஇன்றைய கேள்விகள் முடிந்துவிட்டன. நள்ளிரவுக்குப் பிறகு மீண்டும் கேளுங்கள்!`,
      remainingToday: 0,
    };
  if (limits.siteDailyLimit > 0 && (site ?? 0) >= limits.siteDailyLimit)
    return {
      blocked: `Panda is resting 🐼 So many students asked questions today that Panda's free AI limit for today is used up. Please come back after midnight.\n\nபாண்டா இன்று ஓய்வெடுக்கிறது. நள்ளிரவுக்குப் பிறகு மீண்டும் கேளுங்கள்!`,
      remainingToday: null,
    };
  if (hour >= HOURLY_LIMIT)
    return {
      blocked: `You've asked Panda ${HOURLY_LIMIT} questions in the last hour. Take a short break and try again a little later. 🐼`,
      remainingToday: null,
    };
  return { blocked: null, remainingToday: limits.studentDailyLimit > 0 ? Math.max(0, limits.studentDailyLimit - day - 1) : null };
}
