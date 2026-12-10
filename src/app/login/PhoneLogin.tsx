"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquareText, Smartphone } from "lucide-react";
import { normalizePhone, prettyPhone } from "@/lib/premium";
import { getBrowserClient } from "@/lib/supabase/client";

const RESEND_AFTER = 60;

/** Supabase's phone sign-in messages in plain words. */
function friendly(message: string) {
  const m = message.toLowerCase();
  const secs = m.match(/after (\d+) seconds?/);
  if (secs) return `Please wait ${secs[1]} seconds, then ask for a new code.`;
  if (m.includes("rate limit") || m.includes("too many")) return "Too many tries. Please wait a minute and try again.";
  if (m.includes("provider") || m.includes("sms") || m.includes("phone signups are disabled") || m.includes("not enabled"))
    return "Signing in with a mobile number isn't ready yet. Please use Google or email for now.";
  if (m.includes("expired") || m.includes("invalid") || m.includes("token")) return "That code is wrong or has expired. Check the SMS, or send a new code.";
  return `Couldn't sign in: ${message}`;
}

/**
 * Sign in or create an account with a mobile number: Supabase sends a 6-digit code by SMS.
 * The same steps work for new and existing students (Supabase creates the account on the first code).
 */
export function PhoneLogin({ next }: { next: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"number" | "code">("number");
  const [raw, setRaw] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "error" | "info"; text: string } | null>(null);
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async (to: string) => {
    const supabase = getBrowserClient();
    if (!supabase) return;
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.signInWithOtp({ phone: to, options: { channel: "sms" } });
    setBusy(false);
    if (error) return setMsg({ type: "error", text: friendly(error.message) });
    setPhone(to);
    setCode("");
    setStep("code");
    setWait(RESEND_AFTER);
    setMsg({ type: "info", text: `We sent a 6-digit code to ${prettyPhone(to)}.` });
    setTimeout(() => codeRef.current?.focus(), 50);
  };

  const submitNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const to = normalizePhone(raw);
    if (!to) return setMsg({ type: "error", text: "That mobile number looks wrong. Use 07X XXX XXXX." });
    void send(to);
  };

  const verify = async (token: string) => {
    const supabase = getBrowserClient();
    if (!supabase || busy) return;
    setBusy(true);
    setMsg(null);
    const { data, error } = await supabase.auth.verifyOtp({ phone, token, type: "sms" });
    if (error || !data.user) {
      setBusy(false);
      return setMsg({ type: "error", text: friendly(error?.message ?? "invalid") });
    }
    // New students fill in their grade, medium and name first.
    const { data: profile } = await supabase.from("profiles").select("onboarded").eq("id", data.user.id).maybeSingle();
    router.replace(profile?.onboarded ? next : `/onboarding?next=${encodeURIComponent(next)}`);
    router.refresh();
  };

  const note = msg && (
    <p role={msg.type === "error" ? "alert" : "status"} className={`text-sm rounded-xl px-3 py-2 bg-card-2 border ${msg.type === "error" ? "border-lilac" : "border-gold"}`}>
      {msg.text}
    </p>
  );

  if (step === "number")
    return (
      <form onSubmit={submitNumber} className="space-y-3">
        <div>
          <label className="label" htmlFor="phone-login">
            Mobile number
          </label>
          <input
            id="phone-login"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            placeholder="07X XXX XXXX"
            className="input"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
          />
          <p className="text-xs text-muted mt-1.5">We&apos;ll send you a 6-digit code by SMS. Works for new and existing accounts, no email needed.</p>
        </div>
        {note}
        <button className="btn btn-gold w-full" disabled={busy}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Smartphone size={18} />} Send code
        </button>
      </form>
    );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === 6) void verify(code);
      }}
      className="space-y-3"
    >
      <div>
        <label className="label" htmlFor="otp">
          6-digit code
        </label>
        <input
          ref={codeRef}
          id="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          placeholder="••••••"
          className="input text-center text-2xl tracking-[0.5em] font-bold"
          value={code}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "").slice(0, 6);
            setCode(v);
            if (v.length === 6) void verify(v);
          }}
        />
      </div>
      {note}
      <button className="btn btn-gold w-full" disabled={busy || code.length !== 6}>
        {busy ? <Loader2 size={18} className="animate-spin" /> : <MessageSquareText size={18} />} Continue
      </button>
      <div className="flex items-center justify-between gap-3 text-sm">
        <button
          type="button"
          className="text-lilac font-semibold hover:underline"
          onClick={() => {
            setStep("number");
            setMsg(null);
          }}
        >
          Change number
        </button>
        <button type="button" className="text-lilac font-semibold hover:underline disabled:text-faint disabled:no-underline" disabled={wait > 0 || busy} onClick={() => void send(phone)}>
          {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
        </button>
      </div>
    </form>
  );
}
