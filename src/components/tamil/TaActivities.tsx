"use client";

import { useState } from "react";
import { ArrowRight, Check, Gamepad2, RotateCcw, X } from "lucide-react";
import type { TaActivity } from "@/lib/content";

/** One activity: tap the words, sort into groups, choose the answer or put sentences in order. */
export function TaActivityCard({ activity }: { activity: TaActivity }) {
  if (activity.type === "order") return <OrderActivity activity={activity} />;
  return <PickActivity activity={activity} />;
}

/** A fixed mix-up (the same on server and client): a rotation, so every sentence leaves its place. */
function mixed(n: number, item: number) {
  const order = Array.from({ length: n }, (_, i) => i);
  const shift = 1 + (item % Math.max(1, n - 1));
  return order.map((i) => order[(i + shift) % n]);
}

function OrderActivity({ activity }: { activity: Extract<TaActivity, { type: "order" }> }) {
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number[]>([]);
  const item = activity.items[index];
  const shown = mixed(item.sentences.length, index);
  const full = chosen.length === item.sentences.length;
  const right = full && chosen.every((n, i) => n === i);
  const letters = "ABCDEFGH";
  const label = (n: number) => `(${letters[shown.indexOf(n)]})`;

  return (
    <section className="tl-act" aria-label={activity.title} lang="ta">
      <div className="tl-act-head">
        <span className="inline-flex items-center gap-2"><Gamepad2 size={19} aria-hidden />{activity.title}</span>
        <span className="tl-count">{index + 1} / {activity.items.length}</span>
      </div>
      <progress value={index + Number(full)} max={activity.items.length} aria-hidden />
      <p className="prompt">{item.prompt ?? "Tap the sentences in the right order, starting with the first."}</p>
      <div className="tl-opts">
        {shown.map((n) => {
          const pos = chosen.indexOf(n);
          const cls = !full || pos < 0 ? "" : pos === n ? "ok" : "no";
          return (
            <button key={`${index}-${n}`} type="button" disabled={pos >= 0 || full} aria-pressed={pos >= 0}
              onClick={() => setChosen([...chosen, n])} className={cls}>
              <span className="font-bold text-muted mr-2">{label(n)}</span>{item.sentences[n]}
              {pos >= 0 && <b className="tl-count ml-2">→ {pos + 1}</b>}
            </button>
          );
        })}
      </div>
      <div className="tl-act-foot" aria-live="polite">
        {full ? (
          <div className="why" role="status">
            <b style={{ color: right ? "var(--t-ok)" : "var(--t-bad)" }}>{right ? "Correct!" : "Right order:"}</b>{" "}
            {!right && item.sentences.map((_, i) => label(i)).join(" → ")}
            {item.why && <div className="mt-1">{item.why}</div>}
          </div>
        ) : (
          <span className="text-sm text-muted">{chosen.length ? `${chosen.length} chosen` : ""}</span>
        )}
        <div className="flex gap-2">
          {chosen.length > 0 && !full && <button type="button" className="tl-btn ghost" onClick={() => setChosen([])}><RotateCcw size={15} aria-hidden />Reset</button>}
          {full && (
            <button type="button" className="tl-btn" onClick={() => { setChosen([]); if (right) setIndex((index + 1) % activity.items.length); }}>
              {right ? <ArrowRight size={16} aria-hidden /> : <RotateCcw size={16} aria-hidden />}{right ? (index === activity.items.length - 1 ? "Start again" : "Next") : "Try again"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function PickActivity({ activity }: { activity: Exclude<TaActivity, { type: "order" }> }) {
  const total = activity.items.length;
  const [queue, setQueue] = useState(() => activity.items.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [round, setRound] = useState(0);
  const index = queue[pos];
  const item = activity.items[index];
  const answer = activity.type === "find" ? activity.items[index].answer
    : activity.type === "sort" ? [activity.items[index].bin] : [activity.items[index].answer];
  const right = checked && picked.length === answer.length && answer.every((a) => picked.includes(a));
  const last = pos === queue.length - 1;
  const why = item.why;

  function pick(i: number) {
    if (checked) return;
    if (activity.type === "find" && answer.length > 1) {
      setPicked(picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i]);
    } else {
      setPicked([i]);
      setChecked(true);
    }
  }

  function next() {
    const retry = right ? missed : [...missed, index];
    if (last) {
      setQueue(retry.length ? retry : activity.items.map((_, i) => i));
      setPos(0);
      setMissed([]);
      setRound(round + 1);
    } else {
      setPos(pos + 1);
      setMissed(retry);
    }
    setPicked([]);
    setChecked(false);
  }

  const cls = (i: number) => (!checked ? "" : answer.includes(i) ? "ok" : picked.includes(i) ? "no" : "");
  const done = checked && last;
  const retryCount = right ? missed.length : missed.length + 1;

  return (
    <section className="tl-act" aria-label={activity.title} lang="ta">
      <div className="tl-act-head">
        <span className="inline-flex items-center gap-2"><Gamepad2 size={19} aria-hidden />{activity.title}</span>
        <span className="tl-count">{pos + 1} / {queue.length}{round > 0 && " · Retry"}</span>
      </div>
      <progress value={pos + Number(checked)} max={queue.length} aria-hidden />
      <div aria-live="polite">
        {activity.type === "find" && (
          <>
            <p className="prompt">{activity.items[index].prompt}</p>
            <div className="tl-words">
              {activity.items[index].words.map((w, i) => (
                <button key={`${index}-${i}`} type="button" aria-pressed={picked.includes(i)} disabled={checked} onClick={() => pick(i)} className={cls(i)}>
                  {w}
                </button>
              ))}
            </div>
            {!checked && answer.length > 1 && (
              <p className="mt-2 text-sm text-muted">Tap {answer.length} words, then press Check.</p>
            )}
          </>
        )}
        {activity.type === "sort" && (
          <>
            <div className="tl-sortitem">{activity.items[index].text}</div>
            <div className="tl-bins">
              {activity.bins.map((b, i) => (
                <button key={`${index}-${i}`} type="button" disabled={checked} onClick={() => pick(i)} className={cls(i)}>{b}</button>
              ))}
            </div>
          </>
        )}
        {activity.type === "choose" && (
          <>
            <p className="prompt">{activity.items[index].prompt}</p>
            <div className="tl-opts">
              {activity.items[index].options.map((o, i) => (
                <button key={`${index}-${i}`} type="button" disabled={checked} onClick={() => pick(i)} className={cls(i)}>
                  <span className="font-bold text-muted mr-2">{"ABCD"[i]}</span>{o}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="tl-act-foot">
        {checked ? (
          <div className="why" role="status">
            <b style={{ color: right ? "var(--t-ok)" : "var(--t-bad)" }} className="inline-flex items-center gap-1">
              {right ? <Check size={17} aria-hidden /> : <X size={17} aria-hidden />}{right ? "Correct!" : "The right answer is in green."}
            </b>{" "}
            {why}
            {done && <div className="mt-1 font-bold">{retryCount ? `To practise again: ${retryCount}` : "All correct! 🎉"}</div>}
          </div>
        ) : (
          <span />
        )}
        {checked ? (
          <button type="button" className="tl-btn" onClick={next}>
            {done ? <RotateCcw size={16} aria-hidden /> : <ArrowRight size={16} aria-hidden />}
            {done ? (retryCount ? "Retry the missed ones" : "Again") : "Next"}
          </button>
        ) : (
          activity.type === "find" && answer.length > 1 && (
            <button type="button" className="tl-btn" disabled={!picked.length} onClick={() => setChecked(true)}>
              <Check size={16} aria-hidden />Check
            </button>
          )
        )}
      </div>
      {total === 0 && <p>—</p>}
    </section>
  );
}
