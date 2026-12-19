import { Check, Lightbulb, MessageSquareQuote, Star, X } from "lucide-react";
import type { EnBlock } from "@/lib/english";
import { Activity, Picture } from "./Activities";
import { Chart } from "./Chart";
import { Rich, RichParagraphs, plainText } from "./Rich";
import { Speak } from "./Speak";

/** One block of an English lesson or writing module. */
export function Block({ b }: { b: EnBlock }) {
  switch (b.type) {
    case "text":
      return <RichParagraphs text={b.text} />;
    case "rule":
      return (
        <div className="tl-rule en-rule">
          <span className="tl-label">{b.title ?? "Rule"}</span>
          <p>
            <Rich text={b.text} />
          </p>
        </div>
      );
    case "structure":
      return (
        <figure className="en-structure">
          {b.caption && <figcaption className="tl-label">{b.caption}</figcaption>}
          {b.rows.map((row, r) => (
            <div key={r} className="en-srow">
              {row.map((p, k) => (
                <span key={k} className="en-spart" style={{ "--tone": `var(--t-${"abcde"[k % 5]})` } as React.CSSProperties}>
                  <small>{p.label}</small>
                  <b>{p.text}</b>
                </span>
              ))}
            </div>
          ))}
        </figure>
      );
    case "examples":
      return (
        <ul className="en-examples">
          {b.items.map((x, i) => (
            <li key={i} className={x.ok === false ? "is-no" : "is-ok"}>
              {x.ok === false ? <X size={17} aria-label="Wrong" /> : <Check size={17} aria-label="Correct" />}
              <span>
                <span className="en-ex">
                  <Rich text={x.text} />
                </span>
                {x.note && (
                  <span className="en-note">
                    <Rich text={x.note} />
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      );
    case "table":
      return (
        <div className="en-tablewrap">
          <table>
            {b.caption && <caption>{b.caption}</caption>}
            <thead>
              <tr>
                {b.head.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, k) => (
                    <td key={k}>
                      <Rich text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "mistakes":
      return (
        <ul className="en-mistakes">
          {b.items.map((m, i) => (
            <li key={i}>
              <p className="no">
                <X size={16} aria-label="Wrong" /> <Rich text={m.wrong} />
              </p>
              <p className="ok">
                <Check size={16} aria-label="Right" /> <Rich text={m.right} />
              </p>
              <p className="why">
                <Rich text={m.why} />
              </p>
            </li>
          ))}
        </ul>
      );
    case "remember":
      return (
        <div className="tl-card en-remember">
          <span className="tl-label">
            <Star size={15} aria-hidden /> Remember this
          </span>
          <ul className="tl-points">
            {b.items.map((x, i) => (
              <li key={i}>
                <Check size={16} aria-hidden />
                <span>
                  <Rich text={x} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      );
    case "tip":
      return (
        <div className="tl-callout en-tip">
          <Lightbulb size={18} aria-hidden />
          <p>
            <Rich text={b.text} />
          </p>
        </div>
      );
    case "dialogue":
      return (
        <div className="tl-card en-roleplay">
          <span className="tl-label">
            <MessageSquareQuote size={15} aria-hidden /> {b.title ?? "Conversation"}
          </span>
          <div className="en-dialogue">
            {b.lines.map((l, i) => (
              <p key={i}>
                <b>{l.who}:</b> <Rich text={l.text} />
              </p>
            ))}
          </div>
          {b.note && <p className="en-source">{b.note}</p>}
        </div>
      );
    case "passage":
      return (
        <div className="en-passage">
          {b.title && <p className="en-ptitle">{b.title}</p>}
          <RichParagraphs text={b.text} />
          {b.source && <p className="en-source">{b.source}</p>}
        </div>
      );
    case "vocab":
      return (
        <ul className="en-vocab">
          {b.words.map((w) => (
            <li key={w.word} className="tl-card">
              <div className="en-word">
                <b>{w.word}</b>
                {w.pos && <small>{w.pos}</small>}
                <Speak text={w.word} label={`Listen: ${w.word}`} />
              </div>
              <p className="en-meaning">
                <Rich text={w.meaning} />
              </p>
              <p className="en-example">
                <Rich text={w.example} />
                <Speak text={plainText(w.example)} label="Listen to the example" />
              </p>
              {(w.synonyms?.length || w.antonyms?.length || w.usage) && (
                <p className="en-rel">
                  {w.synonyms?.length ? <span>Similar: {w.synonyms.join(", ")}</span> : null}
                  {w.antonyms?.length ? <span>Opposite: {w.antonyms.join(", ")}</span> : null}
                  {w.usage ? <span>Use: {w.usage}</span> : null}
                </p>
              )}
            </li>
          ))}
        </ul>
      );
    case "expressions":
      return (
        <ul className="en-expr">
          {b.items.map((x, i) => (
            <li key={i} className="tl-card">
              <p className="en-phrase">
                <b>
                  <Rich text={x.phrase} />
                </b>
                <Speak text={plainText(x.phrase.replace(/\.\.\./g, ""))} />
              </p>
              <p className="en-use">
                <Rich text={x.use} />
              </p>
              {x.example && (
                <p className="en-example">
                  <Rich text={x.example} />
                </p>
              )}
            </li>
          ))}
        </ul>
      );
    case "image":
      return <Picture image={b.image} />;
    case "chart":
      return <Chart chart={b.chart} />;
    case "activity":
      return <Activity activity={b.activity} />;
  }
}

export function Blocks({ blocks }: { blocks?: EnBlock[] }) {
  if (!blocks?.length) return null;
  return (
    <>
      {blocks.map((b, i) => (
        <Block key={i} b={b} />
      ))}
    </>
  );
}
