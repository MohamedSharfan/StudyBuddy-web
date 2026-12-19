import Link from "@/components/ui/Link";
import React from "react";
import renderMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { MathsWidget, type MathsWidgetProps } from "./maths/MathsWidget";
import StepReveal from "./maths/StepReveal";
import { TamilActivity, type TamilBlock } from "./tamil/TamilActivity";
import { isNumberColumn } from "@/lib/tables";
import { FRACTIONS } from "./MathText";
import { ARABIC_RUN, isMostlyArabic, MARKERS, markerStyle } from "./ArabicText";

type HastNode = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: HastNode[] };

function textOf(node: HastNode | undefined): string {
  if (!node) return "";
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(textOf).join("");
}

/** Use the leading icon to select the label colour on the shared reading surface. */
function calloutClass(icon: string) {
  if (icon === "📌") return "tone-gold";
  if (icon === "📖") return "tone-lilac";
  if (["📝", "🎓"].includes(icon)) return "tone-violet";
  if (icon === "⚠") return "tone-rose";
  if (["💡", "✨"].includes(icon)) return "tone-green";
  return "";
}

/** "1.2 Proteins" → a small "1.2" badge, then the heading text. */
export function numberedHeading(children: React.ReactNode) {
  const parts = React.Children.toArray(children);
  const first = parts[0];
  const m = typeof first === "string" ? first.match(/^(\d+(?:\.\d+)*)\.?\s+(?=\S)/) : null;
  if (!m) return children;
  return (
    <>
      <span className="h-num">{m[1]}</span>
      <span>
        {(first as string).slice(m[0].length)}
        {parts.slice(1)}
      </span>
    </>
  );
}

function rehypeContentMarkers() {
  const iconPattern = new RegExp(Object.keys(MARKERS).sort((a, b) => b.length - a.length).join("|"), "gu");
  const visit = (node: HastNode) => {
    if (!node.children || node.tagName === "code" || node.tagName === "pre") return;
    const out: HastNode[] = [];
    for (const child of node.children) {
      if (child.type === "text" && child.value) {
        // Markdown emits both <br> and a newline for a hard break. The reader
        // preserves soft line breaks, so keeping both would add an empty line.
        if (out.at(-1)?.tagName === "br") child.value = child.value.replace(/^\n/, "");
        let last = 0;
        for (const match of child.value.matchAll(iconPattern)) {
          const index = match.index ?? 0;
          if (index > last) out.push({ type: "text", value: child.value.slice(last, index) });
          out.push({ type: "element", tagName: "span", properties: { dataContentIcon: match[0] }, children: [] });
          last = index + match[0].length;
        }
        if (last < child.value.length) out.push({ type: "text", value: child.value.slice(last) });
      } else {
        visit(child);
        out.push(child);
      }
    }
    node.children = out;
  };
  return (tree: HastNode) => visit(tree);
}

