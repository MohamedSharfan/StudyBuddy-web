"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * English practice kept on the phone: which Notes activities were tried or finished, which Writing Skills builders
 * were used, the last place in a lesson, and writing drafts. Separate from the scored quiz and past-paper results
 * (those are saved to the student's account through awardActivity). Every read and write is guarded: private
 * windows and full storage simply don't keep anything.
 */

type State = {
  /** Activity id → "tried" (answered something) or "done" (finished every item). */
  a: Record<string, "tried" | "done">;
  /** Chapter id → the section the student last opened. */
  last: Record<string, string>;
};

const KEY = "sb-en-progress";
const EMPTY: State = { a: {}, last: {} };
const listeners = new Set<() => void>();
let cache: State | null = null;

function read(): State {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    cache = raw && typeof raw === "object" ? { a: raw.a ?? {}, last: raw.last ?? {} } : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: State) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useEnglishProgress() {
  const state = useSyncExternalStore(subscribe, read, () => EMPTY);
  const mark = useCallback((id: string, status: "tried" | "done") => {
    const s = read();
    if (s.a[id] === "done" || s.a[id] === status) return;
    write({ ...s, a: { ...s.a, [id]: status } });
  }, []);
  const reset = useCallback((id: string) => {
    const s = read();
    if (!s.a[id]) return;
    const a = { ...s.a };
    delete a[id];
    write({ ...s, a });
  }, []);
  const visit = useCallback((chapterId: string, sectionId: string) => {
    const s = read();
    if (s.last[chapterId] === sectionId) return;
    write({ ...s, last: { ...s.last, [chapterId]: sectionId } });
  }, []);
  return { state, mark, reset, visit };
}

/** Marks an activity as tried / done (call from the activity components). */
export function useActivityMark(id: string) {
  const { state, mark } = useEnglishProgress();
  return { status: state.a[id], tried: () => mark(id, "tried"), done: () => mark(id, "done") };
}

// ── Writing drafts ──

const draftKey = (id: string) => `sb-en-draft:${id}`;

export function loadDraft(id: string): { text: string; at: number } | null {
  try {
    const raw = JSON.parse(localStorage.getItem(draftKey(id)) ?? "null");
    return raw && typeof raw.text === "string" ? raw : null;
  } catch {
    return null;
  }
}

export function saveDraft(id: string, text: string) {
  const at = Date.now();
  try {
    if (text.trim()) localStorage.setItem(draftKey(id), JSON.stringify({ text, at }));
    else localStorage.removeItem(draftKey(id));
    return at;
  } catch {
    return null;
  }
}
