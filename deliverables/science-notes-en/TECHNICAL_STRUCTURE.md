# Technical structure — StudyBuddy Science Notes (English medium)

This document describes how the Grade 10–11 Science notes are written, built, checked and packaged, and the exact shape of every output file.

## 1. Files in the package

```
Science_English_Medium_Notes/
  Science_English_Foundation_Notes.json   all 35 chapters, Foundation pathway (schema 2.0.0)
  Science_English_Standard_Notes.json     all 35 chapters, Standard pathway (schema 2.0.0)
  image_manifest.json                     one entry per diagram used by the notes (schema 1.1.0)
  assets/images/g10/cNN/*.svg             original SVG diagrams, Grade 10
  assets/images/g11/cNN/*.svg             original SVG diagrams, Grade 11
  COVERAGE_AUDIT.md                       textbooks, page references, coverage, validation, limitations
  TECHNICAL_STRUCTURE.md                  this file
```

Every `image_ref` in the notes is an `asset_id` in `image_manifest.json`. Its file is at the manifest's `relative_path`, relative to the package folder.

## 2. Where things live in the repository

| Path | Contents |
|---|---|
| `content/science-notes-src/en/g10/cNN_foundation.sbn`, `cNN_standard.sbn` (and `g11/`) | Notes source, one file per chapter and pathway (70 files) |
| `content/science-notes-src/en/images.json` | Metadata for every diagram made for the notes (description, alt text, topic, reference) |
| `content/science-notes-src/en/coverage.json` | Per-chapter coverage record: book, printed/PDF pages, headings checked, unreadable pages, flags |
| `content/science-notes-src/svg/*.py`, `svglib.py` | Python scripts that draw the SVG diagrams into `public/science/gG/cNN/` |
| `content/science-notes-src/build_notes.py` | Parser, validator and builder |
| `content/science-notes-src/make_audit.py` | Writes `COVERAGE_AUDIT.md` |
| `content/science-notes-src/addcov.py`, `addimg.py` | Helpers that add entries to `coverage.json` / `images.json` |
| `content/science-notes-src/PROGRESS.md` | Chapter-by-chapter progress record |
| `content/science-ol-en/Science_G{10,11}_EN_Notes/data/*.json` | Site notes files (schema 1.1.0), updated by the builder |
| `public/science/gG/cNN/*.svg` | Diagrams as served by the site |
| `deliverables/science-notes-en/` | Delivery files and the ZIP |

## 3. Source format (`.sbn`)

Plain UTF-8 text. Scientific notation uses Unicode (H₂O, 10⁻³, →, ⇌, °C, Ω, ×, √); there is no LaTeX. `**bold**` is kept as-is for the site's text renderer. Lines starting with `%%` are comments.

### 3.1 Sections

| Line | Meaning |
|---|---|
| `@intro` | then `learn:` (repeatable), `why:`, `after:` lines |
| `@before` | "Before you begin" blocks (prerequisites, recall) |
| `@topic N Title` | an official topic. `N` must equal the official topic number; the title is checked against the official chapter list |
| `@summary` | then `sum:`, `formula:`, `exam:`, `check:` lines (each repeatable) |

### 3.2 Blocks inside `@before` and `@topic`

Plain paragraphs become `text` blocks. A run of lines starting with `- ` inside prose becomes a `bullets` block. A directive line starts a block, and a field block continues until the next directive.

