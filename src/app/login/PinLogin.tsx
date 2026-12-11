"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn, UserPlus } from "lucide-react";
import { pinLogin, pinSignup, type PinState } from "./actions";

type Mode = "login" | "signup";

/** Four number boxes in one field: phones open the number keypad. */
function PinInput({ id, name, label, hint, show, autoComplete }: { id: string; name: string; label: string; hint?: string; show: boolean; autoComplete: string }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={show ? "text" : "password"}
        inputMode="numeric"
        pattern="[0-9]{4}"
        maxLength={4}
        minLength={4}
        required
        autoComplete={autoComplete}
        placeholder="••••"
        title="4 numbers"
        onInput={(e) => {
          const el = e.currentTarget;
          el.value = el.value.replace(/\D/g, "").slice(0, 4);
        }}
        className="input pin-input"
      />
      {hint && <p className="text-xs text-muted mt-1.5">{hint}</p>}
    </div>
  );
}

export function PinLogin({ next, initialMode = "login", forgotLink }: { next: string; initialMode?: Mode; forgotLink: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [show, setShow] = useState(false);
  // Kept when switching tabs and after a wrong try (React clears a form's other fields after it is sent).
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loginState, loginAction, loggingIn] = useActionState<PinState, FormData>(pinLogin, {});
  const [signupState, signupAction, signingUp] = useActionState<PinState, FormData>(pinSignup, {});
  const state = mode === "login" ? loginState : signupState;
  const busy = loggingIn || signingUp || Boolean(state.next);

  useEffect(() => {
    if (!state.next) return;
    router.replace(state.next);
    router.refresh();
  }, [state.next, router]);

  const tab = (m: Mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => setMode(m)}
      className={`flex-1 rounded-lg py-2.5 text-sm font-semibold ${mode === m ? "bg-electric text-white" : "text-muted hover:text-white"}`}
    >
      {label}
    </button>
  );

  const nameField = (
    <div>
      <label className="label" htmlFor="pin-name">
        Your name
      </label>
      <input id="pin-name" name="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="name" autoCapitalize="words" placeholder="e.g. Fathima Rizna" className="input" />
      {mode === "login" && <p className="text-xs text-muted mt-1.5">The same name you used when you made your account.</p>}
    </div>
  );

  const phoneField = (
    <div>
      <label className="label" htmlFor="pin-phone">
        Mobile number
      </label>
      <input id="pin-phone" name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" required placeholder="07X XXX XXXX" className="input" />
      {mode === "signup" && <p className="text-xs text-muted mt-1.5">A parent&apos;s number is fine. Brothers and sisters can use the same number.</p>}
    </div>
  );

  return (
    <div>
      <div className="flex rounded-xl border border-line p-1 mb-5" role="tablist" aria-label="Log in or create an account">
        {tab("login", "Log in")}
        {tab("signup", "Create account")}
      </div>

      {/* Separate forms, so the browser doesn't mix up the two sets of fields. */}
      <form key={mode} action={mode === "login" ? loginAction : signupAction} className="space-y-3.5">
        <input type="hidden" name="next" value={next} />
        {mode === "login" ? (
          <>
            {phoneField}
            {nameField}
          </>
        ) : (
          <>
            {nameField}
            {phoneField}
          </>
        )}
        {mode === "login" ? (
          <PinInput id="pin" name="pin" label="Your 4-digit PIN" show={show} autoComplete="current-password" />
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <PinInput id="pin" name="pin" label="Make a 4-digit PIN" show={show} autoComplete="new-password" />
            <PinInput id="pin2" name="pin2" label="Type it again" show={show} autoComplete="new-password" />
          </div>
        )}
        <div className="flex items-center justify-between gap-3 -mt-0.5">
          <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-white">
            {show ? <EyeOff size={15} /> : <Eye size={15} />} {show ? "Hide PIN" : "Show PIN"}
          </button>
          {mode === "login" && (
            <a href={forgotLink} target="_blank" rel="noreferrer" className="text-xs font-semibold text-lilac hover:underline">
              Forgot your PIN?
            </a>
          )}
        </div>
        {mode === "signup" && <p className="text-xs text-muted">Remember your PIN: you need it, your name and your number to log in.</p>}

        {state.error && (
          <p key={state.at} role="alert" className="text-sm rounded-xl px-3 py-2 bg-card-2 border border-lilac">
            {state.error}
          </p>
        )}

        <button className="btn w-full" disabled={busy}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : mode === "login" ? <LogIn size={18} /> : <UserPlus size={18} />}
          {mode === "login" ? "Log in" : "Create my account"}
        </button>
      </form>

      {mode === "login" && (
        <p className="text-xs text-muted text-center mt-4">
          New here?{" "}
          <button type="button" onClick={() => setMode("signup")} className="font-semibold text-lilac hover:underline">
            Create a free account
          </button>
        </p>
      )}
    </div>
  );
}
