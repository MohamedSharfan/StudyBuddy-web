"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUp, Loader2, Mic, RotateCcw, Square, ThumbsDown, ThumbsUp, Volume2, VolumeX, X } from "lucide-react";
import { Panda } from "@/components/ui/Panda";
import { tidyAnswer } from "@/lib/panda/tidy";

type Source = { n: number; type: "notes" | "web"; label: string; title: string; href: string };
type Msg = {
  role: "user" | "assistant";
  content: string;
  id?: string;
  sources?: Source[];
  web?: boolean;
  webError?: string | null;
  feedback?: 1 | -1;
  error?: boolean;
};

const KEY = "sb-panda-chat";
const SPEAK_KEY = "sb-panda-speak";
const SUGGESTIONS = ["ஈமானின் ஆறு அடிப்படைகள் எவை?", "photosynthesis na enna? simple ah sollunga", "Explain Pythagoras' theorem with an example", "Give me 3 quick questions on my chapter"];
const TAMIL = /[஀-௿]/;

/** The chapter open right now (/learn/<subject>/<grade>/<chapter>/…), so Panda can favour it. */
function chapterFromPath(path: string) {
  const m = path.match(/^\/learn\/([a-z0-9-]+)\/(\d+)\/(\d+)/);
  return m ? `${m[1]}-${m[2]}-${m[3].padStart(2, "0")}` : null;
}

