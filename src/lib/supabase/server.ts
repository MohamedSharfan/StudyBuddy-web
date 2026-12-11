import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isMadeUpEmail } from "@/lib/pin";
import { SUPABASE_ANON_KEY, SUPABASE_URL, fetchWithTimeout, isSupabaseConfigured } from "./env";

export async function createClient() {
  // Reading cookies first also opts every caller into dynamic rendering.
  const cookieStore = await cookies();
  if (!isSupabaseConfigured) return null;
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { fetch: fetchWithTimeout },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component — middleware refreshes the session instead.
        }
      },
    },
  });
}

type Client = NonNullable<Awaited<ReturnType<typeof createClient>>>;

/**
 * Signed-in user id, email and mobile number from the verified JWT. Students who log in with their number and PIN
 * have only a made-up email: that reads as no email. Verification happens locally against the
 * project's cached JWKS, so this is much faster than `auth.getUser()` (an Auth server round trip).
 */
export async function getAuthUser(supabase: Client): Promise<{ id: string; email: string | null; phone: string | null } | null> {
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (!sub) return null;
  const phone = String((data.claims.phone as string | undefined) ?? "").replace(/[^\d]/g, "");
  const email = (data.claims.email as string | undefined) || null;
  return { id: sub, email: isMadeUpEmail(email) ? null : email, phone: phone ? `+${phone}` : null };
}
