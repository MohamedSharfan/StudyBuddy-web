"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, Minus, Pause, Play, Plus, RotateCcw, Sun, Timer, X } from "lucide-react";

/**
 * Floating focus (pomodoro) timer.
 *
 * Reliability:
 * - One saved state (localStorage) shared by every page and every open tab; tabs stay in sync.
 * - Time left is always worked out from the end time, so it stays right after the phone sleeps,
 *   the tab is in the background or the page is reloaded.
 * - A session that ends while the site is closed shows as finished next time.
 * - The sound is unlocked on the Start tap, so browsers allow it when time is up.
 * - Optional: keep the screen awake while the timer runs, and a desktop notification.
 */

const KEY = "sb-focus-timer";
const PREFS = "sb-focus-prefs";
const PRESETS = [
  { label: "Focus", minutes: 25 },
  { label: "Short", minutes: 15 },
  { label: "Break", minutes: 5 },
];
const MIN = 1;
const MAX = 120;

type State =
  | { mode: "idle"; duration: number }
  | { mode: "running"; duration: number; endAt: number }
  | { mode: "paused"; duration: number; left: number }
  | { mode: "done"; duration: number; finishedAt: number };

type Prefs = { awake: boolean; notify: boolean };

const IDLE: State = { mode: "idle", duration: 25 * 60 };

/** The saved value exactly as stored (no conversion of an expired session). */
function readRaw(): Record<string, unknown> | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
}

/** The saved state, with a session whose end time has passed shown as finished. */
function load(): State {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const s = readRaw() as any;
    if (!s || typeof s.duration !== "number") {
      // Older saved format: { endAt, duration } or { left, duration }.
      return IDLE;
    }
    if (s.mode === "running" && typeof s.endAt === "number") {
      return s.endAt > Date.now() ? s : { mode: "done", duration: s.duration, finishedAt: s.endAt };
    }
    if (s.mode === "paused" && typeof s.left === "number") return s;
    if (s.mode === "done" && typeof s.finishedAt === "number") {
      // Forget an old "finished" message after 12 hours.
      return Date.now() - s.finishedAt < 12 * 3600_000 ? s : { mode: "idle", duration: s.duration };
    }
    if (s.mode === "idle") return s;
    if (typeof s.endAt === "number") return s.endAt > Date.now() ? { mode: "running", duration: s.duration, endAt: s.endAt } : { mode: "idle", duration: s.duration };
    if (typeof s.left === "number") return { mode: "paused", duration: s.duration, left: s.left };
  } catch {}
  return IDLE;
}

function save(s: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

function loadPrefs(): Prefs {
  try {
    return { awake: false, notify: false, ...JSON.parse(localStorage.getItem(PREFS) || "{}") };
  } catch {
    return { awake: false, notify: false };
  }
}

// Shared audio context, created and resumed on a tap so the end chime is allowed to play.
let audio: AudioContext | null = null;
function unlockAudio() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio ??= new Ctx();
    if (audio.state === "suspended") void audio.resume();
  } catch {}
}
function chime() {
  try {
    unlockAudio();
    const ctx = audio;
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + i * 0.2;
      o.frequency.value = f;
      o.type = "sine";
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1.05);
    });
  } catch {}
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {}
}

const canNotify = () =>
  typeof window !== "undefined" && "Notification" in window && !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const canWakeLock = () => typeof navigator !== "undefined" && "wakeLock" in navigator;

