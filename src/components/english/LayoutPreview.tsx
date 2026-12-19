import type { EnLayout } from "@/lib/english";

/** The parts of a piece of writing, by field id; anything the layout doesn't place goes into the body. */
export type LayoutValues = Record<string, string>;

const PLACED: Record<EnLayout, string[]> = {
  "formal-letter": ["from", "date", "to", "greeting", "subject", "opening", "body", "closing", "signoff", "name"],
  "informal-letter": ["from", "date", "greeting", "opening", "body", "closing", "signoff", "name"],
  email: ["to", "subject", "greeting", "opening", "body", "closing", "signoff", "name"],
  notice: ["org", "heading", "title", "body", "details", "contact", "name", "date"],
  note: ["date", "greeting", "body", "name"],
  invitation: ["host", "heading", "body", "details", "contact"],
  announcement: ["opening", "body", "details", "closing"],
  speech: ["greeting", "opening", "body", "closing", "signoff"],
  dialogue: [],
  article: ["title", "name", "opening", "body", "closing"],
};

function Zone({ label, text, align, size }: { label: string; text?: string; align?: "left" | "right" | "center"; size?: "lg" | "sm" }) {
  return (
    <div className={`zone ${align ?? ""} ${size ?? ""} ${text ? "" : "empty"}`}>
      <em>{label}</em>
      {text || " "}
    </div>
  );
}

/**
 * A piece of writing laid out like the real thing (a letter on paper, a notice in a box ...), with each part
 * labelled. Used for the structure of a format and for the student's own text in the builder.
 */
export function LayoutPreview({ layout, values, labels }: { layout: EnLayout; values: LayoutValues; labels: Record<string, string> }) {
  const v = (k: string) => values[k]?.trim() ?? "";
  const L = (k: string) => labels[k] ?? k;
  const extra = Object.keys(values).filter((k) => !PLACED[layout].includes(k) && labels[k]);
  const has = (k: string) => labels[k] !== undefined;
  const body = (
    <>
      {has("opening") && <Zone label={L("opening")} text={v("opening")} />}
      {has("body") && <Zone label={L("body")} text={v("body")} />}
      {extra.map((k) => (
        <Zone key={k} label={L(k)} text={v(k)} />
      ))}
      {has("closing") && <Zone label={L("closing")} text={v("closing")} />}
    </>
  );

  if (layout === "formal-letter" || layout === "informal-letter") {
    return (
      <div className="tl-sheet en-sheet">
        {has("from") && <Zone label={L("from")} text={v("from")} align="right" />}
        {has("date") && <Zone label={L("date")} text={v("date")} align="right" size="sm" />}
        {layout === "formal-letter" && has("to") && <Zone label={L("to")} text={v("to")} align="left" />}
        {has("greeting") && <Zone label={L("greeting")} text={v("greeting")} align="left" />}
        {layout === "formal-letter" && has("subject") && <Zone label={L("subject")} text={v("subject")} align="center" />}
        {body}
        {has("signoff") && <Zone label={L("signoff")} text={v("signoff")} align="left" />}
        {has("name") && <Zone label={L("name")} text={v("name")} align="left" size="sm" />}
      </div>
    );
  }
  if (layout === "email") {
    return (
      <div className="tl-sheet en-sheet en-email">
        <div className="en-mailhead">
          {has("to") && (
            <p>
              <b>To:</b> {v("to")}
            </p>
          )}
          {has("subject") && (
            <p>
              <b>Subject:</b> {v("subject")}
            </p>
          )}
        </div>
        {has("greeting") && <Zone label={L("greeting")} text={v("greeting")} align="left" />}
        {body}
        {has("signoff") && <Zone label={L("signoff")} text={v("signoff")} align="left" />}
        {has("name") && <Zone label={L("name")} text={v("name")} align="left" size="sm" />}
      </div>
    );
  }
  if (layout === "notice" || layout === "invitation") {
    return (
      <div className={`tl-sheet en-sheet ${layout === "notice" ? "poster" : "card"}`}>
        {has("org") && <Zone label={L("org")} text={v("org")} align="center" size="sm" />}
        {has("host") && <Zone label={L("host")} text={v("host")} align="center" size="sm" />}
        {has("heading") && <Zone label={L("heading")} text={v("heading")} align="center" size="lg" />}
        {has("title") && <Zone label={L("title")} text={v("title")} align="center" />}
        {has("body") && <Zone label={L("body")} text={v("body")} />}
        {has("details") && <Zone label={L("details")} text={v("details")} />}
        {extra.map((k) => (
          <Zone key={k} label={L(k)} text={v(k)} />
        ))}
        {has("contact") && <Zone label={L("contact")} text={v("contact")} />}
        <div className="en-sign">
          {has("name") && <Zone label={L("name")} text={v("name")} align="left" size="sm" />}
          {has("date") && <Zone label={L("date")} text={v("date")} align="right" size="sm" />}
        </div>
      </div>
    );
  }
  if (layout === "note") {
    return (
      <div className="tl-sheet en-sheet card">
        {has("date") && <Zone label={L("date")} text={v("date")} align="right" size="sm" />}
        {has("greeting") && <Zone label={L("greeting")} text={v("greeting")} align="left" />}
        {has("body") && <Zone label={L("body")} text={v("body")} />}
        {extra.map((k) => (
          <Zone key={k} label={L(k)} text={v(k)} />
        ))}
        {has("name") && <Zone label={L("name")} text={v("name")} align="left" size="sm" />}
      </div>
    );
  }
  if (layout === "article") {
    return (
      <div className="tl-sheet en-sheet news">
        {has("title") && <Zone label={L("title")} text={v("title")} align="center" size="lg" />}
        {has("name") && <Zone label={L("name")} text={v("name")} align="center" size="sm" />}
        {body}
      </div>
    );
  }
  if (layout === "dialogue") {
    return (
      <div className="tl-sheet en-sheet chat">
        {Object.keys(labels).map((k, i) => (
          <Zone key={k} label={L(k)} text={v(k)} align={i % 2 ? "right" : "left"} />
        ))}
      </div>
    );
  }
  // speech, announcement
  return (
    <div className="tl-sheet en-sheet speech">
      {has("greeting") && <Zone label={L("greeting")} text={v("greeting")} align="left" />}
      {body}
      {has("details") && <Zone label={L("details")} text={v("details")} />}
      {has("signoff") && <Zone label={L("signoff")} text={v("signoff")} align="left" />}
    </div>
  );
}

/** The builder's parts joined as plain text, in the layout's order (for the writing pad). */
export function layoutText(layout: EnLayout, values: LayoutValues, order: string[], labels: Record<string, string> = {}) {
  const placed = PLACED[layout];
  const keys = layout === "dialogue" ? order : [...placed.filter((k) => order.includes(k)), ...order.filter((k) => !placed.includes(k))];
  return keys
    .map((k) => {
      const t = values[k]?.trim() ?? "";
      if (!t) return "";
      if (layout === "email" && k === "to") return `To: ${t}`;
      if (layout === "email" && k === "subject") return `Subject: ${t}`;
      if (layout === "dialogue") return `${(labels[k] ?? k).replace(/\s*\(.*\)$/, "")}: ${t}`;
      return t;
    })
    .filter(Boolean)
    .join(layout === "dialogue" ? "\n" : "\n\n");
}
