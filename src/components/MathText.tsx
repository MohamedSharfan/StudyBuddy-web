import { Fragment, type ReactNode } from "react";
import { Check, X } from "lucide-react";

/**
 * Mathematics text, written in plain Unicode ("x² + 2x", "AB̂C = 90°", "[2 8; 0 4]", "2̄.3010").
 * No LaTeX: this only makes the Unicode read well on every phone.
 *  - superscripts and subscripts (² ⁿ ₁ ₙ …) become real <sup>/<sub>, so x² and x⁴ look the same
 *  - fractions such as ½ ⅓ ⅝ are drawn the same way, whatever the font has
 *  - an angle hat (B̂, Ĉ) and a bar (2̄, x̄) sit exactly over their letter
 *  - matrices "[a b; c d]" and "(a b ; c d)" become a grid with square or round brackets
 *  - ① ② ③, Ⓐ Ⓑ Ⓒ, ✓ and ✗ are drawn so they never fall back to a missing glyph
 *  - □ (a blank the student fills in: "(x + □)² … → □ = 4") becomes a drawn box, not a font's square
 * Symbols such as √ π θ ∠ △ ∥ ≤ ⇒ use the Noto Sans Math font (see .math-text in globals.css).
 */

const SUP: Record<string, string> = {
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
  "⁺": "+", "⁻": "−", "⁼": "=", "⁽": "(", "⁾": ")", "ⁿ": "n", "ⁱ": "i",
  "ˣ": "x", "ʸ": "y", "ᵃ": "a", "ᵇ": "b", "ᶜ": "c", "ᵈ": "d", "ᵉ": "e", "ᵏ": "k", "ᵐ": "m", "ᵖ": "p", "ᵗ": "t",
  "ᶠ": "f", "ᵍ": "g", "ʰ": "h", "ʲ": "j", "ˡ": "l", "ᵒ": "o", "ʳ": "r", "ˢ": "s", "ᵘ": "u", "ᵛ": "v", "ʷ": "w", "ᶻ": "z",
  "ᴬ": "A", "ᴮ": "B", "ᴰ": "D", "ᴱ": "E", "ᴳ": "G", "ᴴ": "H", "ᴵ": "I", "ᴶ": "J", "ᴷ": "K", "ᴸ": "L", "ᴹ": "M", "ᴺ": "N",
  "ᴼ": "O", "ᴾ": "P", "ᴿ": "R", "ᵀ": "T", "ᵁ": "U", "ᵂ": "W",
};
const SUB: Record<string, string> = {
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
  "₊": "+", "₋": "−", "₌": "=", "₍": "(", "₎": ")", "ₐ": "a", "ₑ": "e", "ₓ": "x", "ₙ": "n", "ₘ": "m", "ₖ": "k",
  "ₕ": "h", "ᵢ": "i", "ⱼ": "j", "ₗ": "l", "ₒ": "o", "ₚ": "p", "ᵣ": "r", "ₛ": "s", "ₜ": "t", "ᵤ": "u", "ᵥ": "v",
};
export const FRACTIONS: Record<string, [string, string]> = {
  "½": ["1", "2"], "⅓": ["1", "3"], "⅔": ["2", "3"], "¼": ["1", "4"], "¾": ["3", "4"], "⅕": ["1", "5"], "⅖": ["2", "5"],
  "⅗": ["3", "5"], "⅘": ["4", "5"], "⅙": ["1", "6"], "⅚": ["5", "6"], "⅐": ["1", "7"], "⅛": ["1", "8"], "⅜": ["3", "8"],
  "⅝": ["5", "8"], "⅞": ["7", "8"], "⅑": ["1", "9"], "⅒": ["1", "10"],
};
const CIRCLED: Record<string, string> = Object.fromEntries([
  // ① … ⑳
  ...Array.from({ length: 20 }, (_, n) => [String.fromCodePoint(0x2460 + n), String(n + 1)]),
  // Ⓐ … Ⓩ and ⓐ … ⓩ
  ...Array.from({ length: 26 }, (_, n) => [String.fromCodePoint(0x24b6 + n), String.fromCharCode(65 + n)]),
  ...Array.from({ length: 26 }, (_, n) => [String.fromCodePoint(0x24d0 + n), String.fromCharCode(97 + n)]),
]);
/** Squares used as "the blank you fill in" */
const BLANKS = new Set(["□", "☐", "▢", "◻", "⬜"]);
// Capital letters with a circumflex are angle names here (BÂC = 90°): drawn like any other hatted letter.
const HATTED: Record<string, string> = { "Â": "A", "Ê": "E", "Î": "I", "Ô": "O", "Û": "U", "Ĉ": "C", "Ĝ": "G", "Ĥ": "H", "Ĵ": "J", "Ŝ": "S", "Ŵ": "W", "Ŷ": "Y", "Ẑ": "Z" };
const HAT = "̂";
const BAR = "̄";

