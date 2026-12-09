# StudyBuddy Science — data schema (v1.1.0, English medium)

All files are UTF-8 JSON (no BOM, LF line endings). Text is plain Unicode with `**bold**` as the only markup. Units use Unicode superscripts (m s⁻¹, m s⁻²).

Navigation is: Science → Learning Pathway (Foundation / Standard) → Learning Category → Grade → Official Chapter → Learning Content. Each file carries this in `navigation.path`. Notes have separate Foundation and Standard bodies. In the other four categories every item carries `pathways[]`, saying which pathways show it (exam-level quiz questions are Standard only).

## File envelope (all 10 files)
```json
{ "schema_version": "1.1.0", "subject_id": "sci", "subject_name": "Science", "medium": "en", "grade": 10,
  "file_type": "notes|flashcards|quizzes|past_papers|revision_bank",
  "file_name": "Science_G10_EN_Notes",
  "navigation": { "path": ["Science", "Learning Pathway", "Learning Category", "Grade", "Official Chapter", "Learning Content"],
                  "pathways": [{"pathway_id": "foundation", "label": "Foundation"}, {"pathway_id": "standard", "label": "Standard"}],
                  "category_id": "notes", "category_label": "Notes", "grade": 10 },
  "chapters": [ { "chapter_id": "sci_g10_c02", "chapter_number": 2, "display_order": 2,
                  "chapter_name": "Motion in a straight line",
                  "content_status": "complete|pending",
                  "topics": [ {"topic_id": "sci_g10_c02_t01", "topic_number": "2.1", "display_order": 1, "title": "..."} ],
                  "...category body...": [] } ] }
```

- Every chapter of the grade is listed, so the app can show the full chapter list.
- A chapter whose `content_status` is `pending` has no body and must be shown as "coming soon".
- IDs are stable and never shown to students. The display text is `chapter_name`, `title` and so on.

## IDs
| Thing | Pattern | Example |
|---|---|---|
| chapter | `sci_g{G}_c{NN}` | `sci_g10_c02` |
| topic | `{chapter}_t{NN}` | `sci_g10_c02_t04` |
| notes block | `{chapter}_{f|s}_t{NN}_b{NNN}` | `sci_g10_c02_f_t04_b031` |
| flashcard / quiz / past paper | `{chapter}_fc{NNN}` / `_qz{NNN}` / `_pp{NNN}` | `sci_g10_c02_pp009` |
| revision item | `{chapter}_rb_{kind}{NN}` | `sci_g10_c02_rb_f03` |
| image asset | `img_g{G}_c{NN}_{name}_en` · past-paper figure `img_pp_{year}_p{paper}_q{n}_{name}_en` | `img_g10_c02_vt_trapezium_en` |

This release is English medium only. IDs contain no language code (except image IDs), so a later medium can reuse them for progress tracking.

## Notes body
`pathways.foundation` and `pathways.standard` each contain `introduction {what_you_will_learn[], why_it_matters, after_this_chapter}`, `before_you_begin [blocks]`, `topics [{topic_id, display_order, title, blocks[]}]` and `chapter_summary {summary[], key_formulae[], essential_exam_points[]?, learning_checklist[]}`.

Block `type` values:
- `text {text}`
- `bullets {items[], title?}`
- `definition {term, definition, simple_explanation?}`
- `table {headers[], rows[][], caption?}`
- `image {image_ref, caption}`
- `formula {name, expression, symbols[{symbol, meaning, unit}], rearrangements[]?}`
- `vocabulary {items[{term, simple_meaning, example}]}`
- `worked_example {title, level, problem, given[], required, steps[{step, working, explanation}], final_answer, common_mistake?, image_ref?}`
- `experiment {aim, materials[], safety[], steps[], observations, conclusion, explanation, exam_tip}`. This type is reserved and used by chapters that have practical activities.
- `callout {callout_type, text? | question, answer, explanation, reveal}`

| callout_type | UI label |
|---|---|
| did_you_know | 💡 Did You Know? |
| science_around_you | 🌍 Science Around You |
| think_about_it | 🧠 Think About It (reveal) |
| observe_it | 🔬 Observe It |
| remember_this | 📌 Remember This |
| common_mistake | ⚠️ Common Mistake |
| quick_check | ⚡ Quick Check (reveal) |
| exam_tip | 🎯 Exam Tip |
| try_it_yourself | ✏️ Try It Yourself (reveal) |

`true_false` quiz questions use the option labels "True" (T) and "False" (F).

## Flashcards
`flashcards[]` fields: `card_id, chapter_id, topic_id, display_order, card_type, difficulty (foundation|intermediate), front, back, explanation?, image_ref?`

`card_type` values: definition, terminology, si_unit, formula, graph_reading, diagram_identification, cause_effect, fact, common_misunderstanding.

## Quizzes
`questions[]` fields: `question_id, chapter_id, topic_id, display_order, difficulty (foundation|intermediate|exam), question_type (mcq|true_false|short_answer|calculation), question, image_ref?, options[{key, text}]?, correct_answer, explanation, working[]?, option_feedback{key: text}?`

## Past papers
`questions[]` fields:
- Identification: `pp_id, chapter_id, topic_ids[], related_chapter_ids[], display_order, exam_year, paper (I|II), question_number, sub_question, question_type (mcq|structured)`
- Question: `context?, question_text, options[]?, image_refs[]?, marks`
- Answer: `answer {answer_source, official_answer, mark_breakdown[{criterion, marks}]?, marking_note?, answer_image_ref?}`
- Supporting fields: `explanation {source: "studybuddy_explanation", text, working[]?}, source_reference, rights_status`

`answer_source` values:
- `official_marking_scheme`: taken from the supplied official scheme for that medium.
- `official_scheme_translated_from_english`: Tamil translation of the official English-medium scheme, used where the supplied Tamil scheme is defective or incomplete (Tamil medium only; the item's `source_reference` and `marking_note` say why).
- `official_scheme_translated_from_sinhala`: from the supplied English translation of the Sinhala-medium scheme (2016 and 2017 Paper I).
- `independently_derived` (not used in this release): worked out by StudyBuddy because no scheme was available. The UI must label it "StudyBuddy answer (not official)".

Other past-paper rules:
- `mark_breakdown` appears only when the scheme states the split. When it appears it must add up to `marks`.
- `cross_references[]` lists the parts of a mapped question that belong to another chapter. Those parts are mapped there, not here.
- Paper I marks are recorded per item, as the scheme for that year states them. 2016–2019 used 2 marks per item (raw total 80); 2020 onwards uses 1.

## Revision bank
`sections[{section_type, title, items[]}]`. Only sections that have items are included.

`section_type` values and their item fields:
- formulae: `name, formula, symbols, unit, rearrangements, worked_example, common_mistake`
- symbols
- units
- conversions
- definitions
- diagrams: `image_ref, caption, key_point`
- equations: chemistry chapters
- experiments
- common_mistakes: `area, mistake, correct`

## Image manifest (`<ZIP folder>/assets/images/image_manifest.json`, one inside each ZIP)
Each asset has these fields: `asset_id, base_asset_id, grade, chapter_id, topic_id, language, image_type, format, relative_path, description, alt_text, scientific_reference, reuse_status, verification_status`.

Content files refer to images by their language-specific `asset_id`. The build resolves base IDs automatically.

## Delivery
Ten ZIPs: `Science_G{10|11}_EN_{Notes|Flashcards|Quizzes|PastPapers|RevisionBank}.zip`. Each one holds `<name>/data/<name>.json`, the image files it uses under `<name>/assets/images/` and its own `image_manifest.json`.
