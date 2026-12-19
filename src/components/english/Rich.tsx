import { Fragment, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";

/**
 * English study text: **bold**, _italic_, "➜" drawn as the notes' arrow icon, line breaks kept.
 * Plain text otherwise (no HTML), so it is safe for any content string. Works on the server and in the browser.
 */
export function Rich({ text, className }: { text: string; className?: string }) {
  const lines = String(text ?? "").split("\n");
  const out = lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {inline(line)}
    </Fragment>
  ));
  return className ? <span className={className}>{out}</span> : <>{out}</>;
}

/** Paragraphs separated by a blank line, each as a <p>. */
export function RichParagraphs({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {String(text ?? "")
        .split(/\n{2,}/)
        .filter((p) => p.trim())
        .map((p, i) => (
          <p key={i} className={className}>
            <Rich text={p} />
          </p>
        ))}
    </>
  );
}

function inline(s: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|(?<![\w])_([^_]+)_(?![\w])|➜/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) parts.push(s.slice(last, m.index));
    if (m[1] !== undefined) parts.push(<strong key={k++}>{m[1]}</strong>);
    else if (m[2] !== undefined) parts.push(<em key={k++}>{m[2]}</em>);
    else parts.push(<ArrowRight key={k++} size="1em" className="flow-arrow" aria-label="becomes" />);
    last = re.lastIndex;
  }
  if (last < s.length) parts.push(s.slice(last));
  return parts;
}

/** The text with the formatting marks removed (for aria labels and speech). */
export const plainText = (s: string) => String(s ?? "").replace(/\*\*|(?<![\w])_|_(?![\w])/g, "").replace(/➜/g, "becomes");