/** One line of text → inline nodes (no matrices). */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  let plain = "";
  const flush = () => {
    if (plain) out.push(plain);
    plain = "";
  };
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const k = `${key}-${i}`;
    if (SUP[ch]) {
      flush();
      let run = "";
      while (i < chars.length && SUP[chars[i]]) run += SUP[chars[i++]];
      i--;
      out.push(<sup key={k} className="m-sup">{run}</sup>);
    } else if (SUB[ch]) {
      flush();
      let run = "";
      while (i < chars.length && SUB[chars[i]]) run += SUB[chars[i++]];
      i--;
      out.push(<sub key={k} className="m-sub">{run}</sub>);
    } else if (FRACTIONS[ch]) {
      flush();
      const [n, d] = FRACTIONS[ch];
      out.push(
        <span key={k} className="m-vfrac" aria-label={`${n}/${d}`}>
          <sup>{n}</sup>⁄<sub>{d}</sub>
        </span>,
      );
    } else if (CIRCLED[ch]) {
      flush();
      out.push(<span key={k} className="m-circled">{CIRCLED[ch]}</span>);
    } else if (BLANKS.has(ch)) {
      flush();
      out.push(
        <span key={k} className="m-blank" role="img" aria-label="blank">
          ?
        </span>,
      );
    } else if (ch === "✓" || ch === "✗") {
      flush();
      const Icon = ch === "✓" ? Check : X;
      out.push(<Icon key={k} size="1em" strokeWidth={3} className={`m-mark ${ch === "✓" ? "text-gold" : "text-lilac"}`} aria-label={ch === "✓" ? "tick" : "cross"} />);
    } else if (HATTED[ch] || chars[i + 1] === HAT) {
      flush();
      const base = HATTED[ch] ?? ch;
      if (!HATTED[ch]) i++;
      out.push(<span key={k} className="m-hat">{base}</span>);
    } else if (chars[i + 1] === BAR) {
      flush();
      i++;
      out.push(<span key={k} className="m-bar">{ch}</span>);
    } else if (ch === HAT || ch === BAR) {
      // a stray mark with nothing before it: drop it rather than show a dotted circle
    } else plain += ch;
  }
  flush();
  return out;
}

const ENTRY = /^[−-]?(?:\d+(?:\.\d+)?|[a-zA-Z])$/;

/** "a b; c d" → [["a","b"],["c","d"]] when it is a clean matrix, otherwise null. */
function matrixRows(inner: string, allowRow: boolean): string[][] | null {
  const rows = inner.split(";").map((r) => r.trim());
  if (rows.some((r) => !r)) return null;
  if (rows.length === 1 && !allowRow) return null;
  // Entries that contain spaces ("ae + bg") are separated by two or more spaces.
  const wide = rows.some((r) => /\s{2,}/.test(r));
  const cells = rows.map((r) => r.split(wide ? /\s{2,}/ : /\s+/));
  const cols = cells[0].length;
  if (cells.some((r) => r.length !== cols)) return null;
  if (rows.length === 1 && (cols < 2 || !cells[0].every((c) => ENTRY.test(c)))) return null;
  if (!wide && !cells.flat().every((c) => ENTRY.test(c) || /^[−-]?\d+\/\d+$/.test(c))) return null;
  return cells;
}

