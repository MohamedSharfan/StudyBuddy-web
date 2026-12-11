import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, fetchWithTimeout } from "./env";

/**
 * Service-role client (bypasses row-level security). Server only, and only after the caller has been checked.
 * Null until SUPABASE_SERVICE_ROLE_KEY is set (Vercel → Settings → Environment Variables).
 */
export function serviceDb() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: fetchWithTimeout } });
}
