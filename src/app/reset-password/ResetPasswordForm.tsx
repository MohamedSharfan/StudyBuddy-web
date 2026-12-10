"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "error" | "info"; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return setMsg({ type: "error", text: "Use a password with at least 6 characters." });
    if (password !== again) return setMsg({ type: "error", text: "The two passwords don't match. Type them again." });
    const supabase = getBrowserClient();
    if (!supabase) return;
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setBusy(false);
      const m = error.message.toLowerCase();
      return setMsg({
        type: "error",
        text: m.includes("different from the old")
          ? "That's your old password. Choose a different one."
          : m.includes("session")
            ? "This link has expired. Ask for a new one on the sign-in page."
            : `Couldn't change the password: ${error.message}`,
      });
    }
    setMsg({ type: "info", text: "Password changed. Opening StudyBuddy…" });
    router.replace("/home");
    router.refresh();
  };

  const input = (id: string, label: string, value: string, set: (v: string) => void) => (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type={show ? "text" : "password"}
        required
        minLength={6}
        autoComplete="new-password"
        className="input"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-3">
      {input("new-password", "New password", password, setPassword)}
      {input("new-password-again", "Type it again", again, setAgain)}
      <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} className="inline-flex items-center gap-1.5 text-sm font-semibold text-lilac hover:underline">
        {show ? <EyeOff size={15} /> : <Eye size={15} />} {show ? "Hide passwords" : "Show passwords"}
      </button>
      {msg && (
        <p role={msg.type === "error" ? "alert" : "status"} className={`text-sm rounded-xl px-3 py-2 bg-card-2 border ${msg.type === "error" ? "border-lilac" : "border-gold"}`}>
          {msg.text}
        </p>
      )}
      <button className="btn btn-gold w-full" disabled={busy}>
        {busy ? <Loader2 size={18} className="animate-spin" /> : <KeyRound size={18} />} Save new password
      </button>
    </form>
  );
}
