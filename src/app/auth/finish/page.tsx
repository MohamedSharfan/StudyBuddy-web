"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";

/**
 * Some Supabase email links (e.g. a confirmation email sent again) come back with the session, or the problem,
 * after "#" in the address, which only the browser can see. /auth/callback sends those here to finish.
 */
export default function AuthFinish() {
  const [text, setText] = useState("Signing you in…");

  useEffect(() => {
    const go = (to: string) => window.location.replace(to);
    const params = new URLSearchParams(window.location.search);
    const nextParam = params.get("next") ?? "/home";
    const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/home";
    const reset = next.startsWith("/reset-password");
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const fail = (why: string) => go(`/login/admin?error=${why}${reset ? "&mode=forgot" : ""}`);

    const problem = `${hash.get("error_code") ?? ""} ${hash.get("error_description") ?? ""} ${hash.get("error") ?? ""}`.toLowerCase().trim();
    if (problem) return fail(problem.includes("expired") || problem.includes("invalid") ? "link_expired" : "failed");

    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    const supabase = getBrowserClient();
    if (!access_token || !refresh_token || !supabase) return fail("missing_code");

    void (async () => {
      const { data, error } = await supabase.auth.setSession({ access_token, refresh_token });
      if (error || !data.user) return fail("link_expired");
      if (reset || hash.get("type") === "recovery") return go("/reset-password");
      setText("Opening StudyBuddy…");
      const { data: profile } = await supabase.from("profiles").select("onboarded").eq("id", data.user.id).maybeSingle();
      go(profile && !profile.onboarded ? `/onboarding?next=${encodeURIComponent(next)}` : next);
    })();
  }, []);

  return (
    <div className="min-h-dvh grid place-items-center p-5">
      <p className="flex items-center gap-2 text-muted" role="status">
        <Loader2 size={18} className="animate-spin" /> {text}
      </p>
    </div>
  );
}