| Directive | Fields | Output block |
|---|---|---|
| `::h Heading` | — | `heading` |
| `::img asset_id \| caption` | — | `image` |
| `::bullets [title]` | `- item` lines | `bullets` |
| `::table caption` | first row = headers, cells separated by `\|` | `table` (every row must have the header's cell count) |
| `::vocab` | `term \| simple meaning \| example` lines | `vocabulary` |
| `::def Term` | definition text, `simple:` | `definition` |
| `::formula Name` | `expr:`, `sym:` (repeat), `rearr:` (repeat) | `formula` |
| `::example Title \| foundation\|intermediate\|exam` | `problem:`, `given:` (repeat), `find:`, `step: working \|\| explanation` (repeat), `answer:`, `mistake:`, `img:` | `worked_example` |
| `::exp Title` | `aim:`, `need:` (repeat), `safety:` (repeat), `step:` (repeat), `care:` (repeat), `obs:`, `concl:`, `why:`, `tip:`, `img:` | `experiment` |
| `::eq Title` | `word:`, `eq:`, `why:` | `chemical_equation` |
| `::callout type` | `remember_this`, `common_mistake`, `did_you_know`, `science_around_you`, `exam_tip`, `observe_it`: plain text. `quick_check`, `think_about_it`, `try_it_yourself`: `q:`, `a:`, optional `why:` (answer is hidden until revealed) | `callout` |

## 4. Builder

```
cd content/science-notes-src
python3 -I build_notes.py --check     # parse and validate only, writes nothing
python3 -I build_notes.py             # build site files and delivery JSON
python3 -I build_notes.py --zip       # build, then write Science_English_Medium_Notes.zip
python3 -I make_audit.py              # write COVERAGE_AUDIT.md (run before --zip so it is packed)
cd ../.. && node scripts/build-content.mjs   # rebuild the site content index
```

The build stops with exit code 1 on any error. Errors include:
- a missing intro or summary
- topic numbers that differ from the official list
- a topic with fewer than 3 blocks
- an unknown block or callout type
- an experiment without an observation
- a worked example without a problem, steps or answer
- a reveal callout without a question or answer
- table rows of the wrong length
- an unknown image reference
- an image whose SVG file does not exist

A topic title that differs from the official title is a warning.

When both pathways of a chapter build, the site chapter gets `content_status: "complete"`, `notes_generation: "v2_full_teaching_notes"` and `pathways: {foundation, standard}`. New diagrams are merged into the grade's site image manifest.

## 5. Delivery JSON (schema 2.0.0)

One file per pathway. Navigation: Science → Pathway → Notes → Grade → Chapter.

```
{
  "schema_version": "2.0.0", "subject_id": "science", "subject_name": "Science", "medium": "en",
  "file_type": "notes", "pathway": "foundation" | "standard", "pathway_label": "Foundation" | "Standard",
  "file_name": "Science_English_Foundation_Notes",
  "navigation": { "path": ["Science","Pathway","Notes","Grade","Chapter"], "pathway": "foundation" },
  "grades": [
    { "grade": 10, "chapter_count": 20, "chapters": [
      { "chapter_id": "sci_g10_c01", "chapter_number": 1, "display_order": 1, "chapter_name": "...",
        "topics": [ { "topic_id": "sci_g10_c01_t01", "topic_number": 1, "display_order": 1, "title": "..." } ],
        "grade": 10, "pathway": "foundation", "medium": "en",
        "content": {
          "introduction": { "what_you_will_learn": [str], "why_it_matters": str, "after_this_chapter": str },
          "before_you_begin": [block],
          "topics": [ { "topic_id": str, "display_order": int, "title": str, "blocks": [block] } ],
          "chapter_summary": { "summary": [str], "key_formulae": [str],
                               "essential_exam_points": [str], "learning_checklist": [str] }
        } } ] },
    { "grade": 11, "chapter_count": 15, "chapters": [ ... ] }
  ]
}
```

### 5.1 Blocks

Every block has `block_id` (`<chapter_id>_<f|s>_t<NN>_b<NNN>`, unique and stable within a build; `before_you_begin` uses `t00`) and `type`. The fields marked * are optional.

| type | fields |
|---|---|
| `heading` | `text` |
| `text` | `text` (lines separated by `\n`; `**bold**` allowed) |
| `bullets` | `items` [str], `title`* |
| `table` | `caption`, `headers` [str], `rows` [[str]] |
| `vocabulary` | `items` [{`term`, `simple_meaning`, `example`}] |
| `definition` | `term`, `definition`, `simple_explanation`* |
| `formula` | `name`, `expression`, `symbols` [str], `rearrangements`* [str] |
| `worked_example` | `title`, `level` (foundation/intermediate/exam), `problem`, `given` [str], `required`, `steps` [{`step`, `working`, `explanation`}], `final_answer`, `common_mistake`*, `image_ref`* |
| `experiment` | `title`, `aim`, `materials` [str], `safety` [str], `steps` [str], `precautions`* [str], `observations`, `conclusion`, `explanation`, `exam_tip`, `image_ref`* |
| `chemical_equation` | `title`, `word_equation`*, `equation`*, `explanation`* |
| `image` | `image_ref`, `caption` |
| `callout` | `callout_type`; plain types: `text`; reveal types: `question`, `answer`, `explanation`*, `reveal: true` |

## 6. Site files (schema 1.1.0)

`content/science-ol-en/Science_G{G}_EN_Notes/data/Science_G{G}_EN_Notes.json` keeps the site layout. It has one file per grade, and each chapter holds both pathways under `pathways.foundation` and `pathways.standard`. Each pathway object has the same shape as `content` in section 5. `scripts/build-content.mjs` reads these files and the student's pathway selects which body is shown.

## 7. Image manifest (schema 1.1.0)

```
{ "schema_version": "1.1.0", "medium": "en", "asset_count": N, "assets": [
  { "asset_id": "img_g10_c01_amino_acid_en", "base_asset_id": "img_g10_c01_amino_acid",
    "grade": 10, "chapter_id": "sci_g10_c01", "topic_id": "sci_g10_c01_t02", "language": "en",
    "image_type": "structure_diagram", "format": "svg",
    "relative_path": "assets/images/g10/c01/img_g10_c01_amino_acid_en.svg",
    "description": "...", "alt_text": "...",
    "scientific_reference": "Science Grade 10 textbook (NIE), Chapter 1, section 1.2",
    "reuse_status": "original_work_studybuddy",
    "verification_status": "checked_against_textbook_by_author_review" } ] }
```

`asset_id` ends in `_en`. A Tamil-medium diagram gets the same `base_asset_id` with a `_ta` suffix, so labels can be translated without redrawing the layout.

## 8. Adding the Tamil medium

The format is ready for another medium:
- The builder reads `content/science-notes-src/<medium>/`.
- Every block field is plain Unicode text.
- Image ids carry the language suffix.

The Tamil sources would go in `content/science-notes-src/ta/g10|g11/`, and the builder's `MEDIUM`, site-package and output paths would be switched to `ta`. The Tamil textbooks have not been supplied yet, so no Tamil content exists.