/** Text for reading aloud: no Markdown symbols, source numbers or emoji. */
function speakable(md: string) {
  return tidyAnswer(md)
    .replace(/[*_`#>|]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function speak(text: string, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(speakable(text));
  const lang = TAMIL.test(text) ? "ta" : "en";
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find((v) => v.lang.toLowerCase().startsWith(lang === "ta" ? "ta" : "en-in")) ?? voices.find((v) => v.lang.toLowerCase().startsWith(lang));
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? (lang === "ta" ? "ta-IN" : "en-IN");
  u.rate = 1;
  if (onEnd) u.onend = onEnd;
  window.speechSynthesis.speak(u);
  return true;
}

/**
 * AI Panda: a round button with the StudyBuddy panda in the bottom-right corner of every page, opening a chat
 * panel (a bottom sheet on phones, a phone-sized panel on bigger screens). Rendered only for people allowed to
 * use Panda (the server decides; see lib/panda/access.ts).
 */
export function PandaLauncher({ firstName, variant = "app" }: { firstName: string; variant?: "app" | "admin" }) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [rec, setRec] = useState<"idle" | "recording" | "transcribing">("idle");
  const [micError, setMicError] = useState("");
  const pathname = usePathname();
  const chapterId = chapterFromPath(pathname ?? "");
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) || "[]");
      if (Array.isArray(saved)) setMessages(saved.slice(-30));
      setAutoSpeak(localStorage.getItem(SPEAK_KEY) === "1");
    } catch {}
    const url = new URL(window.location.href);
    if (url.searchParams.get("panda") === "1") {
      setOpen(true);
      url.searchParams.delete("panda");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(messages.slice(-30)));
    } catch {}
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, open]);

  const close = useCallback(() => {
    setOpen(false);
    window.speechSynthesis?.cancel();
    setSpeaking(null);
    buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => taRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const update = (i: number, patch: Partial<Msg>) => setMessages((all) => all.map((m, j) => (j === i ? { ...m, ...patch } : m)));

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    window.speechSynthesis?.cancel();
    const history: Msg[] = [...messages.filter((m) => !m.error), { role: "user", content: q }];
    const index = history.length;
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    abort.current = new AbortController();
    let acc = "";
    try {
      const res = await fetch("/api/panda", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })), chapterId }),
        signal: abort.current.signal,
      });
      if (!res.ok || !res.body) {
        update(index, { content: res.status === 404 ? "AI Panda isn't available right now." : (await res.text()) || `Sorry, something went wrong (${res.status}).`, error: true });
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const raw = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (!raw.trim()) continue;
          const ev = JSON.parse(raw);
          if (ev.type === "meta") update(index, { id: ev.id, sources: ev.sources, web: ev.web, webError: ev.webError });
          else if (ev.type === "text") {
            acc += ev.text;
            update(index, { content: acc });
          } else if (ev.type === "error") {
            acc += `${acc ? "\n\n" : ""}${ev.message}`;
            update(index, { content: acc, error: true });
          }
        }
      }
      if (autoSpeak && acc) {
        setSpeaking(index);
        speak(acc, () => setSpeaking(null));
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") update(index, { content: "I couldn't reach the server. Check your connection and try again.", error: true });
    } finally {
      setBusy(false);
      abort.current = null;
      taRef.current?.focus();
    }
  };

  const rate = async (i: number, value: 1 | -1) => {
    const m = messages[i];
    if (!m?.id) return;
    const next = m.feedback === value ? undefined : value;
    update(i, { feedback: next });
    await fetch("/api/panda/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: m.id, value: next ?? 0 }) }).catch(() => {});
  };

  const toggleSpeak = (i: number) => {
    if (speaking === i) {
      window.speechSynthesis?.cancel();
      setSpeaking(null);
      return;
    }
    setSpeaking(i);
    if (!speak(messages[i].content, () => setSpeaking(null))) setSpeaking(null);
  };

  // ── voice input: record, then Groq Whisper turns it into text the student can fix before sending ──
  const startRecording = async () => {
    setMicError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMicError("Voice input isn't supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported(t));
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const parts: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && parts.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (stopTimer.current) clearTimeout(stopTimer.current);
        const blob = new Blob(parts, { type: r.mimeType || "audio/webm" });
        if (blob.size < 1500) {
          setRec("idle");
          setMicError("That was too short. Hold on a little longer.");
          return;
        }
        setRec("transcribing");
        try {
          const form = new FormData();
          form.append("audio", blob, "question");
          if (chapterId) form.append("chapterId", chapterId);
          const res = await fetch("/api/panda/stt", { method: "POST", body: form });
          const json = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
          if (!res.ok || !json.text) setMicError(json.error || "I couldn't hear anything. Please try again.");
          else {
            setInput((cur) => (cur.trim() ? `${cur.trim()} ${json.text}` : json.text!));
            setTimeout(() => taRef.current?.focus(), 30);
          }
        } catch {
          setMicError("I couldn't reach the server. Please try again.");
        } finally {
          setRec("idle");
        }
      };
      recorder.current = r;
      r.start();
      setRec("recording");
      stopTimer.current = setTimeout(() => r.state === "recording" && r.stop(), 90_000);
    } catch {
      setMicError("Please allow the microphone to talk to Panda.");
    }
  };
  const stopRecording = () => recorder.current?.state === "recording" && recorder.current.stop();

  if (!mounted) return null;

  const bottom =
    variant === "app"
      ? "bottom-[calc(9rem+env(safe-area-inset-bottom))] lg:bottom-[5.25rem]"
      : "bottom-[max(1.25rem,env(safe-area-inset-bottom))]";

  return createPortal(
    <>
      {!open && (
        <button
          ref={buttonRef}
          onClick={() => setOpen(true)}
          className={`panda-launcher fixed z-[45] right-[max(1rem,env(safe-area-inset-right))] ${bottom} grid h-12 w-12 sm:h-14 sm:w-14 place-items-center rounded-full border-2 border-neon/60 bg-[var(--bg)] shadow-xl shadow-black/40 transition-transform hover:scale-105 active:scale-95`}
          aria-label="Open AI Panda"
          title="Ask AI Panda"
        >
          <Panda size={42} className="!rounded-full sm:!h-[46px] sm:!w-[46px]" />
          {busy && <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 animate-pulse rounded-full bg-neon ring-2 ring-[var(--bg)]" aria-hidden />}
        </button>
      )}

      {open && (
        <>
          <div className="fixed inset-0 z-[60] bg-black/40 sm:hidden" onClick={close} aria-hidden />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="AI Panda"
            className="panda-panel pop fixed z-[61] flex flex-col overflow-hidden border border-line bg-[var(--bg)] text-white shadow-2xl shadow-black/50
              inset-x-0 bottom-0 h-[88dvh] rounded-t-3xl pb-[env(safe-area-inset-bottom)]
              sm:inset-x-auto sm:right-4 sm:bottom-4 sm:h-[min(680px,calc(100dvh-2rem))] sm:w-[400px] sm:rounded-3xl sm:pb-0"
          >
            <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" aria-hidden />
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <Panda size={38} />
              <div className="min-w-0 flex-1">
                <p className="font-extrabold leading-tight">AI Panda</p>
                <p className="truncate text-xs text-muted">{busy ? "thinking…" : rec === "recording" ? "listening…" : "Answers from your StudyBuddy notes"}</p>
              </div>
              <button
                onClick={() => {
                  const next = !autoSpeak;
                  setAutoSpeak(next);
                  if (!next) window.speechSynthesis?.cancel();
                  try {
                    localStorage.setItem(SPEAK_KEY, next ? "1" : "0");
                  } catch {}
                }}
                className={`grid h-9 w-9 place-items-center rounded-full hover:bg-white/10 ${autoSpeak ? "text-neon" : "text-muted"}`}
                aria-label={autoSpeak ? "Stop reading answers aloud" : "Read answers aloud"}
                aria-pressed={autoSpeak}
                title={autoSpeak ? "Reading answers aloud" : "Read answers aloud"}
              >
                {autoSpeak ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
              {messages.length > 0 && (
                <button
                  onClick={() => {
                    abort.current?.abort();
                    window.speechSynthesis?.cancel();
                    setMessages([]);
                  }}
                  className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-white/10 hover:text-white"
                  aria-label="New chat"
                  title="New chat"
                >
                  <RotateCcw size={16} />
                </button>
              )}
              <button onClick={close} className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-white/10 hover:text-white" aria-label="Close AI Panda">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-3.5 py-4" aria-live="polite">
              {messages.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <Panda size={96} className="mx-auto" />
                  <h2 className="display mt-3 text-xl font-bold">Hi {firstName}! What are we revising?</h2>
                  <p className="mt-1 max-w-[300px] text-sm text-muted">Ask in Tamil, English or Thanglish, by typing or with the mic. I answer from your notes and show where it came from.</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2" lang="ta">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} onClick={() => send(s)} className="chip !py-1.5 text-left hover:!border-neon hover:!text-white">
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-br-md bg-electric px-3.5 py-2 text-[0.95rem]" lang="ta">
                      {m.content}
                    </p>
                  </div>
                ) : (
                  <div key={i} className="flex items-start gap-2">
                    <Panda size={26} className="mt-1 flex-none" />
                    <div className="min-w-0 max-w-[90%] flex-1">
                      <div
                        className={`prose-sb math-text [&_ul]:list-disc [&_ol]:list-decimal rounded-3xl rounded-tl-md border px-3.5 py-2.5 !text-[0.93rem] !leading-[1.75] ${m.error ? "border-red-400/40 bg-red-500/10" : "border-line bg-white/[.05]"}`}
                        lang="ta"
                      >
                        {m.content ? (
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{tidyAnswer(m.content)}</ReactMarkdown>
                        ) : (
                          <span className="flex gap-1 py-1.5" aria-label="Panda is typing">
                            {[0, 1, 2].map((d) => (
                              <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-lilac" style={{ animationDelay: `${d * 0.15}s` }} />
                            ))}
                          </span>
                        )}
                      </div>
                      {m.content && !m.error && <RevisionLinks sources={m.sources} />}
                      {m.content && m.webError && <p className="mt-1 text-[0.7rem] text-muted">🌐 {m.webError}</p>}
                      {m.content && !busy && !m.error && (
                        <div className="mt-1 flex items-center gap-0.5 text-muted">
                          <button onClick={() => toggleSpeak(i)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-white/10 hover:text-white" aria-label={speaking === i ? "Stop reading" : "Read aloud"}>
                            {speaking === i ? <Square size={13} /> : <Volume2 size={14} />}
                          </button>
                          {m.id && (
                            <>
                              <button
                                onClick={() => rate(i, 1)}
                                className={`grid h-7 w-7 place-items-center rounded-full hover:bg-white/10 ${m.feedback === 1 ? "text-neon" : "hover:text-white"}`}
                                aria-label="Helpful"
                                aria-pressed={m.feedback === 1}
                              >
                                <ThumbsUp size={13} />
                              </button>
                              <button
                                onClick={() => rate(i, -1)}
                                className={`grid h-7 w-7 place-items-center rounded-full hover:bg-white/10 ${m.feedback === -1 ? "text-red-300" : "hover:text-white"}`}
                                aria-label="Not helpful"
                                aria-pressed={m.feedback === -1}
                              >
                                <ThumbsDown size={13} />
                              </button>
                            </>
                          )}
                          {m.web && <span className="ml-1 text-[0.7rem]">Not fully in the notes, so I checked the web</span>}
                        </div>
                      )}
                    </div>
                  </div>
                ),
              )}
              <div ref={endRef} />
            </div>

            {micError && <p className="px-4 pb-1 text-xs text-red-300">{micError}</p>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-end gap-2 border-t border-line p-2.5"
            >
              <button
                type="button"
                onClick={rec === "recording" ? stopRecording : startRecording}
                disabled={rec === "transcribing" || busy}
                className={`grid h-11 w-11 flex-none place-items-center rounded-full border ${
                  rec === "recording" ? "animate-pulse border-red-400 bg-red-500/20 text-red-200" : "border-line-strong text-muted hover:border-neon hover:text-white"
                } disabled:opacity-50`}
                aria-label={rec === "recording" ? "Stop recording" : "Ask with your voice"}
                title={rec === "recording" ? "Tap to stop" : "Tap and speak"}
              >
                {rec === "transcribing" ? <Loader2 size={18} className="animate-spin" /> : rec === "recording" ? <Square size={16} /> : <Mic size={18} />}
              </button>
              <textarea
                ref={taRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={1}
                maxLength={2000}
                placeholder={rec === "transcribing" ? "Writing down what you said…" : "Ask Panda anything…"}
                className="input !min-h-[44px] max-h-32 flex-1 resize-none !py-2.5"
                aria-label="Message Panda"
                lang="ta"
              />
              <button className="btn !h-11 !w-11 flex-none !p-0" disabled={busy || !input.trim()} aria-label="Send">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <ArrowUp size={20} />}
              </button>
            </form>
          </div>
        </>
      )}
    </>,
    document.body,
  );
}

/** Where to revise: the StudyBuddy chapters the answer came from, once each, without source numbers. */
function RevisionLinks({ sources }: { sources?: Source[] }) {
  const seen = new Set<string>();
  const notes = (sources ?? []).filter((s) => s.type === "notes" && !seen.has(s.href) && seen.add(s.href)).slice(0, 3);
  if (!notes.length) return null;
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      <span className="text-[0.7rem] font-semibold text-muted">Revise:</span>
      {notes.map((s) => (
        <a
          key={s.href}
          href={s.href}
          className="inline-flex max-w-full items-center gap-1 rounded-full border border-line-strong px-2 py-0.5 text-[0.7rem] font-semibold text-muted hover:border-neon hover:text-white"
          title={s.title}
        >
          📘 <span className="truncate">{s.label}</span>
        </a>
      ))}
    </div>
  );
}
