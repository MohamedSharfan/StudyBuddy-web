# Mathematics Notes (Tamil medium): Technical Structure

This document describes the files in this package and the format of the notes data. The format is generic and self-contained. It does **not** claim direct compatibility with any particular platform's import system; a platform importing these files will likely need a small adapter that maps the fields below to its own data model.

## 1. Package contents

```
Mathematics_Tamil_Medium_Notes.zip
├── Mathematics_Tamil_Foundation_Notes.json   # Foundation (அடிப்படை) pathway, all 57 chapters
├── Mathematics_Tamil_Standard_Notes.json     # Standard (நியமம்) pathway, all 57 chapters
├── Coverage_Audit.md                         # books, chapter/heading coverage, page refs, issues, validation
├── Technical_Structure.md                    # this file
└── assets/
    ├── g10/ch01/ … g10/ch32/                 # SVG diagrams (Tamil labels) for Grade 10 chapters
    └── g11/ch01/ … g11/ch25/                 # SVG diagrams (Tamil labels) for Grade 11 chapters
```

Each pathway file is complete on its own. Both files use the same `assets/` folder, and some diagrams appear in both pathways.

## 2. JSON schema

Each file is UTF-8 JSON (Tamil text is stored as Unicode characters, not escapes) with this top-level object:

| Field | Type | Meaning |
|---|---|---|
| `schema_version` | string | `"1.0"` |
| `subject` / `subject_local` | string | `"Mathematics"` / `"கணிதம்"` |
| `medium` / `medium_code` | string | `"Tamil"` / `"ta"` |
| `pathway` / `pathway_code` / `pathway_local` | string | `"Foundation"` / `"foundation"` / `"அடிப்படை"`, or `"Standard"` / `"standard"` / `"நியமம்"` |
| `section` | string | `"Notes"` |
| `generated_on` | string | ISO date |
| `content_format` | object | Describes the body, maths and image conventions (see section 3) |
| `source_textbooks` | string[] | The five official Tamil-medium textbooks used |
| `grades` | object[] | One entry per grade, in order 10, 11 |

Each item in `grades` has `grade` (integer) and `chapters` (array, in official chapter order). Each chapter is an object:

| Field | Type | Meaning |
|---|---|---|
| `chapter_id` | string | Stable, unique id: `math-ta-<pathway>-g<grade>-ch<NN>`, e.g. `math-ta-standard-g11-ch25` |
| `grade` | integer | 10 or 11 |
| `chapter_number` | integer | Official chapter number |
| `chapter_title` | string | Official Tamil chapter title, e.g. `"நிகழ்தகவு"` |
| `pathway` / `medium` | string | Repeated for convenience when chapters are handled separately |
| `textbook_reference` | object | `{ "book": "தரம் 11 பகுதி III", "start_page": 134 }`, the printed page number in the Tamil-medium book |
| `outline` | string[] | The chapter's level-2 (`##`) headings, in order, for building a table of contents |
| `assets` | string[] | Every image path used by this chapter, relative to the package root |
| `word_count` | integer | Approximate word count of `content_markdown` |
| `content_markdown` | string | The full notes for the chapter |

Matching chapters in the two pathways share the same grade and chapter number; only the `chapter_id` pathway segment differs. The Tamil files use the same schema and the same chapter numbering as the English-medium package, so the two media can be linked by grade and chapter number.

## 3. Content format

**Text:** CommonMark Markdown with GitHub-flavoured tables, written in Sri Lankan school Tamil using the terms of the Tamil-medium textbooks.

- The content has no level-1 heading. The chapter title is stored in metadata.
- Sections use `##`; sub-sections use `###` and `####`.
- Numbered textbook sections keep the official number at the start of the heading, e.g. `## 25.2 நெய்யரியைப் பயன்படுத்திப் பிரசினங்களைத் தீர்த்தல்`. Unnumbered textbook sections (activities, proofs, named constructions, reviews) keep the textbook's Tamil name.
- Worked examples (`### உதாரணம் N`) follow directly after the concept they illustrate; working starts with `**தீர்வு:**` (solution) or `**நிறுவல்:**` (proof).
- Western digits 0–9 are used; units stay in Latin letters (cm, m, kg, km/h); currency is written ரூ.

**Maths:** LaTeX inside `$…$` (inline) and `$$…$$` (display). Only commands supported by both KaTeX and MathJax are used. Tamil words inside formulas are wrapped in `\text{…}` or `\textbf{…}`; variable letters stay Latin ($x$, $A$, $P$). A literal dollar sign is written `\$`. Recommended KaTeX auto-render options:

```js
renderMathInElement(el, { delimiters: [
  { left: '$$', right: '$$', display: true },
  { left: '$',  right: '$',  display: false } ], throwOnError: false });
```

Render the Markdown first, so that `_` and `*` inside maths are not treated as emphasis, or use a Markdown parser with a maths extension (e.g. markdown-it + markdown-it-katex, remark-math + rehype-katex). Make sure the page has a Tamil-capable font (e.g. Noto Sans Tamil, Latha, Nirmala UI) so that `\text{…}` content and the body text display correctly.

**Callouts:** these are blockquotes whose first words are in bold:

| Lead text | Meaning |
|---|---|
| `> **பொதுவான தவறு:**` | Common mistake: a typical error and how to avoid it |
| `> **உதவிக் குறிப்பு:**` | Tip: a method shortcut or exam advice |
| `> **புரிதலைச் சோதிப்போம் N**` … `> **விடைகள்:**` | Check your understanding N, with the answers in the same block |
| `> **அன்றாட வாழ்வில்:**` | Real life: an everyday application |
| `> **குறிப்பு:**` | Note: extra clarification (definitions are marked `(வரைவிலக்கணம்)` at the start) |
| `> **தேற்றம்:**` | Theorem: the statement of a theorem (a converse is marked `(மறுதலை)`) |

A renderer can detect the bold lead text to give these blocks their own styling. Each chapter ends with `## பொழிப்பு` (summary).

**Images:** standard Markdown syntax with Tamil alt text, e.g. `![திரும்ப இட்டு எடுத்தலுக்கான மரவரிப்படம்](assets/g11/ch25/tree_replacement.svg)`.

- Paths are relative to the package root. Rewrite the `assets/` prefix to your CDN or storage URL when importing.
- Every SVG is self-contained (no scripts or external links), has a `viewBox` so it scales cleanly, and has an invisible Tamil `<title>` for accessibility.
- SVG labels are in Tamil and use the font stack `Arial, 'Noto Sans Tamil', 'Latha', 'Nirmala UI', 'Lohit Tamil', sans-serif`. Fonts are not embedded, so the displaying device needs one of these Tamil fonts (all current Android, iOS, Windows and macOS systems include one).

## 4. Pathways

- **Foundation (அடிப்படை)** starts from zero. It uses short steps, every line of working, plain-language explanations, more examples at the basic level and frequent checks.
- **Standard (நியமம்)** gives complete understanding at a faster pace. It adds harder worked examples, proofs, multi-step and exam-style applications.

Both pathways cover every numbered and named section of the syllabus (see Coverage_Audit.md).

## 5. Validation performed

- Heading coverage was checked against a per-chapter manifest taken from the Tamil textbooks.
- Every image path was checked to exist, and there are no unreferenced SVGs.
- Alt text, LaTeX delimiter balance, absence of placeholders, absence of H1 and absence of untranslated English prose were all checked.
- Every LaTeX expression was rendered with KaTeX without errors.
- Every Tamil SVG was rendered in a browser and checked for labels leaving the drawing or overlapping.
- The JSON was checked to parse.

Results are in Coverage_Audit.md.