function Matrix({ rows, k, round }: { rows: string[][]; k: string; round: boolean }) {
  return (
    <span className={`m-matrix ${round ? "m-matrix-round" : ""}`} role="math" aria-label={`matrix [${rows.map((r) => r.join(" ")).join("; ")}]`}>
      <span className="m-matrix-grid" style={{ gridTemplateColumns: `repeat(${rows[0].length}, auto)` }}>
        {rows.flatMap((r, ri) => r.map((c, ci) => <span key={`${k}-${ri}-${ci}`}>{inline(c, `${k}-${ri}-${ci}`)}</span>))}
      </span>
    </span>
  );
}

/** Bracketed groups: "[a b; c d]" (English medium) and "(a b ; c d)" (Tamil medium). */
const GROUP = /\[([^[\]()]+)\]|\(([^[\]()]+)\)/g;
/** Does the line hold a real matrix (with rows), not just a bracket that has a semicolon in it? */
const hasMatrix = (text: string) => [...text.matchAll(GROUP)].some((m) => (m[1] ?? m[2]).includes(";") && matrixRows(m[1] ?? m[2], false));

/** One line → nodes: **bold** parts (Science notes use them) become <strong>, the rest goes through mathsLine. */
function line(text: string, key: string): ReactNode[] {
  if (!text.includes("**")) return mathsLine(text, key);
  return text.split(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g).flatMap<ReactNode>((part, i) =>
    i % 2 ? [<strong key={`${key}-b${i}`}>{mathsLine(part, `${key}-b${i}`)}</strong>] : part ? mathsLine(part, `${key}-p${i}`) : [],
  );
}

/** One line → nodes, with matrices drawn as grids. */
function mathsLine(text: string, key: string): ReactNode[] {
  // Row matrices "[3 1]" only count when the same line has a real matrix ("[3 1] × [2; 5]").
  const allowRow = hasMatrix(text);
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(GROUP)) {
    // A round-bracket row of numbers only ("(4 7) − (1 9)") is a matrix too; "(20 m)" is not.
    const numbersOnly = m[2] !== undefined && /^[−-]?\d+(?:\.\d+)?(?: +[−-]?\d+(?:\.\d+)?)+$/.test(m[2].trim());
    const rows = matrixRows(m[1] ?? m[2], allowRow || numbersOnly);
    if (!rows) continue;
    const at = m.index ?? 0;
    if (at > last) out.push(...inline(text.slice(last, at), `${key}-t${at}`));
    out.push(<Matrix key={`${key}-m${at}`} rows={rows} k={`${key}-m${at}`} round={m[2] !== undefined} />);
    last = at + m[0].length;
  }
  if (last < text.length) out.push(...inline(text.slice(last), `${key}-t${last}`));
  return out;
}

/** Once matrices are drawn as grids, the authoring hint "(rows separated by semicolons)" is no longer needed. */
function dropRowHint(text: string) {
  return hasMatrix(text) ? text.replace(/\s*\(rows separated by (?:a )?semicolons?\)/g, "") : text;
}

/**
 * Inline maths text. Line breaks in the text are kept.
 * Use `block` for longer text: each line becomes its own paragraph.
 */
export function MathText({ text, block = false, className }: { text: string; block?: boolean; className?: string }) {
  const lines = dropRowHint(text ?? "").split("\n");
  if (block)
    return (
      <div className={`math-text ${className ?? ""}`}>
        {lines.map((l, i) => (l.trim() ? <p key={i} className="m-line">{line(l, String(i))}</p> : <div key={i} className="h-2" />))}
      </div>
    );
  return (
    <span className={`math-text ${className ?? ""}`}>
      {lines.map((l, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line(l, String(i))}
        </Fragment>
      ))}
    </span>
  );
}
