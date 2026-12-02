"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Info } from "lucide-react";

/** A card body with underlined tabs. Panels are rendered on the server and switched here. */
export function TabbedPanel({ tabs, initial }: { tabs: { id: string; label: string; content: React.ReactNode }[]; initial?: string }) {
  const [active, setActive] = useState(initial ?? tabs[0]?.id);
  const base = useId();
  return (
    <div>
      <div role="tablist" className="a-tabs mt-3 border-b border-a-border px-4 sm:px-5">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            id={`${base}-${t.id}-tab`}
            aria-selected={t.id === active}
            aria-controls={`${base}-${t.id}`}
            onClick={() => setActive(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`${base}-${t.id}`} aria-labelledby={`${base}-${t.id}-tab`} hidden={t.id !== active} className="p-4 sm:p-5">
          {t.content}
        </div>
      ))}
    </div>
  );
}

/** Button-based segmented control for client-side switching (e.g. chart metric). */
export function Segmented<T extends string>({ items, value, onChange, label }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="a-seg" role="tablist" aria-label={label}>
      {items.map((i) => (
        <button key={i.id} type="button" role="tab" aria-selected={i.id === value} onClick={() => onChange(i.id)}>
          {i.label}
        </button>
      ))}
    </div>
  );
}

/**
 * A small "i" that explains a metric. Opens on hover, keyboard focus or tap, and positions itself
 * inside the window so it never runs off the edge of a phone screen.
 */
export function InfoTip({ text, label = "What does this mean?" }: { text: string; label?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const id = useId();

  const show = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.min(260, window.innerWidth - 16);
    setPos({ left: Math.min(Math.max(8, r.left + r.width / 2 - width / 2), window.innerWidth - width - 8), top: r.bottom + 8 });
  };
  const hide = () => setPos(null);

  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    window.addEventListener("scroll", close, { passive: true, capture: true });
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("resize", close);
    };
  }, [pos]);

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label={label}
        aria-describedby={pos ? id : undefined}
        className="inline-flex rounded-full align-middle text-a-faint hover:text-a-fg"
        // Hover only for a real mouse: on touch screens the pointer "leaves" right after a tap.
        onPointerEnter={(e) => e.pointerType === "mouse" && show()}
        onPointerLeave={(e) => e.pointerType === "mouse" && hide()}
        onFocus={show}
        onBlur={hide}
        onClick={show}
      >
        <Info size={13} />
      </button>
      {pos && (
        <span
          id={id}
          role="tooltip"
          className="pointer-events-none fixed z-[60] rounded-lg border border-a-border bg-a-surface p-2.5 text-xs font-normal leading-relaxed text-a-muted shadow-[var(--a-shadow-lg)]"
          style={{ left: pos.left, top: pos.top, width: "min(260px, calc(100vw - 16px))" }}
        >
          {text}
        </span>
      )}
    </>
  );
}
