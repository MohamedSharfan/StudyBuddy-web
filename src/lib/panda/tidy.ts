/**
 * Cleans up an AI Panda answer before it is shown (works on half-written answers too, while they stream in).
 * Panda is asked to write maths in plain Unicode, like our notes, but models sometimes still write LaTeX
 * (\[ … \], \frac{a}{b}, \times, ^\circ) and source numbers ([1]). Markdown would eat the backslashes and show
 * "[ \text{Arc length}= \frac{315}{360} … ]", so this turns them into readable text first:
 *   \[ \text{Arc length} = \frac{315}{360}\times 2\pi r \]  →  Arc length = 315/360 × 2πr
 */

const SYMBOLS: Record<string, string> = {
  times: "×", div: "÷", cdot: "·", ast: "×", pm: "±", mp: "∓",
  approx: "≈", simeq: "≈", sim: "~", neq: "≠", ne: "≠", equiv: "≡",
  leq: "≤", le: "≤", leqslant: "≤", geq: "≥", ge: "≥", geqslant: "≥", lt: "<", gt: ">",
  infty: "∞", degree: "°", circ: "°", prime: "′",
  therefore: "∴", because: "∵", implies: "⇒", Rightarrow: "⇒", rightarrow: "→", to: "→", Leftrightarrow: "⇔", leftarrow: "←",
  angle: "∠", measuredangle: "∠", triangle: "△", parallel: "∥", perp: "⊥", cong: "≅", propto: "∝",
  in: "∈", notin: "∉", subset: "⊂", subseteq: "⊆", cup: "∪", cap: "∩", emptyset: "∅", varnothing: "∅",
  sum: "Σ", int: "∫", partial: "∂", nabla: "∇", ldots: "…", cdots: "…", dots: "…",
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", theta: "θ", vartheta: "θ",
  lambda: "λ", mu: "μ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", varphi: "φ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Omega: "Ω",
  percent: "%", "%": "%", "$": "$", "&": "&", "#": "#", "_": "_", "{": "{", "}": "}",
};

const SUP: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "+": "⁺", "-": "⁻", "−": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", i: "ⁱ", x: "ˣ", y: "ʸ",
};
const SUB: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
  "+": "₊", "-": "₋", "=": "₌", "(": "₍", ")": "₎", n: "ₙ", m: "ₘ", x: "ₓ",
};

/** a^{2} → a², or a^(2x+1) when a character has no superscript form. */
function script(text: string, map: Record<string, string>, mark: string) {
  const all = [...text].every((c) => map[c]);
  if (all) return [...text].map((c) => map[c]).join("");
  return text.length === 1 ? `${mark}${text}` : `${mark}(${text})`;
}

/** Wraps a fraction part in brackets when it is more than one number or letter: (a+b)/2. */
const part = (s: string) => {
  const t = s.trim();
  return /^[\w.²³°πθ√]+$/u.test(t) ? t : `(${t})`;
};

/**
 * One piece of LaTeX → plain Unicode text. `math` is true inside \( … \) or \[ … \], where spaces after a
 * command don't count (2\pi r → 2πr); on a plain sentence they are kept (\theta is → θ is).
 */
function texToText(tex: string, math = true): string {
  let s = tex;
  s = s.replace(/\\(?:text|mathrm|textbf|mathbf|textit|mathit|operatorname|mbox)\s*\{([^{}]*)\}/g, "$1");
  s = s.replace(/\\(?:left|right|big|Big|bigg|Bigg)\s*([()[\]|.]|\\[{}])/g, (_, b: string) => (b === "." ? "" : b.replace("\\", "")));
  s = s.replace(/\^\s*(?:\{\s*\\circ\s*\}|\\circ)/g, "°");
  const symbol = math ? /\\([A-Za-z]+)\s*/g : /\\([A-Za-z]+)/g;
  s = s.replace(symbol, (m, name: string) => SYMBOLS[name] ?? m);
  // Fractions and roots, innermost first, until none are left.
  for (let i = 0; i < 6; i++) {
    const before = s;
    s = s.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, a: string, b: string) => `${part(a)}/${part(b)}`);
    s = s.replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, (_, n: string, x: string) => `${script(n, SUP, "^")}√${part(x)}`);
    s = s.replace(/\\sqrt\s*\{([^{}]*)\}/g, (_, x: string) => `√${part(x)}`);
    s = s.replace(/\\(?:overline|bar)\s*\{([^{}]*)\}/g, "$1\u0304");
    s = s.replace(/\\(?:hat|widehat)\s*\{([^{}]*)\}/g, "$1\u0302");
    if (s === before) break;
  }
  s = s.replace(/\\([A-Za-z]+|[%$&#_{}])/g, (m, name: string) => SYMBOLS[name] ?? (/^[A-Za-z]+$/.test(name) ? "" : name));
  s = s.replace(/\^\{([^{}]*)\}|\^(\S)/g, (_, a?: string, b?: string) => script((a ?? b)!, SUP, "^"));
  s = s.replace(/_\{([^{}]*)\}|_([0-9a-z])(?![a-z])/g, (_, a?: string, b?: string) => script((a ?? b)!, SUB, "_"));
  s = s.replace(/\\[,;:!> ]|~/g, " ").replace(/\\\\/g, " ");
  s = s.replace(/[{}]/g, "");
  return s.replace(/[ \t]+/g, " ").replace(/[ \t]*([×÷=≈])[ \t]*/g, " $1 ").trim();
}

export function tidyAnswer(md: string): string {
  let s = md;
  // Display maths on its own line: \[ … \] and $$ … $$ (an unfinished one while streaming waits for its end).
  s = s.replace(/\\\[([\s\S]*?)\\\]|\$\$([\s\S]*?)\$\$/g, (_, a?: string, b?: string) => `\n\n${texToText((a ?? b)!)}\n\n`);
  // Inline maths: \( … \) and $ … $ (only when it really is maths, so "Rs. 50 or $5" stays as it is).
  s = s.replace(/\\\(([\s\S]*?)\\\)/g, (_, a: string) => texToText(a));
  s = s.replace(/\$([^$\n]+?)\$/g, (m, a: string) => (/[\\^_{}]/.test(a) ? texToText(a) : m));
  // LaTeX written without any delimiters: \frac{…}{…}, \times, \pi, 90^\circ …
  if (/\\[A-Za-z]+|\^\\circ/.test(s)) s = s.replace(/[^\n]*(?:\\[A-Za-z]+|\^\\circ)[^\n]*/g, (line) => texToText(line, false));
  // Source numbers ([1], [2][3], "– [1]"): the sources are shown as links under the answer instead.
  s = s.replace(/[ \t]*[–—-]?[ \t]*(?:\[\d{1,2}\](?!\())+/g, "");
  return s.replace(/\n{3,}/g, "\n\n").trim();
}
