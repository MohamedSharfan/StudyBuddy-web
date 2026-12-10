import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, fetchWithTimeout } from "@/lib/supabase/env";

/**
 * Service-role client for Panda's own tables (panda_chunks, panda_logs). Those tables have row-level security
 * with no student policies, so locked Premium chapters can't be read through them; only the server can.
 * Used only after the caller has been checked (see access.ts).
 */
export function pandaDb() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false }, global: { fetch: fetchWithTimeout } });
}
