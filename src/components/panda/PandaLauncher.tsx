"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUp, Camera, Check, Copy, Loader2, Maximize2, Mic, Minimize2, RefreshCw, Square, SquarePen, ThumbsDown, ThumbsUp, Volume2, VolumeX, X } from "lucide-react";
import { PandaAvatar } from "@/components/panda/PandaAvatar";
import { tidyAnswer } from "@/lib/panda/tidy";

type Source = { n: number; type: "notes" | "web" | "locked"; label: string; title: string; href: string };
type Msg = {
  role: "user" | "assistant";
  content: string;
  id?: string;
  sources?: Source[];
  web?: boolean;
  webError?: string | null;
  feedback?: 1 | -1;
  error?: boolean;
  /** What Panda is doing before the answer starts (from the server's "status" lines). Not saved. */
  status?: Stage;
  /** Questions this student has left today, sent when only a few are left. */
  remaining?: number | null;
  /** A hint and the first step of a sum, not the full working (the student can ask for it). */
  hint?: boolean;
};

/** A lesson where the student missed more of Panda's quiz questions than they got right (from /api/panda/progress). */
type WeakTopic = { chapter_id: string; label: string; title: string; href: string; lang: "ta" | "en"; wrong: number; right: number };

const quizAgain = (t: WeakTopic) =>
  t.lang === "ta" ? `${t.label} "${t.title}" பாடத்தில் எனக்கு வினாடி வினா நடத்துங்கள்` : `Quiz me on ${t.label} "${t.title}"`;

type Stage = "read" | "notes" | "check" | "web" | "write";
const STAGE_TEXT: Record<Stage, string> = {
  read: "Reading your question…",
  notes: "Looking in your notes…",
  check: "Checking the notes…",
  web: "Searching the web…",
  write: "Writing the answer…",
};

const KEY = "sb-panda-chat";
const SPEAK_KEY = "sb-panda-speak";
const SUGGESTIONS = [
  { icon: "🕌", text: "ஈமானின் ஆறு அடிப்படைகள் எவை?" },
  { icon: "🌿", text: "photosynthesis na enna? simple ah sollunga" },
  { icon: "📐", text: "Explain Pythagoras' theorem with an example" },
  { icon: "📝", text: "Give me 3 quick questions on my chapter" },
];
const TAMIL = /[஀-௿]/;

/** Starter questions when Panda is opened on a lesson page. The server tells Panda which lesson "this chapter" is. */
const CHAPTER_STARTERS = {
  en: [
    { icon: "📖", text: "Explain the main ideas of this chapter" },
    { icon: "🎯", text: "Quiz me on this chapter" },
    { icon: "📝", text: "Give me past-paper questions from this chapter" },
    { icon: "🔑", text: "What are the key terms I must know in this chapter?" },
  ],
  ta: [
    { icon: "📖", text: "இந்த அத்தியாயத்தின் முக்கிய கருத்துகளை விளக்குங்கள்" },
    { icon: "🎯", text: "இந்த அத்தியாயத்தில் எனக்கு வினாடி வினா நடத்துங்கள்" },
    { icon: "📝", text: "இந்த அத்தியாயத்திலிருந்து கடந்தகால வினாக்களைத் தாருங்கள்" },
    { icon: "🔑", text: "இந்த அத்தியாயத்தில் நான் அறிய வேண்டிய முக்கிய சொற்கள் எவை?" },
  ],
};

/** One-tap follow-ups under Panda's latest answer, in the language the student is using. */
const FOLLOW_UPS = {
  en: { full: "Show me the full working", simpler: "Explain it more simply", example: "Give me an example", quiz: "Quiz me on this", other: "தமிழில் விளக்குங்கள்" },
  ta: { full: "முழு விடையையும் படிமுறைகளுடன் காட்டுங்கள்", simpler: "இன்னும் எளிமையாக விளக்குங்கள்", example: "ஒரு உதாரணம் தாருங்கள்", quiz: "இதில் எனக்கு வினாடி வினா நடத்துங்கள்", other: "Explain in English" },
};

/** English-medium subjects' ids end in "-en"; the others are taught in Tamil. */
const chapterLang = (chapterId: string) => (/-en-\d+-\d+$/.test(chapterId) ? "en" : "ta");

/** A photo made smaller (longest side 1600 px, JPEG) so it uploads quickly on mobile data and stays well under the
 *  server's size limit. Text stays readable at that size. */
