# Content Schema Documentation — StudyBuddy Mathematics (Tamil medium)

Schema version **1.0.0**. All files are UTF-8 JSON. Labels shown in the app (keys ending in `_label`, and every `label` field) are **English**. Academic content (titles, questions, answers, explanations) is **Tamil**, using the official Sri Lankan Grade 10–11 textbook terms. Mathematical notation is plain Unicode (², √, π, ≤, θ, x̄). There is no LaTeX.

## 1. Files

| File | `meta.section` | Item list per chapter |
|---|---|---|
| `Grade_10_Tamil/Mathematics_Grade10_Tamil_Notes.json` | `notes` | `pathways.foundation[]`, `pathways.standard[]` (sections) |
| `…_Flashcards.json` | `flashcards` | `cards[]` |
| `…_Quizzes.json` | `quizzes` | `questions[]` |
| `…_Past_Papers.json` | `past_papers` | `questions[]` |
| `…_Formula_Bank.json` | `formula_bank` | `entries[]` |

There are five Grade 11 files with the same names (`Grade11`).

## 2. Common top level

```json
{
  "meta": {
    "subject": "Mathematics", "subject_label": "Mathematics", "medium": "ta",
    "grade": 10, "grade_label": "Grade 10",
    "section": "notes", "section_label": "Notes",
    "pathways": [{"key": "foundation", "label": "Foundation Pathway"},
                 {"key": "standard",   "label": "Standard Pathway"}],
    "schema_version": "1.0.0", "content_language": "ta", "label_language": "en",
    "platform": "StudyBuddy", "generated_on": "YYYY-MM-DD"
  },
  "chapters": [ … ]
}
```

### Chapter object (every section)

| Key | Type | Meaning |
|---|---|---|
| `chapter_id` | string | Stable internal ID, e.g. `MATH-G10-C07`. **Never show it.** |
| `chapter_number` | int | Official textbook chapter number. |
| `chapter_sequence` | int | Display order (from `Chapter_Index_Tamil.json`). |
| `chapter_title` | string (Tamil) | The visible chapter name, exactly as in the textbook. |
| `source` | object | `textbook` (volume) and `start_page`. |
| `subtopics` | string[] (Tamil) | Optional sub-headings. |
| `status` | string | `complete`, or `no_verified_questions_yet` for a chapter with no past-paper entries. |
| `pathway_index` | object | `{ "foundation": [content_id…], "standard": [content_id…] }`. This is the list of items to show in each pathway, in order. |

### Item IDs and pathways

Every item has a `content_id` such as `TA-MATH-G10-C07-QZ-004`. It is unique and stable, and it is **never shown**. `pathways` lists the pathways that show the item (`["foundation"]`, `["standard"]` or both). Filter with `pathway_index`, or with `pathways`; both give the same result.

## 3. Notes

`chapters[].pathways.<pathway>[]` is an ordered list of **sections**:

```json
{"content_id": "…", "title": "<Tamil heading>", "blocks": [ … ]}
```

Each block has a `label` (English) and one of the following shapes:

| Shape | Typical `label` | Fields |
|---|---|---|
| Text | Explanation, Useful Tip, Common Mistake, Remember, Real-Life Example, Summary | `text` |
| Formula | Formula | `math` (+ optional `text`) |
| List | Key Points, Summary | `items[]` |
| Table | Table | `table` = list of rows (`[["…", "…"], …]`); the first cell of each row is the row heading |
| Diagram | Diagram | `diagram_ref` (SVG file name in `Diagram_Assets`), `caption` |
| Worked example | Worked Example | `question`, `steps[]` (`label`, `text`, optional `math`), `answer` |
| Practice | Try It Yourself, Quick Practice, Check Your Understanding | `question`, `answer` (`hidden_until_revealed: true`), optional `hint`, `solution` |

`answer` is `{ "label": "Answer", "text": "…", "hidden_until_revealed": bool, "solution": "…"? }`. For practice blocks, keep the answer hidden until the learner taps **Show Answer**.

## 4. Flashcards

