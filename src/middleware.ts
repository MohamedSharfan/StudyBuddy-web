import { combineChunks, createServerClient, stringFromBase64URL } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Refresh the sign-in this long before it runs out (pages check it again themselves). */
const REFRESH_MARGIN_MS = 5 * 60 * 1000;

/**
 * When the signed-in student's access token runs out, read straight from their Supabase cookie (no check of the
 * signature: this only decides whether to refresh it; every page still verifies the token itself). Null when
 * there is no session or it can't be read: then the full refresh runs, as before.
 */
async function tokenExpiresAt(request: NextRequest): Promise<number | null> {
  try {
    const key = request.cookies
      .getAll()
      .map((c) => c.name.replace(/\.\d+$/, ""))
      .find((name) => /^sb-.+-auth-token$/.test(name));
    if (!key) return null;
    const raw = await combineChunks(key, (name) => request.cookies.get(name)?.value);
    if (!raw) return null;
    const session = JSON.parse(raw.startsWith("base64-") ? stringFromBase64URL(raw.slice(7)) : raw) as { access_token?: string };
    const payload = session.access_token?.split(".")[1];
    if (!payload) return null;
    const exp = (JSON.parse(stringFromBase64URL(payload)) as { exp?: number }).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // Account pages lead back to the start screen while accounts are off: requireViewer() checks the Premium switch.

  let response = NextResponse.next({ request });
  if (!url || !key) return response;
  // Visitors without a Supabase session cookie have nothing to refresh.
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return response;
  // Most requests come while the token is still good for a while: nothing to do (this runs before every page,
  // so skipping the Supabase client here saves server time on almost every request).
  const expiresAt = await tokenExpiresAt(request);
  if (expiresAt !== null && expiresAt - Date.now() > REFRESH_MARGIN_MS) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Refreshes an expired token, then verifies it locally against the cached JWKS (no Auth round trip).
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|studybuddy-logo.jpg|apple-touch-icon.png|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2?)$).*)"],
};
