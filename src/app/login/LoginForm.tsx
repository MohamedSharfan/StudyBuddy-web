"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail, Smartphone } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";
import { PhoneLogin } from "./PhoneLogin";

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** Supabase's messages in plain words. */
function friendly(message: string, mode: "signin" | "signup") {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials"))
    return "Wrong email or password. New to StudyBuddy? Tap \u201cCreate account\u201d above.";
  if (m.includes("email not confirmed")) return "Please confirm your email first: open the link we sent you, then sign in.";
  if (m.includes("already registered") || m.includes("already been registered")) return "This email already has an account. Tap \u201cSign in\u201d above.";
  if (m.includes("password") && m.includes("6")) return "Use a password with at least 6 characters.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many tries. Please wait a minute and try again.";
  return mode === "signin" ? `Couldn't sign in: ${message}` : `Couldn't create the account: ${message}`;
}

export function LoginForm({
  next,
  initialMode = "signin",
  phoneLogin = false,
}: {
  next: string;
  initialMode?: "signin" | "signup";
  /** Admin switched on "Sign in with a mobile number" (needs an SMS provider in Supabase). */
  phoneLogin?: boolean;
}) {
  const router = useRouter();
  const [method, setMethod] = useState<"phone" | "email">(phoneLogin ? "phone" : "email");
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [msg, setMsg] = useState<{ type: "error" | "info"; text: string } | null>(null);

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  const google = async () => {
    const supabase = getBrowserClient();
    if (!supabase) return;
    setBusy("google");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
    if (error) {
      setMsg({ type: "error", text: error.message });
      setBusy(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getBrowserClient();
    if (!supabase) return;
    setBusy("email");
    setMsg(null);
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setMsg({ type: "error", text: friendly(error.message, mode) });
      else {
        router.replace(next);
        router.refresh();
      }
    } else {
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: redirectTo() } });
      if (error) setMsg({ type: "error", text: friendly(error.message, mode) });
      // With "Confirm email" on, Supabase answers an already-used email with a user that has no identities.
      else if (data.user && !data.session && data.user.identities?.length === 0) setMsg({ type: "error", text: friendly("already registered", mode) });
      else if (data.session) {
        router.replace(`/onboarding?next=${encodeURIComponent(next)}`);
        router.refresh();
      } else setMsg({ type: "info", text: "Check your email to confirm your account, then come back and sign in." });
    }
    setBusy(null);
  };

  const tab = (m: "signin" | "signup", label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => {
        setMode(m);
        setMsg(null);
      }}
      className={`flex-1 rounded-lg py-2 text-sm font-semibold ${mode === m ? "bg-electric text-white" : "text-muted hover:text-white"}`}
    >
      {label}
    </button>
  );

  const googleButton = (
    <button onClick={google} disabled={busy !== null} className="btn btn-ghost w-full !bg-white !text-[#1f1f1f] !border-0">
      {busy === "google" ? <Loader2 size={18} className="animate-spin" /> : <GoogleMark />} Continue with Google
    </button>
  );

  const emailForm = (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={6}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {mode === "signup" && <p className="text-xs text-muted mt-1.5">At least 6 characters.</p>}
      </div>
      {msg && (
        <p role={msg.type === "error" ? "alert" : "status"} className={`text-sm rounded-xl px-3 py-2 bg-card-2 border ${msg.type === "error" ? "border-lilac" : "border-gold"}`}>
          {msg.text}
        </p>
      )}
      <button className="btn w-full" disabled={busy !== null}>
        {busy === "email" ? <Loader2 size={18} className="animate-spin" /> : <Mail size={18} />}
        {mode === "signin" ? "Sign in with email" : "Create account with email"}
      </button>
    </form>
  );

  const tabs = (
    <div className="flex rounded-xl border border-line p-1 mb-5" role="tablist" aria-label="Sign in or create an account">
      {tab("signin", "Sign in")}
      {tab("signup", "Create account")}
    </div>
  );

  if (!phoneLogin)
    return (
      <div>
        {tabs}
        {googleButton}
        <div className="flex items-center gap-3 my-5 text-xs text-faint">
          <span className="h-px flex-1 bg-line" /> or use email <span className="h-px flex-1 bg-line" />
        </div>
        {emailForm}
      </div>
    );

  const pick = (m: "phone" | "email", label: string, Icon: typeof Mail) => (
    <button
      type="button"
      role="tab"
      aria-selected={method === m}
      onClick={() => {
        setMethod(m);
        setMsg(null);
      }}
      className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold ${method === m ? "bg-electric text-white" : "text-muted hover:text-white"}`}
    >
      <Icon size={16} /> {label}
    </button>
  );

  return (
    <div>
      <div className="flex rounded-xl border border-line p-1 mb-5" role="tablist" aria-label="Sign in with a mobile number or email">
        {pick("phone", "Mobile number", Smartphone)}
        {pick("email", "Email", Mail)}
      </div>
      {method === "phone" ? (
        <PhoneLogin next={next} />
      ) : (
        <>
          {tabs}
          {emailForm}
        </>
      )}
      <div className="flex items-center gap-3 my-5 text-xs text-faint">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      {googleButton}
    </div>
  );
}
