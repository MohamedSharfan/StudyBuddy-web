"use client";

import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";

/** Says a word or sentence aloud with the phone's own voice (no audio files to download). Hidden when the browser can't speak. */
export function Speak({ text, label }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(typeof window !== "undefined" && "speechSynthesis" in window), []);
  if (!ok) return null;
  return (
    <button
      type="button"
      className="en-speak"
      aria-label={label ?? `Listen: ${text}`}
      title="Listen"
      onClick={() => {
        const synth = window.speechSynthesis;
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "en-GB";
        u.rate = 0.85;
        const voice = synth.getVoices().find((v) => /^en[-_](GB|IN|LK)/i.test(v.lang)) ?? synth.getVoices().find((v) => v.lang.startsWith("en"));
        if (voice) u.voice = voice;
        synth.speak(u);
      }}
    >
      <Volume2 size={16} aria-hidden />
    </button>
  );
}