const fmt = (secs: number) => {
  const s = Math.max(0, secs);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${String(m).padStart(2, "0")}:${ss}`;
};

const TITLE_RE = /^(\d{1,2}:)?\d{2}:\d{2} · |^Time's up · /;

export function FocusTimer() {
  const [state, setState] = useState<State>(IDLE);
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>({ awake: false, notify: false });
  const [status, setStatus] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);

  const update = useCallback((next: State) => {
    setState(next);
    save(next);
  }, []);

  // Load saved state and keep every tab in sync.
  useEffect(() => {
    setState(load());
    setPrefs(loadPrefs());
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setState(load());
      if (e.key === PREFS) setPrefs(loadPrefs());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Finish the session exactly at the end time (one tab plays the alert).
  const finish = useCallback(
    (endAt: number) => {
      const complete = () => {
        // Another tab may already have finished (or reset) this session: then just show the saved state.
        const raw = readRaw();
        if (!raw || raw.mode !== "running" || raw.endAt !== endAt) {
          setState(load());
          return;
        }
        const done: State = { mode: "done", duration: Number(raw.duration) || 25 * 60, finishedAt: endAt };
        update(done);
        setOpen(true);
        setStatus("Time is up. Session complete.");
        chime();
        if (prefs.notify && canNotify() && Notification.permission === "granted" && document.visibilityState !== "visible") {
          try {
            new Notification("Time's up", { body: "Your focus session is complete. Take a short break.", icon: "/studybuddy-icon-192.png", tag: "sb-focus" });
          } catch {}
        }
      };
      const locks = (navigator as Navigator & { locks?: { request: (n: string, cb: () => void) => Promise<unknown> } }).locks;
      if (locks) void locks.request("sb-focus-complete", complete);
      else complete();
    },
    [prefs.notify, update],
  );

  // Tick while running; re-check whenever the page becomes visible again (phone unlocked, tab focused).
  useEffect(() => {
    if (state.mode !== "running") return;
    const endAt = state.endAt;
    const check = () => {
      setNow(Date.now());
      if (Date.now() >= endAt) finish(endAt);
    };
    check();
    const tick = window.setInterval(check, 250);
    const end = window.setTimeout(check, Math.max(0, endAt - Date.now()) + 20);
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(end);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("focus", check);
    };
  }, [state, finish]);

  // Keep the screen awake while running (if chosen); browsers drop the lock when the tab is hidden.
  useEffect(() => {
    if (!(prefs.awake && state.mode === "running" && canWakeLock())) return;
    let cancelled = false;
    const acquire = async () => {
      try {
        if (document.visibilityState !== "visible" || wake.current) return;
        const lock = await (navigator as Navigator & { wakeLock: { request: (t: "screen") => Promise<{ release: () => Promise<void>; addEventListener: (e: string, cb: () => void) => void }> } }).wakeLock.request("screen");
        if (cancelled) return void lock.release();
        wake.current = lock;
        lock.addEventListener("release", () => {
          wake.current = null;
        });
      } catch {}
    };
    void acquire();
    const onVisible = () => void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void wake.current?.release().catch(() => {});
      wake.current = null;
    };
  }, [prefs.awake, state.mode]);

  const left =
    state.mode === "running" ? Math.max(0, Math.ceil((state.endAt - now) / 1000)) : state.mode === "paused" ? state.left : state.mode === "done" ? 0 : state.duration;

  // Show the countdown in the browser tab title.
  useEffect(() => {
    const strip = () => document.title.replace(TITLE_RE, "");
    if (state.mode === "running") document.title = `${fmt(left)} · ${strip()}`;
    else if (state.mode === "done") document.title = `Time's up · ${strip()}`;
    else if (TITLE_RE.test(document.title)) document.title = strip();
  }, [state.mode, left]);
  useEffect(() => () => void (document.title = document.title.replace(TITLE_RE, "")), []);

  // Close the panel on Escape or a tap outside it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const setPref = (p: Partial<Prefs>) => {
    const next = { ...prefs, ...p };
    setPrefs(next);
    try {
      localStorage.setItem(PREFS, JSON.stringify(next));
    } catch {}
  };

  const start = () => {
    unlockAudio();
    const secs = state.mode === "paused" ? state.left : state.duration;
    update({ mode: "running", duration: state.duration, endAt: Date.now() + secs * 1000 });
    setNow(Date.now());
    setStatus(state.mode === "paused" ? "Timer resumed." : "Timer started.");
  };
  const pause = () => {
    if (state.mode !== "running") return;
    update({ mode: "paused", duration: state.duration, left: Math.max(1, Math.ceil((state.endAt - Date.now()) / 1000)) });
    setStatus("Timer paused.");
  };
  const reset = (minutes?: number) => {
    const duration = Math.min(MAX, Math.max(MIN, minutes ?? state.duration / 60)) * 60;
    update({ mode: "idle", duration });
    setStatus("");
  };
  const step = (delta: number) => {
    const minutes = Math.round(state.duration / 60);
    const next = delta > 0 ? (minutes < 5 ? minutes + 1 : minutes + 5 - (minutes % 5)) : minutes <= 5 ? minutes - 1 : minutes - (minutes % 5 || 5);
    reset(next);
  };
  const toggleNotify = async () => {
    if (prefs.notify) return setPref({ notify: false });
    try {
      const perm = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
      setPref({ notify: perm === "granted" });
      if (perm === "denied") setStatus("Notifications are blocked in your browser settings.");
    } catch {}
  };

  const running = state.mode === "running";
  const paused = state.mode === "paused";
  const done = state.mode === "done";
  const minutes = Math.round(state.duration / 60);
  const progress = state.duration ? 1 - left / state.duration : 0;
  const R = 54;
  const C = 2 * Math.PI * R;

  return (
    <div
      ref={box}
      className="focus-timer fixed z-40 flex flex-col items-end gap-3 right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6"
    >
      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>

      {open && (
        <div
          role="dialog"
          aria-label="Focus timer"
          className="focus-timer-panel glass pop p-4 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <p className="font-bold">Focus timer</p>
            <button onClick={() => setOpen(false)} className="-mr-1 grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-white/5 hover:text-white" aria-label="Close timer">
              <X size={18} />
            </button>
          </div>

          {/* Two columns on short (landscape) screens: see .focus-timer-body in globals.css. */}
          <div className="focus-timer-body">
          <div>
          <div className="my-3 flex items-center justify-center">
            <div className="focus-timer-ring relative shrink-0">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
                <circle cx="60" cy="60" r={R} fill="none" stroke="var(--line)" strokeWidth="7" />
                <circle
                  cx="60"
                  cy="60"
                  r={R}
                  fill="none"
                  stroke={done ? "var(--gold)" : "var(--violet)"}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  strokeDashoffset={C * (1 - (done ? 1 : progress))}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <div className="absolute inset-0 grid place-items-center">
                <span role="timer" aria-label={`${fmt(left)} left`} className="focus-timer-time display font-bold tabular-nums">
                  {ready ? fmt(left) : "--:--"}
                </span>
              </div>
            </div>
          </div>

          <p className="mb-3 min-h-[1.25rem] text-center text-sm font-semibold">
            {done ? (
              <span className="text-gold">
                Session complete
                {Date.now() - state.finishedAt > 90_000 &&
                  ` at ${new Date(state.finishedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`}
                . Take a short break.
              </span>
            ) : running ? (
              <span className="text-muted">Stay focused. You&apos;ve got this.</span>
            ) : paused ? (
              <span className="text-muted">Paused</span>
            ) : (
              <span className="text-muted">Choose a length and press Start</span>
            )}
          </p>
          </div>

          <div>

          {/* Length: presets and a stepper (only while not running). */}
          <div className={`space-y-2.5 ${running ? "pointer-events-none opacity-40" : ""}`} aria-disabled={running}>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Session length presets">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => reset(p.minutes)}
                  disabled={running}
                  aria-pressed={minutes === p.minutes}
                  className={`min-h-[44px] rounded-xl border px-1 text-sm font-semibold leading-tight ${
                    minutes === p.minutes ? "border-violet bg-violet/20 text-white" : "border-[var(--line-strong)] text-muted hover:text-white"
                  }`}
                >
                  {p.label}
                  <span className="block text-[11px] font-medium opacity-80">{p.minutes} min</span>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[var(--line-strong)] p-1">
              <button onClick={() => step(-1)} disabled={running || minutes <= MIN} className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white disabled:opacity-30" aria-label="Shorter">
                <Minus size={18} />
              </button>
              <span className="text-sm font-semibold tabular-nums">{minutes} min</span>
              <button onClick={() => step(1)} disabled={running || minutes >= MAX} className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white disabled:opacity-30" aria-label="Longer">
                <Plus size={18} />
              </button>
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            {running ? (
              <button className="btn flex-1" onClick={pause}>
                <Pause size={17} /> Pause
              </button>
            ) : done ? (
              <button className="btn btn-gold flex-1" onClick={() => reset()}>
                <RotateCcw size={17} /> New session
              </button>
            ) : (
              <button className="btn btn-gold flex-1" onClick={start}>
                <Play size={17} /> {paused ? "Resume" : "Start"}
              </button>
            )}
            {(running || paused) && (
              <button className="btn btn-ghost !px-3" onClick={() => reset()} aria-label="Reset timer" title="Reset">
                <RotateCcw size={17} />
              </button>
            )}
          </div>

          {(canWakeLock() || canNotify()) && (
            <div className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
              {canWakeLock() && (
                <label className="flex min-h-[40px] cursor-pointer items-center gap-3 text-muted">
                  <Sun size={16} className="shrink-0" />
                  <span className="flex-1">Keep screen on while running</span>
                  <input type="checkbox" checked={prefs.awake} onChange={(e) => setPref({ awake: e.target.checked })} className="h-4 w-4 accent-[var(--gold)]" />
                </label>
              )}
              {canNotify() && (
                <label className="flex min-h-[40px] cursor-pointer items-center gap-3 text-muted">
                  <Bell size={16} className="shrink-0" />
                  <span className="flex-1">Notify me when time is up</span>
                  <input type="checkbox" checked={prefs.notify} onChange={() => void toggleNotify()} className="h-4 w-4 accent-[var(--gold)]" />
                </label>
              )}
            </div>
          )}
          </div>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={running ? `Focus timer, ${fmt(left)} left` : done ? "Focus timer, session complete" : paused ? `Focus timer paused, ${fmt(left)} left` : "Open focus timer"}
        className={`relative flex h-11 min-w-11 sm:h-12 sm:min-w-12 items-center justify-center gap-2 rounded-full border px-3 sm:px-3.5 text-sm font-bold tabular-nums shadow-lg transition-colors ${
          running
            ? "border-gold bg-gold text-bg"
            : done
              ? "border-gold bg-card text-gold"
              : paused
                ? "border-[var(--line-strong)] bg-card text-white"
                : "border-[var(--line-strong)] bg-card text-muted hover:text-white"
        }`}
      >
        {paused ? <Pause size={18} /> : <Timer size={18} />}
        {ready && (running || paused) && <span>{fmt(left)}</span>}
        {ready && done && <span>Done</span>}
        {done && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-gold ring-2 ring-[var(--bg)]" aria-hidden />}
      </button>
    </div>
  );
}