async function shrinkPhoto(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("unreadable"));
      el.src = url;
    });
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("unreadable"))), "image/jpeg", 0.85));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Phones get the chat full screen, with the on-screen keyboard to think about. */
const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;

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
 * AI Panda: a round button with the AI Panda mascot in the bottom-right corner of every page, opening a chat in the
 * style of ChatGPT (full screen on phones; a panel on bigger screens that can be widened). Rendered only for people allowed to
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
  /** Reading a photo of a question. */
  const [reading, setReading] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);
  /** Topics to revise, loaded when the chat opens empty. */
  const [weak, setWeak] = useState<WeakTopic[]>([]);
  const [wide, setWide] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  /** On phones: the part of the screen not covered by the keyboard (null: use the full screen). */
  const [view, setView] = useState<{ height: number; top: number; keyboard: boolean } | null>(null);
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
      sessionStorage.setItem(KEY, JSON.stringify(messages.slice(-30).map((m) => ({ ...m, status: undefined }))));
    } catch {}
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, open]);

  // Topics to revise: fetched each time Panda opens on an empty chat (a quiz in the last chat may have changed them).
  const empty = messages.length === 0;
  useEffect(() => {
    if (!open || !empty) return;
    let live = true;
    fetch("/api/panda/progress")
      .then((r) => (r.ok ? r.json() : { weak: [] }))
      .then((j: { weak?: WeakTopic[] }) => live && setWeak(Array.isArray(j.weak) ? j.weak : []))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [open, empty]);

  const close = useCallback(() => {
    setOpen(false);
    window.speechSynthesis?.cancel();
    setSpeaking(null);
    buttonRef.current?.focus();
  }, []);

  // Phones: while the chat is open the page behind can't scroll, and the chat is sized to the part of the screen the
  // keyboard leaves free (iOS and Android don't shrink the page for the keyboard, they slide it up, which showed the
  // page underneath).
  useEffect(() => {
    if (!open || !isPhone()) return;
    const y = window.scrollY;
    const body = document.body.style;
    const html = document.documentElement.style;
    const before = { position: body.position, top: body.top, width: body.width, overflow: body.overflow, htmlOverflow: html.overflow };
    body.position = "fixed";
    body.top = `-${y}px`;
    body.width = "100%";
    body.overflow = "hidden";
    html.overflow = "hidden";
    const vv = window.visualViewport;
    let lastHeight = 0;
    const fit = () => {
      if (!vv) return;
      const height = Math.round(vv.height);
      const keyboard = height < window.innerHeight - 120;
      setView({ height, top: Math.round(vv.offsetTop), keyboard });
      // the keyboard came up: keep the newest message in sight
      if (height < lastHeight) requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: "end" }));
      lastHeight = height;
    };
    fit();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    return () => {
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
      body.position = before.position;
      body.top = before.top;
      body.width = before.width;
      body.overflow = before.overflow;
      html.overflow = before.htmlOverflow;
      window.scrollTo(0, y);
      setView(null);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // on phones the keyboard would cover the welcome screen, so it only comes up when they tap the box
    if (!isPhone()) setTimeout(() => taRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  // the message box grows with what's typed, up to about six lines
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 168)}px`;
  }, [input, open]);

  const update = (i: number, patch: Partial<Msg>) => setMessages((all) => all.map((m, j) => (j === i ? { ...m, ...patch } : m)));

  /** `full`: the student asked for the full working of a sum Panda gave a hint for. */
  const send = async (text: string, base: Msg[] = messages, fresh = false, full = false) => {
    const q = text.trim();
    if (!q || busy) return;
    // on phones, put the keyboard away so the answer can be read
    if (isPhone()) taRef.current?.blur();
    window.speechSynthesis?.cancel();
    setSpeaking(null);
    const history: Msg[] = [...base.filter((m) => !m.error), { role: "user", content: q }];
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
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })), chapterId, fresh, full }),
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
          if (ev.type === "status") {
            if (ev.stage in STAGE_TEXT) update(index, { status: ev.stage });
          } else if (ev.type === "meta") update(index, { id: ev.id, sources: ev.sources, web: ev.web, webError: ev.webError, remaining: ev.remaining ?? null, hint: ev.hint === true });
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
      else if (!acc) update(index, { content: "You stopped this answer.", error: true });
    } finally {
      setBusy(false);
      abort.current = null;
      if (!isPhone()) taRef.current?.focus();
    }
  };

  /** Stop the answer that is being written (like ChatGPT's stop button); what's written so far stays. */
  const stop = () => abort.current?.abort();

  /** A fresh conversation. */
  const newChat = () => {
    abort.current?.abort();
    window.speechSynthesis?.cancel();
    setSpeaking(null);
    setMessages([]);
    setInput("");
    setMicError("");
    if (!isPhone()) setTimeout(() => taRef.current?.focus(), 30);
  };

  /** Ask the last question again for a new answer. */
  const tryAgain = () => {
    const last = messages.map((m) => m.role).lastIndexOf("user");
    if (last < 0) return;
    send(messages[last].content, messages.slice(0, last), true);
  };

  const copy = async (i: number) => {
    try {
      await navigator.clipboard.writeText(tidyAnswer(messages[i].content));
      setCopied(i);
      setTimeout(() => setCopied((c) => (c === i ? null : c)), 1500);
    } catch {}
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
  /** Photo of a question: Panda reads it into the message box, so the student can check it before sending. */
  const readPhoto = async (file: File | undefined) => {
    if (!file) return;
    setMicError("");
    setReading(true);
    try {
      const form = new FormData();
      form.append("image", await shrinkPhoto(file), "question.jpg");
      const res = await fetch("/api/panda/photo", { method: "POST", body: form });
      const json = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!res.ok || !json.text) setMicError(json.error || "I couldn't read that photo. Please try again.");
      else {
        setInput((cur) => (cur.trim() ? `${cur.trim()}\n${json.text}` : json.text!));
        setTimeout(() => taRef.current?.focus(), 30);
      }
    } catch (e) {
      setMicError((e as Error).message === "unreadable" ? "That file isn't a photo I can open. Try a JPG or PNG." : "I couldn't reach the server. Please try again.");
    } finally {
      setReading(false);
      if (photoRef.current) photoRef.current.value = "";
    }
  };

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
  const lastAssistant = messages.map((m) => m.role).lastIndexOf("assistant");
  const lastQuestion = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const status = rec === "recording" ? "Listening…" : rec === "transcribing" ? "Writing down what you said…" : busy ? "Thinking…" : "Online";

  return createPortal(
    <>
      {!open && (
        <button
          ref={buttonRef}
          onClick={() => setOpen(true)}
          className={`panda-launcher fixed z-[45] right-[max(1rem,env(safe-area-inset-right))] ${bottom} grid h-14 w-14 sm:h-16 sm:w-16 place-items-center rounded-full shadow-xl shadow-black/50 ring-2 ring-neon/40 transition-transform hover:scale-105 active:scale-95`}
          aria-label="Open AI Panda"
          title="Ask AI Panda"
        >
          <PandaAvatar size={64} className="!h-full !w-full" />
          {busy && <span className="absolute right-0 top-0 h-3.5 w-3.5 animate-pulse rounded-full bg-emerald-400 ring-2 ring-[var(--bg)]" aria-hidden />}
        </button>
      )}

      {open && (
        <>
          <div className="fixed inset-0 z-[60] hidden bg-black/30 sm:block" onClick={close} aria-hidden />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="AI Panda"
            style={view ? { top: view.top, bottom: "auto", height: view.height } : undefined}
            className={`panda-panel pop fixed z-[61] flex flex-col overflow-hidden overscroll-none bg-[var(--bg)] text-white
              inset-0 h-[100dvh] pt-[env(safe-area-inset-top)] ${view?.keyboard ? "pb-0" : "pb-[env(safe-area-inset-bottom)]"}
              sm:inset-auto sm:right-4 sm:bottom-4 sm:rounded-3xl sm:border sm:border-line sm:pt-0 sm:pb-0 sm:shadow-2xl sm:shadow-black/60
              ${wide ? "sm:h-[calc(100dvh-2rem)] sm:w-[min(880px,calc(100vw-2rem))]" : "sm:h-[min(720px,calc(100dvh-2rem))] sm:w-[440px]"}`}
          >
            {/* header, like ChatGPT: who you're talking to on the left, New chat on the right */}
            <div className="flex items-center gap-2.5 border-b border-line/70 px-3 py-2.5">
              <PandaAvatar size={36} className={busy ? "panda-orb" : ""} />
              <div className="min-w-0 flex-1">
                <p className="font-extrabold leading-tight">AI Panda</p>
                <p className="flex items-center gap-1.5 truncate text-xs text-muted">
                  {!busy && rec === "idle" && <span className="h-1.5 w-1.5 flex-none rounded-full bg-emerald-400" aria-hidden />}
                  <span className="truncate">{status}</span>
                </p>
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
                className={`grid h-9 w-9 flex-none place-items-center rounded-full hover:bg-white/10 ${autoSpeak ? "text-neon" : "text-muted"}`}
                aria-label={autoSpeak ? "Stop reading answers aloud" : "Read answers aloud"}
                aria-pressed={autoSpeak}
                title={autoSpeak ? "Reading answers aloud" : "Read answers aloud"}
              >
                {autoSpeak ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
              <button
                onClick={() => setWide((w) => !w)}
                className="hidden h-9 w-9 flex-none place-items-center rounded-full text-muted hover:bg-white/10 hover:text-white sm:grid"
                aria-label={wide ? "Make the chat smaller" : "Make the chat bigger"}
                title={wide ? "Smaller" : "Bigger"}
              >
                {wide ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
              <button
                onClick={newChat}
                disabled={!messages.length && !input}
                className="inline-flex h-9 flex-none items-center gap-1.5 rounded-full border border-line-strong px-3 text-sm font-semibold hover:bg-white/10 disabled:opacity-40"
                title="Start a new chat"
              >
                <SquarePen size={15} /> New chat
              </button>
              <button onClick={close} className="grid h-9 w-9 flex-none place-items-center rounded-full text-muted hover:bg-white/10 hover:text-white" aria-label="Close AI Panda">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain" aria-live="polite">
              <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col px-4 py-5">
                {messages.length === 0 ? (
                  <div className="my-auto flex flex-col items-center text-center">
                    <PandaAvatar size={84} className="shadow-[0_0_60px_rgba(168,85,247,.45)]" />
                    <h2 className="display mt-4 text-2xl font-bold">Hi {firstName}! What can I help with?</h2>
                    {chapterId && <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-neon">About this lesson</p>}
                    <p className="mt-1.5 max-w-[340px] text-sm text-muted">Ask me anything from your O/L lessons, in Tamil, English or Thanglish. Type, tap the mic and say it, or send a photo of the question 📷</p>
                    <div className={`mt-6 grid w-full gap-2 ${wide ? "sm:grid-cols-2" : ""} grid-cols-1 min-[380px]:grid-cols-2`} lang="ta">
                      {(chapterId ? CHAPTER_STARTERS[chapterLang(chapterId)] : SUGGESTIONS).map((s) => (
                        <button
                          key={s.text}
                          onClick={() => send(s.text)}
                          className="flex items-start gap-2 rounded-2xl border border-line px-3 py-2.5 text-left text-[0.85rem] leading-snug text-white/90 transition-colors hover:border-neon/60 hover:bg-white/[.05]"
                        >
                          <span aria-hidden>{s.icon}</span>
                          <span>{s.text}</span>
                        </button>
                      ))}
                    </div>
                    {weak.length > 0 && (
                      <div className="mt-6 w-full text-left">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neon">Topics to revise</p>
                        <ul className="space-y-2">
                          {weak.map((t) => (
                            <li key={t.chapter_id} className="flex items-center gap-2 rounded-2xl border border-line px-3 py-2.5">
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[0.85rem] font-semibold text-white/90" lang="ta">
                                  {t.title}
                                </p>
                                <p className="text-[0.72rem] text-muted">
                                  {t.label} · {t.wrong} quiz {t.wrong === 1 ? "answer" : "answers"} to fix
                                </p>
                              </div>
                              <a href={t.href} className="flex-none rounded-full px-2.5 py-1 text-[0.75rem] text-muted hover:bg-white/10 hover:text-white">
                                Notes
                              </a>
                              <button
                                onClick={() => send(quizAgain(t))}
                                className="flex-none rounded-full border border-neon/70 bg-neon/10 px-3 py-1 text-[0.75rem] font-semibold hover:bg-neon/20"
                              >
                                🎯 Quiz me again
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <p className="mt-5 max-w-[400px] text-[0.7rem] leading-relaxed text-muted">
                      🔒 To answer, your questions, voice recordings and photos are sent to AI services (Google Gemini, Groq and Tavily web search). Don&apos;t share your name, phone number or other personal details with Panda.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {messages.map((m, i) =>
                      m.role === "user" ? (
                        <div key={i} className="flex justify-end">
                          <p className="max-w-[85%] whitespace-pre-wrap rounded-3xl bg-white/[.09] px-4 py-2.5 text-[0.95rem] leading-relaxed" lang="ta">
                            {m.content}
                          </p>
                        </div>
                      ) : (
                        <div key={i} className="flex items-start gap-3">
                          <PandaAvatar size={28} className={`mt-0.5 ${busy && i === lastAssistant ? "panda-orb" : ""}`} />
                          <div className="min-w-0 flex-1">
                            {m.content ? (
                              <div
                                className={`prose-sb math-text [&_ul]:list-disc [&_ol]:list-decimal !text-[0.95rem] !leading-[1.75] ${m.error ? "rounded-2xl border border-red-400/40 bg-red-500/10 px-3.5 py-2.5" : ""} ${busy && i === lastAssistant ? "panda-streaming" : ""}`}
                                lang="ta"
                              >
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>{tidyAnswer(m.content)}</ReactMarkdown>
                              </div>
                            ) : (
                              <p className="panda-thinking pt-0.5 text-[0.95rem]" role="status" aria-live="polite">
                                {m.status ? STAGE_TEXT[m.status] : "Thinking…"}
                              </p>
                            )}
                            {m.content && !m.error && !(busy && i === lastAssistant) && <RevisionLinks sources={m.sources} />}
                            {m.content && m.webError && <p className="mt-1 text-[0.7rem] text-muted">🌐 {m.webError}</p>}
                            {m.content && !m.error && m.remaining != null && i === lastAssistant && !busy && (
                              <p className="mt-1 text-[0.75rem] text-muted">
                                🐼 {m.remaining === 0 ? "That was your last question for today. Panda will be ready for more after midnight." : `${m.remaining} question${m.remaining === 1 ? "" : "s"} left today`}
                              </p>
                            )}
                            {m.content && !m.error && !(busy && i === lastAssistant) && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-0.5 text-muted">
                                <IconButton label={copied === i ? "Copied" : "Copy"} onClick={() => copy(i)}>
                                  {copied === i ? <Check size={14} /> : <Copy size={14} />}
                                </IconButton>
                                <IconButton label={speaking === i ? "Stop reading" : "Read aloud"} onClick={() => toggleSpeak(i)}>
                                  {speaking === i ? <Square size={13} /> : <Volume2 size={15} />}
                                </IconButton>
                                {m.id && (
                                  <>
                                    <IconButton label="Helpful" pressed={m.feedback === 1} onClick={() => rate(i, 1)} className={m.feedback === 1 ? "text-neon" : ""}>
                                      <ThumbsUp size={14} />
                                    </IconButton>
                                    <IconButton label="Not helpful" pressed={m.feedback === -1} onClick={() => rate(i, -1)} className={m.feedback === -1 ? "text-red-300" : ""}>
                                      <ThumbsDown size={14} />
                                    </IconButton>
                                  </>
                                )}
                                {i === lastAssistant && !busy && (
                                  <IconButton label="Try again" onClick={tryAgain}>
                                    <RefreshCw size={14} />
                                  </IconButton>
                                )}
                                {m.web && <span className="ml-1 text-[0.7rem]">Not fully in the notes, so I checked the web</span>}
                              </div>
                            )}
                            {m.content && !m.error && i === lastAssistant && !busy && <FollowUps hint={m.hint} tamil={TAMIL.test(lastQuestion)} onPick={(text, full) => send(text, messages, false, full)} />}
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                )}
                <div ref={endRef} />
              </div>
            </div>

            {/* message box, like ChatGPT's: one rounded box with the mic, the text and a round send / stop button */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="mx-auto w-full max-w-[760px] px-3 pb-2.5 pt-1.5"
            >
              {micError && <p className="px-2 pb-1.5 text-xs text-red-300">{micError}</p>}
              <div className="flex items-end gap-1.5 rounded-[26px] border border-line-strong bg-white/[.05] p-1.5 shadow-lg shadow-black/20 transition-colors focus-within:border-neon/60">
                <button
                  type="button"
                  onClick={rec === "recording" ? stopRecording : startRecording}
                  disabled={rec === "transcribing" || busy}
                  className={`grid h-10 w-10 flex-none place-items-center rounded-full ${
                    rec === "recording" ? "animate-pulse bg-red-500/20 text-red-200" : "text-muted hover:bg-white/10 hover:text-white"
                  } disabled:opacity-50`}
                  aria-label={rec === "recording" ? "Stop recording" : "Ask with your voice"}
                  title={rec === "recording" ? "Tap to stop" : "Tap and speak"}
                >
                  {rec === "transcribing" ? <Loader2 size={18} className="animate-spin" /> : rec === "recording" ? <Square size={16} /> : <Mic size={19} />}
                </button>
                <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={(e) => readPhoto(e.target.files?.[0])} tabIndex={-1} aria-hidden />
                <button
                  type="button"
                  onClick={() => photoRef.current?.click()}
                  disabled={reading || busy || rec !== "idle"}
                  className="grid h-10 w-10 flex-none place-items-center rounded-full text-muted hover:bg-white/10 hover:text-white disabled:opacity-50"
                  aria-label="Ask with a photo of the question"
                  title="Photo of a question"
                >
                  {reading ? <Loader2 size={18} className="animate-spin" /> : <Camera size={19} />}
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
                  placeholder={rec === "recording" ? "Listening… tap ■ when you're done" : rec === "transcribing" ? "Writing down what you said…" : reading ? "Reading your photo…" : "Ask AI Panda anything…"}
                  className="max-h-[168px] min-h-[40px] flex-1 resize-none bg-transparent px-1 py-2 text-base leading-6 sm:text-[0.95rem] text-white placeholder:text-muted focus:outline-none focus-visible:!outline-none"
                  aria-label="Message AI Panda"
                  lang="ta"
                />
                {busy ? (
                  <button type="button" onClick={stop} className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white text-[var(--bg)]" aria-label="Stop answering" title="Stop">
                    <Square size={14} fill="currentColor" />
                  </button>
                ) : (
                  <button className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white text-[var(--bg)] transition-opacity disabled:bg-white/15 disabled:text-white/40" disabled={!input.trim()} aria-label="Send">
                    <ArrowUp size={20} strokeWidth={2.5} />
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-center text-[0.68rem] text-muted">AI Panda can make mistakes. Check important answers with your notes.</p>
            </form>
          </div>
        </>
      )}
    </>,
    document.body,
  );
}

/** One-tap follow-ups under the latest answer: the full working after a hint, then simpler, an example, a quiz, the other language. */
function FollowUps({ hint, tamil, onPick }: { hint?: boolean; tamil: boolean; onPick: (text: string, full: boolean) => void }) {
  const t = FOLLOW_UPS[tamil ? "ta" : "en"];
  const chips: { text: string; full?: boolean; primary?: boolean }[] = [
    ...(hint ? [{ text: t.full, full: true, primary: true }] : []),
    { text: t.simpler },
    { text: t.example },
    { text: t.quiz },
    { text: t.other },
  ];
  return (
    <div className="mt-2 flex flex-wrap gap-1.5" lang="ta">
      {chips.map((c) => (
        <button
          key={c.text}
          onClick={() => onPick(c.text, c.full === true)}
          className={`rounded-full border px-3 py-1 text-[0.78rem] transition-colors ${
            c.primary ? "border-neon/70 bg-neon/10 text-white hover:bg-neon/20" : "border-line text-white/80 hover:border-neon/60 hover:bg-white/[.05]"
          }`}
        >
          {c.text}
        </button>
      ))}
    </div>
  );
}

function IconButton({ label, onClick, pressed, className = "", children }: { label: string; onClick: () => void; pressed?: boolean; className?: string; children: ReactNode }) {
  return (
    <button onClick={onClick} className={`grid h-8 w-8 place-items-center rounded-lg hover:bg-white/10 hover:text-white ${className}`} aria-label={label} aria-pressed={pressed} title={label}>
      {children}
    </button>
  );
}

/** Where to revise: the StudyBuddy chapters the answer came from, once each, without source numbers. */
function RevisionLinks({ sources }: { sources?: Source[] }) {
  const seen = new Set<string>();
  const notes = (sources ?? []).filter((s) => s.type === "notes" && !seen.has(s.href) && seen.add(s.href)).slice(0, 3);
  const locked = (sources ?? []).filter((s) => s.type === "locked" && !seen.has(s.href) && seen.add(s.href)).slice(0, 2);
  if (!notes.length && !locked.length) return null;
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
      {locked.map((s) => (
        <a
          key={s.href}
          href={s.href}
          className="inline-flex max-w-full items-center gap-1 rounded-full border border-dashed border-line-strong px-2 py-0.5 text-[0.7rem] font-semibold text-muted hover:border-neon hover:text-white"
          title={`${s.title}: unlock this chapter for the full notes`}
        >
          🔒 <span className="truncate">{s.label}</span>
        </a>
      ))}
    </div>
  );
}
