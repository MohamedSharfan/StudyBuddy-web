# Mathematics Notes (English medium): Technical Structure

This document describes the files in this package and the format of the notes data. It describes a generic, self-contained format. It does **not** claim direct compatibility with any particular platform's import system. A platform importing these files will likely need a small adapter that maps the fields below to its own data model.

## 1. Package contents

```
Mathematics_English_Medium_Notes.zip
├── Mathematics_English_Foundation_Notes.json   # Foundation pathway, all 57 chapters
├── Mathematics_English_Standard_Notes.json     # Standard pathway, all 57 chapters
├── Coverage_Audit.md                           # books, chapter/heading coverage, page refs, issues, validation
├── Technical_Structure.md                      # this file
└── assets/
    ├── g10/ch01/ … g10/ch32/                   # SVG diagrams for Grade 10 chapters
    └── g11/ch01/ … g11/ch25/                   # SVG diagrams for Grade 11 chapters
```

Each pathway file is complete on its own. Both files use the same `assets/` folder. Some diagrams appear in both pathways.

## 2. JSON schema

Each file is UTF-8 JSON with this top-level object:

| Field | Type | Meaning |
|---|---|---|
| `schema_version` | string | `"1.0"` |
| `subject` | string | `"Mathematics"` |
| `medium` / `medium_code` | string | `"English"` / `"en"` |
| `pathway` / `pathway_code` | string | `"Foundation"` / `"foundation"`, or `"Standard"` / `"standard"` |
| `section` | string | `"Notes"` |
| `generated_on` | string | ISO date |
| `content_format` | object | Describes the body, maths and image conventions (see section 3) |
| `source_textbooks` | string[] | The five official textbooks used |
| `grades` | object[] | One entry per grade, in order 10, 11 |

Each item in `grades` has `grade` (integer) and `chapters` (array, in official chapter order). Each chapter is an object:

| Field | Type | Meaning |
|---|---|---|
| `chapter_id` | string | Stable, unique id: `math-en-<pathway>-g<grade>-ch<NN>`, e.g. `math-en-standard-g11-ch25` |
| `grade` | integer | 10 or 11 |
| `chapter_number` | integer | Official chapter number |
| `chapter_title` | string | Official chapter title |
| `pathway` / `medium` | string | Repeated for convenience when chapters are handled separately |
| `textbook_reference` | object | `{ "book": "Grade 11 Part 3", "start_page": 128 }`, the printed page number |
| `outline` | string[] | The chapter's level-2 (`##`) headings, in order, for building a table of contents |
| `assets` | string[] | Every image path used by this chapter, relative to the package root |
| `word_count` | integer | Approximate word count of `content_markdown` |
| `content_markdown` | string | The full notes for the chapter |

Matching chapters in the two pathways share the same grade and chapter number. Only the `chapter_id` pathway segment differs.

## 3. Content format

**Text:** CommonMark Markdown with GitHub-flavoured tables.

- The content has no level-1 heading. The chapter title is stored in metadata.
- Sections use `##`; sub-sections use `###` and `####`.
- Numbered textbook sections keep the official number at the start of the heading, e.g. `## 25.2 Solving problems using a grid`. Unnumbered textbook sections (activities, theorem proofs, named constructions, reviews) keep the textbook's name.
- Worked examples follow directly after the concept they illustrate.

**Maths:** LaTeX inside `$…$` (inline) and `$$…$$` (display). Only commands supported by both KaTeX and MathJax are used, such as `\frac`, `\sqrt`, `\times`, `\angle`, `\triangle`, `\overline`, `\begin{aligned}`, `\begin{pmatrix}` and `\cup`/`\cap`. A literal currency or dollar sign is written `\$`. Recommended KaTeX auto-render options:

```js
renderMathInElement(el, { delimiters: [
  { left: '$$', right: '$$', display: true },
  { left: '$',  right: '$',  display: false } ], throwOnError: false });
```

Render the Markdown first, so that `_` and `*` inside maths are not treated as emphasis. Alternatively, use a Markdown parser with a math extension (e.g. markdown-it + markdown-it-katex, remark-math + rehype-katex).

**Callouts:** these are blockquotes whose first words are in bold:

| Lead text | Purpose |
|---|---|
| `> **Common mistake:**` | a typical error and how to avoid it |
| `> **Tip:**` | a method shortcut or exam advice |
| `> **Check your understanding N**` | short questions, with answers in the same block |
| `> **Real life:**` | an everyday application |
| `> **Note:**` | extra clarification |
| `> **Theorem:**` | the statement of a theorem |

To give these blocks their own styling, a renderer can detect the bold lead text.

**Images:** these use standard Markdown syntax, e.g. `![Tree diagram for two draws with replacement](assets/g11/ch25/tree_replacement.svg)`.

- Paths are relative to the package root. Rewrite the `assets/` prefix to your CDN or storage URL when importing.
- Every image has descriptive alt text.
- Every SVG is self-contained (no external fonts, scripts or links) and has a `viewBox`, so it scales cleanly.
- Every SVG also has an invisible `<title>` element for accessibility.

## 4. Pathways

- **Foundation** starts from zero. It uses short steps, every line of working, plain-language explanations, more examples at the basic level and frequent checks.
- **Standard** gives complete understanding at a faster pace. It adds harder worked examples, proofs, multi-step and exam-style applications.

Both pathways cover every numbered and named section of the syllabus (see Coverage_Audit.md).

## 5. Validation performed

- Heading coverage was checked against a per-chapter manifest taken from the textbooks.
- Every image path was checked to exist. There are no unreferenced SVGs.
- Alt text, LaTeX delimiter balance, absence of placeholders and absence of H1 were all checked.
- The JSON was checked to parse.
- All worked examples and answers were recomputed independently. All diagrams were rendered and inspected visually.

Results are in Coverage_Audit.md.
