# Content Schema Documentation — schema_version 1.0.0

All files are UTF-8 JSON. Fields starting with `display_` are learner-facing text. All other fields are metadata. Optional fields are omitted when empty.

## Common file header (all 10 content files)

| Field | Type | Meaning |
|---|---|---|
| schema_version | string | "1.0.0" |
| file_type | string | "studybuddy_content" |
| generated_on | date string | Build date |
| subject | {subject_id, display_name} | mathematics / Mathematics |
| medium | {medium_id, display_name} | en / English |
| grade | {grade_id, value, display_name} | g10 or g11 |
| learning_section | {section_id, display_name} | notes, flashcards, quizzes, past_papers, formula_bank |
| pathways | list of {pathway_id, display_order, display_name, display_description} | foundation (1), standard (2) |
| math_notation | string | "unicode_plain_text" |
| chapters | list | One object per official chapter, in sequence |

## Common chapter header

| Field | Type | Meaning |
|---|---|---|
| chapter_id | string | `math-g{grade}-c{NN}` (hidden) |
| sequence | int | Official textbook order |
| display_name | string | Official chapter title |
| textbook_reference | {title, volume, medium, start_page, end_page} | Source textbook; metadata only, not navigation |
| subtopics | list of strings | Official subtopics |

## Notes — `chapters[].pathways.{foundation|standard}`

| Field | Meaning |
|---|---|
| display_introduction | Chapter introduction for this pathway |
| display_foundation_knowledge | What to remember first (optional) |
| concepts[] | concept_id, sequence, display_title, blocks[] |
| blocks[].type | foundation_reminder, explanation, real_life_example, rule, diagram, worked_example, tip, common_mistake, exam_tip, practice |
| blocks[].display_label / display_text | Block heading (for example "Key Rule", "Technique", "Try It Yourself") and text |
| worked_example | display_question, display_steps[] (Foundation: {display_step, display_reason}), display_answer |
| practice | display_question, display_answer (keep hidden), display_solution (optional), display_hint (optional) |
| diagram | asset_id, file, alt_text |

## Flashcards — `chapters[].cards[]`

| Field | Meaning |
|---|---|
| card_id | `math-g{g}-c{NN}-fc{NNN}` |
| pathways | ["foundation"], ["standard"] or both |
| shared | true when in both pathways |
| display_front / display_back | Card faces |
| chapters[].pathway_card_ids | {foundation: [...], standard: [...]} — order for each pathway |

## Quizzes — `chapters[].questions[]`

| Field | Meaning |
|---|---|
| question_id | `math-g{g}-c{NN}-q{NNN}` |
| pathways | Pathways the item belongs to |
| difficulty / display_difficulty | easy, intermediate, advanced |
| question_type / display_question_type | mcq, true_false, numeric, fill_blank, short_answer |
| display_question | Question text |
| options[] | {key, display_text} (mcq, true_false) |
| correct_option_key | Key of the correct option |
| display_correct_answer | Correct answer as text |
| accepted_answers | Accepted typed answers (numeric, fill_blank) |
| display_hint | Optional hint |
| display_solution_steps[] | Step-by-step solution |
| display_explanation | Why the answer is correct |
| diagram | Optional {asset_id, file, alt_text} |
| chapter_id | Owning chapter |
| source_type | Always "original_studybuddy_practice" (not an exam question) |
| verification | {method, _check_expression} — method "automated_numeric_check" or "manual_review" |
| chapters[].pathway_question_order | {foundation: [...], standard: [...]} ordered easy → advanced |

## Past Papers — `chapters[].questions[]`

| Field | Meaning |
|---|---|
| question_id | `math-pp-{year}-p{paper}-{part}-q{NN}` |
| exam | {year, session_label, paper, part, question_number, subsection} — metadata only |
| sort_key, marks | Ordering key and official marks |
| question_type | short_answer or mcq |
| display_question | Question text |
| display_figure_description | Present when the original question had a figure; words describing it |
| figure_handling | "original_figure_described_in_words" when the above is present |
| pathways | Always both |
| primary_chapter_id / secondary_chapter_ids | Chapter classification |
| display_answer | Official answer |
| solutions.foundation.display_steps / solutions.standard.display_steps | Separate solutions for each pathway |
| official_marking.display_partial_mark_steps | How the official scheme awards part marks (optional) |
| answer_source | official_marking_scheme, official_evaluation_report (or studybuddy_verified — not used yet) |
| verification_status | answer_taken_from_official_source[_and_independently_recalculated] |
| translation_status | How the wording was obtained |
| source_reference | {document, location} |
| reproduction_note | Copyright/permission note |
| official_facility_percent | Optional; percentage of candidates who answered correctly (evaluation reports) |
| verification._check_expression | Internal recalculation expression |
| chapters[].availability_note | Text to show when a chapter has no questions yet |

## Formula Bank — `chapters[].entries[]`

| Field | Meaning |
|---|---|
| entry_id | `math-g{g}-c{NN}-fb{NN}` |
| pathways | Pathways the entry belongs to |
| entry_type | formula, rule, theorem, property, method, definition, table |
| display_name / display_formula | Name and formula |
| display_symbols, display_when_to_use, display_units, display_example, display_conditions, display_common_mistake | Optional; present when written |
| pathway_notes | {foundation, standard} optional notes |
| verification._check_expression | Internal check on the example |

## Supporting files

- **Navigation_Configuration.json** — `hierarchy`, `rules`, and `subject.pathways[].learning_sections[].grades[].chapters[]` with `content_file` and `pathway_filter`.
- **Chapter_Index.json** — `chapters[]` with chapter_id, grade, sequence, display_name, official_unit_number, textbook {title, volume, medium, start_page, end_page} and subtopics.
- **Excluded_Question_Record.json** — `records[]` {year, session_label, paper, part, question_number (0 = whole block), reason, source_document}.
- **Resource_Inventory.json** — `resources[]` {file_name, kind, role, status, size_bytes, notes}.