export function slugify(text: string) {
  return text
    .replace(/\*\*/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

function findAll(node: HastNode, tag: string, out: HastNode[] = []) {
  if (node.tagName === tag) out.push(node);
  for (const c of node.children ?? []) findAll(c, tag, out);
  return out;
}
const cellsOf = (row: HastNode) => (row.children ?? []).filter((c) => c.tagName === "td" || c.tagName === "th");

/**
 * Tables: each body cell gets its column heading as data-label, and tables with 3+ columns
 * get data-stack. On phones the CSS turns those rows into cards ("heading: value"), which
 * reads far better than squeezing many columns into a narrow screen.
 */
function rehypeTableLabels() {
  return (tree: HastNode) => {
    for (const table of findAll(tree, "table")) {
      const rows = findAll(table, "tr");
      if (!rows.length) continue;
      // Past papers mark multiple statements in a cell with literal <br> tags.
      // Recognise only the break itself, without enabling arbitrary HTML.
      for (const row of rows) {
        for (const cell of cellsOf(row)) {
          cell.children = cell.children?.map((node) =>
            node.type === "raw" && /^<br\s*\/?>$/i.test(node.value ?? "")
              ? { type: "element", tagName: "br", properties: {}, children: [] }
              : node,
          );
        }
      }
      const labels = cellsOf(rows[0]).map((c) => textOf(c).trim());
      // A cell can't be narrower than its longest word. If the longest words of all columns add up to
      // more than about 24 characters they can't sit side by side on a phone, so stack those too.
      const longestWords = labels.map((_, i) =>
        Math.max(0, ...rows.map((r) => Math.max(0, ...textOf(cellsOf(r)[i] ?? { type: "text" }).split(/\s+/).map((w) => w.length)))),
      );
      if (labels.length >= 3 || longestWords.reduce((a, b) => a + b, 0) > 24) table.properties = { ...table.properties, dataStack: "" };
      // A "No." column becomes a small number badge on each card.
      if (isNumberColumn(labels[0], rows.slice(1).map((row) => textOf(cellsOf(row)[0])))) {
        table.properties = { ...table.properties, dataNum: "" };
      }
      for (const row of rows.slice(1))
        cellsOf(row).forEach((cell, i) => {
          if (labels[i]) cell.properties = { ...cell.properties, dataLabel: labels[i] };
        });
    }
  };
}

/** Wraps Arabic words in <span class="ar-i" lang="ar"> so they use the Arabic font at a readable size. */
function rehypeArabicSpans() {
  const visit = (node: HastNode) => {
    if (node.tagName === "code" || node.tagName === "pre" || !node.children) return;
    const out: HastNode[] = [];
    for (const child of node.children) {
      if (child.type === "text" && child.value && ARABIC_RUN.test(child.value)) {
        child.value.split(ARABIC_RUN).forEach((part, i) => {
          if (!part) return;
          out.push(
            i % 2
              ? { type: "element", tagName: "span", properties: { className: ["ar-i"], lang: "ar" }, children: [{ type: "text", value: part }] }
              : { type: "text", value: part },
          );
        });
      } else {
        visit(child);
        out.push(child);
      }
    }
    node.children = out;
  };
  return (tree: HastNode) => visit(tree);
}

const BLANK_RUN = /([□☐▢◻⬜])/u;
const SYMBOL_RUN = new RegExp(`([${Object.keys(FRACTIONS).join("")}□☐▢◻⬜])`, "u");

/** ½ ⅓ ⅔ … are drawn as a small fraction (as in Maths), so they never depend on the font having them. */
function rehypeFractions() {
  const visit = (node: HastNode) => {
    if (node.tagName === "code" || node.tagName === "pre" || !node.children) return;
    const out: HastNode[] = [];
    for (const child of node.children) {
      if (child.type === "text" && child.value && SYMBOL_RUN.test(child.value)) {
        child.value.split(SYMBOL_RUN).forEach((part, i) => {
          if (!part) return;
          if (i % 2 === 0) return out.push({ type: "text", value: part });
          if (BLANK_RUN.test(part)) {
            out.push({
              type: "element",
              tagName: "span",
              properties: { className: ["m-blank"], role: "img", ariaLabel: "blank" },
              children: [{ type: "text", value: "?" }],
            });
            return;
          }
          const [n, d] = FRACTIONS[part];
          out.push({
            type: "element",
            tagName: "span",
            properties: { className: ["m-vfrac"], ariaLabel: `${n}/${d}` },
            children: [
              { type: "element", tagName: "sup", properties: {}, children: [{ type: "text", value: n }] },
              { type: "text", value: "⁄" },
              { type: "element", tagName: "sub", properties: {}, children: [{ type: "text", value: d }] },
            ],
          });
        });
      } else {
        visit(child);
        out.push(child);
      }
    }
    node.children = out;
  };
  return (tree: HastNode) => visit(tree);
}

const components: Components = {
  // ```graph {json}``` in the Mathematics notes is an interactive graph (see scripts/maths-widgets.mjs).
  pre({ node, children }) {
    const code = (node as HastNode | undefined)?.children?.[0];
    const className = code?.properties?.className;
    if (Array.isArray(className) && className.includes("language-sb-tamil")) {
      const block = JSON.parse(textOf(code)) as TamilBlock;
      if (block.kind === "reveal") {
        return (
          <details className="ta-reveal" lang="ta">
            <summary>{block.label}</summary>
            {markdownElements(block.markdown, false)}
          </details>
        );
      }
      return <TamilActivity {...block} />;
    }
    // ``````more: a collapsible "Go deeper" box. First line = its title, the rest is markdown (see scripts/maths-merge.mjs).
    if (Array.isArray(className) && className.includes("language-more")) {
      const text = textOf(code);
      const nl = text.indexOf("\n");
      return (
        <details className="m-more">
          <summary>{text.slice(0, nl).trim()}</summary>
          <div className="m-more-body">{markdownElements(text.slice(nl + 1), true)}</div>
        </details>
      );
    }
    // ````````steps: the working of a worked example, one step at a time (see scripts/maths-steps.mjs).
    if (Array.isArray(className) && className.includes("language-steps")) {
      const text = textOf(code);
      const nl = text.indexOf("\n");
      const items = text
        .slice(nl + 1)
        .split("\n=====\n")
        .map((block, i) => <React.Fragment key={i}>{markdownElements(block, true)}</React.Fragment>);
      const lang = text.slice(0, nl);
      return <StepReveal items={items} lang={lang.trim() === "ta" ? "ta" : "en"} />;
    }
    if (Array.isArray(className) && className.includes("language-graph")) {
      try {
        return <MathsWidget {...(JSON.parse(textOf(code)) as MathsWidgetProps)} />;
      } catch {
        return null;
      }
    }
    return <pre>{children}</pre>;
  },
  blockquote({ node, children }) {
    const marker = findAll(node as HastNode, "span").find((span) => span.properties?.dataContentIcon)?.properties?.dataContentIcon;
    const markerKey = typeof marker === "string" ? marker.replace(/\ufe0f/g, "") : "";
    return <blockquote className={calloutClass(markerKey)}>{children}</blockquote>;
  },
  p({ node, children }) {
    const text = textOf(node as HastNode);
    if (isMostlyArabic(text))
      return (
        <p className="ar" dir="rtl" lang="ar">
          {children}
        </p>
      );
    return <p>{children}</p>;
  },
  h2({ node, children }) {
    return <h2 id={slugify(textOf(node as HastNode))}>{numberedHeading(children)}</h2>;
  },
  h3({ node, children }) {
    return <h3 id={slugify(textOf(node as HastNode))}>{children}</h3>;
  },
  span({ node, children, ...rest }) {
    const props = node as HastNode | undefined;
    const classNames = props?.properties?.className;
    if (
      Array.isArray(classNames) &&
      classNames.includes("amsrm") &&
      textOf(props) === "□"
    )
      return (
        <span className="m-blank" role="img" aria-label="blank">
          ?
        </span>
      );
    const icon = props?.properties?.dataContentIcon;
    if (typeof icon === "string") {
      const Icon = MARKERS[icon] ?? MARKERS[icon.replace(/\ufe0f/g, "")];
      if (Icon) return <Icon {...markerStyle(icon)} aria-hidden="true" />;
    }
    // className, lang, aria-label and (for KaTeX maths) style come through as they are.
    return <span {...rest}>{children}</span>;
  },
  table({ node, children }) {
    const props = (node as HastNode | undefined)?.properties;
    const stack = props?.dataStack !== undefined;
    const num = props?.dataNum !== undefined;
    return (
      <div className="table-wrap">
        <table data-stack={stack ? "" : undefined} data-num={num ? "" : undefined}>
          {children}
        </table>
      </div>
    );
  },
  a({ href, children }) {
    if (href?.startsWith("/"))
      return (
        <Link href={href} className="text-cyan underline underline-offset-4">
          {children}
        </Link>
      );
    return (
      <a href={href} target="_blank" rel="noreferrer" className="text-cyan underline underline-offset-4">
        {children}
      </a>
    );
  },
  // History pictures carry dimensions in the hash; Mathematics notes use packaged SVGs.
  img({ src, alt }) {
    if (typeof src !== "string" || (!src.startsWith("/history/") && !src.startsWith("/maths/notes/") && !src.startsWith("/maths/ta/notes/"))) return null;
    if (src.startsWith("/maths/notes/") || src.startsWith("/maths/ta/notes/"))
      return (
        <span className="note-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" />
          {alt && <span className="note-figure-caption">{alt}</span>}
        </span>
      );
    const [url, size = ""] = src.split("#");
    const [w, h] = size.split("x").map(Number);
    return (
      <span className="note-figure">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={alt ?? ""} width={w || undefined} height={h || undefined} loading="lazy" decoding="async" />
        {alt && <span className="note-figure-caption">{alt}</span>}
      </span>
    );
  },
};

const remarkPlugins = [remarkGfm];
const rehypePlugins = [rehypeTableLabels, rehypeArabicSpans, rehypeFractions, rehypeContentMarkers];
/** Mathematics notes are written in LaTeX between $ signs (never in the other subjects, where $ is just a dollar sign). */
const mathRemarkPlugins = [remarkGfm, remarkMath];
// Last, so nothing above touches the maths. Tamil words inside \text{} have no KaTeX glyph and use the page font.
const mathRehypePlugins = [...rehypePlugins, [rehypeKatex, { throwOnError: false, strict: "ignore", output: "htmlAndMathml" }]] as typeof rehypePlugins;

/**
 * Turning markdown into page elements is the most expensive part of a notes page (about three quarters of its
 * server time), and the result only depends on the text. So each text is turned into elements once and kept:
 * the next student who opens the same notes gets the kept copy. React elements never change once made, so one
 * copy can be shared by every page. The kept copies are limited by total text size (least recently used go first).
 */
const rendered = new Map<string, React.ReactElement>();
let renderedChars = 0;
const MAX_RENDERED_CHARS = 4_000_000;

function markdownElements(source: string, math: boolean) {
  const cacheKey = math ? `\u0000m${source}` : source;
  const hit = rendered.get(cacheKey);
  if (hit) {
    // Most recently used goes last, so the oldest is dropped first.
    rendered.delete(cacheKey);
    rendered.set(cacheKey, hit);
    return hit;
  }
  const out = renderMarkdown(
    math
      ? { children: source, remarkPlugins: mathRemarkPlugins, rehypePlugins: mathRehypePlugins, components }
      : { children: source, remarkPlugins, rehypePlugins, components },
  );
  rendered.set(cacheKey, out);
  renderedChars += cacheKey.length;
  for (const [key] of rendered) {
    if (renderedChars <= MAX_RENDERED_CHARS) break;
    rendered.delete(key);
    renderedChars -= key.length;
  }
  return out;
}

export function Markdown({ children, className = "", size, math = false }: { children: string; className?: string; size?: number; math?: boolean }) {
  return (
    <div className={`prose-sb ${className}`} style={size ? ({ "--fs": `${size}rem` } as React.CSSProperties) : undefined}>
      {markdownElements(children, math)}
    </div>
  );
}
