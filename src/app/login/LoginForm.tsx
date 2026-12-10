"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Mail, Smartphone } from "lucide-react";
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
  const wait = m.match(/after (\d+) seconds?/);
  if (wait) return Number(wait[1]) > 1 ? `Please wait ${wait[1]} seconds, then try again.` : "Please wait a moment, then try again.";
  if (m.includes("fetch") || m.includes("network")) return "No internet connection? Check it and try again.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled")) return "New accounts can't be created right now. Please try again later.";
  if (m.includes("valid email") || (m.includes("email") && m.includes("invalid"))) return "That email address doesn't look right. Check it and try again.";
  if (m.includes("invalid login credentials"))
    return "Wrong email or password. New to StudyBuddy? Tap \u201cCreate account\u201d above.";
  if (m.includes("email not confirmed")) return "Please confirm your email first: open the link we sent you (check your spam folder too), then sign in.";
  if (m.includes("already registered") || m.includes("already been registered")) return "This email already has an account. Tap \u201cSign in\u201d above.";
  if (m.includes("password") && m.includes("6")) return "Use a password with at least 6 characters.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many tries. Please wait a minute and try again.";
  return mode === "signin" ? `Couldn't sign in: ${message}` : `Couldn't create the account: ${message}`;
}

type Mode = "signin" | "signup" | "forgot";
type Msg = { type: "error" | "info"; text: string; resend?: boolean } | null;