```json
{"content_id": "…", "pathways": ["foundation","standard"], "topic": "<Tamil>",
 "question_label": "Question", "question": "<Tamil>",
 "answer_label": "Answer", "answer": "<Tamil>"}
```

## 5. Quizzes

| Key | Meaning |
|---|---|
| `type` | `mcq`, `numeric`, `truefalse` or `short` |
| `difficulty` | `Easy`, `Intermediate` or `Advanced` |
| `question_label`, `question` | Prompt |
| `options[]`, `correct_option_index` | `mcq` / `truefalse` only (0-based index) |
| `correct_answer`, `correct_answer_label` | The answer as display text |
| `numeric_value`, `tolerance` | `numeric` only: accept \|input − value\| ≤ tolerance |
| `accepted_answers[]` | `short` only: equivalent accepted forms |
| `hint`, `explanation`, `solution`, `common_mistake` | `{label, text}` objects (`solution` may hold `steps`) |
| `verification` | `computed` (answer recomputed by the build) or `manual` (worked and checked by the author) |

## 6. Past papers

Each entry is an **original practice variant** of an official question. The official wording is not reproduced, for copyright reasons.

| Key | Meaning |
|---|---|
| `year_label` / `year` | "Exam Year" / session, e.g. `2023 (2024)` |
| `paper_label`, `part`, `question_number_label`, `question_number`, `marks_label`, `marks` | Official reference |
| `skill_tested_label` / `skill_tested` | "Skill Tested" / what the official question tests (Tamil, own words) |
| `question_label` | Always "Practice Question" |
| `question`, `answer_label`, `answer` | The practice variant and its answer |
| `solution.foundation.steps[]` / `solution.standard.steps[]` | Worked steps per pathway (`label`, `text`) |
| `exam_tip` | Optional `{label, text}` |
| `secondary_chapters[]` | Other chapter IDs the question also tests |
| `verification_status` | `computed` or `worked_and_checked` |
| `translation_status` | `practice_variant_of_official_tamil_paper`, or `practice_variant_of_translated_paper` (2021 (2022) Paper I only) |
| `source_reference` | `file`, `issuer`, `paper_codes`, `medium`, `rights_note` |

**Display rule:** when `translation_status` is `practice_variant_of_translated_paper`, show a note such as "Based on a translation of the English-medium paper". Never present any entry as the official question text.

## 7. Formula bank

```json
{"content_id": "…", "pathways": [], "name": "<Tamil>", "formula_label": "Formula", "formula": "A = πr²",
 "symbols": [{"symbol": "r", "meaning": "<Tamil>"}],
 "explanation_foundation": {"label": "Explanation", "text": "…"},
 "explanation_standard":   {"label": "Explanation", "text": "…"},
 "example": {"label": "Example", "text": "…"},
 "application": {"label": "Application", "text": "…"},
 "note": {"label": "Important Note", "text": "…"},
 "common_mistake": {"label": "Common Mistake", "text": "…"},
 "remember": {"label": "Remember", "text": "…"},
 "units": "cm²"}
```

Only `content_id`, `pathways`, `name`, `formula_label` and `formula` are always present. Show `explanation_foundation` in the Foundation Pathway and `explanation_standard` in the Standard Pathway; when only one of them exists, show it in both.

## 8. Supporting assets

| File | Purpose |
|---|---|
| `Navigation_Configuration_Tamil.json` | Mathematics → Pathway → Section → Grade → Chapter → Content tree, with rules |
| `Chapter_Index_Tamil.json` | Official chapter list per grade: ID, number, sequence, Tamil title, textbook volume and page |
| `Mathematical_Terminology_Glossary_Tamil.json` | English ↔ official Tamil terms, plus variants to avoid |
| `Excluded_Question_Record_Tamil.json` | Questions not authored, and source limitations |
| `Resource_Inventory_Tamil.json` | Source files used and generated outputs |
| `Quality_Validation_Report_Tamil.md` | Counts and validator results computed from the files |
| `Diagram_Assets/*.svg` | Diagrams referenced by `diagram_ref` |
| `Progress_Checkpoint_Tamil.json` | Build status, for resuming work |
