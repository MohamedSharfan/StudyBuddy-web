import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Where Google sign-in and the links in our emails (confirm email, reset password) come back to.
 * On a problem it opens the login page with a short code that the page explains in plain words.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/home";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/home";
  const reset = next.startsWith("/reset-password");
  const fail = (why: string) =>
    NextResponse.redirect(`${origin}/login/admin?error=${why}${reset ? "&mode=forgot" : ""}${!reset && next !== "/home" ? `&next=${encodeURIComponent(next)}` : ""}`);

  // Supabase sends problems as ?error=…&error_code=…&error_description=… (e.g. a link that was already used).
  const sbError = `${searchParams.get("error_code") ?? ""} ${searchParams.get("error_description") ?? ""} ${searchParams.get("error") ?? ""}`.toLowerCase();
  if (!code && sbError.trim()) return fail(sbError.includes("expired") || sbError.includes("invalid") ? "link_expired" : "failed");
  // No code: the session or the problem may be after "#", which only the browser sees (the browser keeps it
  // through this redirect).
  if (!code) return NextResponse.redirect(`${origin}/auth/finish?next=${encodeURIComponent(next)}`);

  const supabase = await createClient();
  if (!supabase) return fail("failed");
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    const m = (error?.message ?? "").toLowerCase();
    // The link was opened in another browser than the one that asked for it (e.g. the email app's own browser).
    // An email confirmation still went through: the student only needs to sign in.
    if (m.includes("code verifier") || m.includes("code_verifier")) return fail(reset ? "reset_other_browser" : "confirmed_sign_in");
    return fail(m.includes("expired") || m.includes("invalid") ? "link_expired" : "failed");
  }

  if (reset) return NextResponse.redirect(`${origin}${next}`);
  const { data: profile } = await supabase.from("profiles").select("onboarded").eq("id", data.user.id).maybeSingle();
  const dest = profile && !profile.onboarded ? `/onboarding?next=${encodeURIComponent(next)}` : next;
  return NextResponse.redirect(`${origin}${dest}`);
}