export function LoginForm({
  next,
  initialMode = "signin",
  phoneLogin = false,
}: {
  next: string;
  initialMode?: Mode;
  /** Admin switched on "Sign in with a mobile number" (needs an SMS provider in Supabase). */
  phoneLogin?: boolean;
}) {
  const router = useRouter();
  const [method, setMethod] = useState<"phone" | "email">(phoneLogin ? "phone" : "email");
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"google" | "email" | "resend" | null>(null);
  const [msg, setMsg] = useState<Msg>(null);

  const callback = (to: string) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(to)}`;
  const cleanEmail = () => email.trim().toLowerCase();
  const switchMode = (m: Mode) => {
    setMode(m);
    setMsg(null);
  };

  const google = async () => {
    const supabase = getBrowserClient();
    if (!supabase) return;
    setBusy("google");
    setMsg(null);
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback(next) } });
    if (error) {
      setMsg({ type: "error", text: `Couldn't open Google sign-in: ${error.message}` });
      setBusy(null);
    }
  };

  /** Signed in: new students fill in "About you" first, everyone else goes where they were heading. */
  const goOn = async (userId: string) => {
    const supabase = getBrowserClient();
    const { data: profile } = supabase ? await supabase.from("profiles").select("onboarded").eq("id", userId).maybeSingle() : { data: null };
    router.replace(profile && !profile.onboarded ? `/onboarding?next=${encodeURIComponent(next)}` : next);
    router.refresh();
  };

  const resendConfirmation = async () => {
    const supabase = getBrowserClient();
    if (!supabase || !cleanEmail()) return;
    setBusy("resend");
    const { error } = await supabase.auth.resend({ type: "signup", email: cleanEmail(), options: { emailRedirectTo: callback(next) } });
    setBusy(null);
    setMsg(
      error
        ? { type: "error", text: friendly(error.message, "signup"), resend: true }
        : { type: "info", text: `We sent the confirmation email again to ${cleanEmail()}. Open the link in it, then sign in here. Check your spam folder too.` },
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getBrowserClient();
    if (!supabase) return;
    setBusy("email");
    setMsg(null);

    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail(), { redirectTo: callback("/reset-password") });
      setBusy(null);
      if (error) return setMsg({ type: "error", text: friendly(error.message, "signin") });
      return setMsg({
        type: "info",
        text: `If ${cleanEmail()} has a StudyBuddy account, we've sent it a link to choose a new password. Open it on this phone or computer. Check your spam folder too.`,
      });
    }

    if (mode === "signin") {
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail(), password });
      if (error || !data.user) {
        setBusy(null);
        const notConfirmed = (error?.message ?? "").toLowerCase().includes("email not confirmed");
        return setMsg({ type: "error", text: friendly(error?.message ?? "invalid login credentials", mode), resend: notConfirmed });
      }
      return goOn(data.user.id); // keep the button busy while the next page opens
    }

    const { data, error } = await supabase.auth.signUp({ email: cleanEmail(), password, options: { emailRedirectTo: callback(next) } });
    if (error) {
      setBusy(null);
      return setMsg({ type: "error", text: friendly(error.message, mode) });
    }
    // With "Confirm email" on, Supabase answers an already-used email with a user that has no identities.
    if (data.user && !data.session && data.user.identities?.length === 0) {
      setBusy(null);
      return setMsg({ type: "error", text: friendly("already registered", mode) });
    }
    if (data.session && data.user) return goOn(data.user.id);
    setBusy(null);
    setMsg({
      type: "info",
      text: `Almost done: we sent a confirmation email to ${cleanEmail()}. Open the link in it, then come back and sign in. Check your spam folder too.`,
      resend: true,
    });
  };

  const tab = (m: "signin" | "signup", label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m || (m === "signin" && mode === "forgot")}
      onClick={() => switchMode(m)}
      className={`flex-1 rounded-lg py-2 text-sm font-semibold ${mode === m || (m === "signin" && mode === "forgot") ? "bg-electric text-white" : "text-muted hover:text-white"}`}
    >
      {label}
    </button>
  );

  const googleButton = (
    <button type="button" onClick={google} disabled={busy !== null} className="btn btn-ghost w-full !bg-white !text-[#1f1f1f] !border-0">
      {busy === "google" ? <Loader2 size={18} className="animate-spin" /> : <GoogleMark />} Continue with Google
    </button>
  );

  const note = msg && (
    <div role={msg.type === "error" ? "alert" : "status"} className={`text-sm rounded-xl px-3 py-2 bg-card-2 border ${msg.type === "error" ? "border-lilac" : "border-gold"}`}>
      <p>{msg.text}</p>
      {msg.resend && (
        <button type="button" onClick={resendConfirmation} disabled={busy !== null} className="mt-1.5 font-semibold text-lilac hover:underline disabled:text-faint">
          {busy === "resend" ? "Sending…" : "Send the confirmation email again"}
        </button>
      )}
    </div>
  );

  const emailForm =
    mode === "forgot" ? (
      <form onSubmit={submit} className="space-y-3">
        <div>
          <p className="font-semibold">Forgot your password?</p>
          <p className="text-sm text-muted mt-0.5">Type your email and we&apos;ll send you a link to choose a new one.</p>
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {note}
        <button className="btn w-full" disabled={busy !== null}>
          {busy === "email" ? <Loader2 size={18} className="animate-spin" /> : <Mail size={18} />} Send reset link
        </button>
        <button type="button" onClick={() => switchMode("signin")} className="w-full text-sm font-semibold text-lilac hover:underline">
          Back to sign in
        </button>
      </form>
    ) : (
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label className="label" htmlFor="password">
              Password
            </label>
            {mode === "signin" && (
              <button type="button" onClick={() => switchMode("forgot")} className="text-xs font-semibold text-lilac hover:underline">
                Forgot password?
              </button>
            )}
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              className="input !pr-11"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-lg text-muted hover:text-white"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {mode === "signup" && <p className="text-xs text-muted mt-1.5">At least 6 characters.</p>}
        </div>
        {note}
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
        {mode !== "forgot" && (
          <>
            {googleButton}
            <div className="flex items-center gap-3 my-5 text-xs text-faint">
              <span className="h-px flex-1 bg-line" /> or use email <span className="h-px flex-1 bg-line" />
            </div>
          </>
        )}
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
