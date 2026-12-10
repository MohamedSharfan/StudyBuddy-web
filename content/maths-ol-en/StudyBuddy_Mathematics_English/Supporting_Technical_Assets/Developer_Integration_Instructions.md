# Developer Integration Instructions — StudyBuddy Mathematics (English medium)

## 1. What is in the package

```
StudyBuddy_Mathematics_English/
  Grade_10_English/   Mathematics_Grade10_English_{Notes,Flashcards,Quizzes,Past_Papers,Formula_Bank}.json
  Grade_11_English/   Mathematics_Grade11_English_{Notes,Flashcards,Quizzes,Past_Papers,Formula_Bank}.json
  Supporting_Technical_Assets/
    Navigation_Configuration.json   — the menu tree (drive the UI from this file)
    Chapter_Index.json              — official chapter list, order, textbook volume and pages
    Diagram_Assets/*.svg            — every diagram referenced by content
    Excluded_Question_Record.json   — past-paper questions left out, with reasons
    Resource_Inventory.json         — source documents and how each was used
    Quality_Validation_Report.md    — computed counts and known limitations
    Progress_Checkpoint.json        — where content production stands
    Content_Schema_Documentation.md — field-by-field schema
```

Each of the 10 content files holds **both pathways**. Content is filtered by pathway at runtime.

## 2. Navigation (must match exactly)

```
Mathematics
 ├─ Foundation Pathway          (display_order 1)
 │   ├─ Notes │ Flashcards │ Quizzes │ Past Papers │ Formula Bank
 │   │    └─ Grade 10 │ Grade 11
 │   │          └─ chapters in official sequence
 └─ Standard Pathway            (display_order 2) — same five sections
```

- Build the menu from `Navigation_Configuration.json`. Do not hard-code chapter lists.
- Each grade node gives `content_file` and `pathway_filter`.
- **Never** create navigation nodes for exam year, paper number or textbook volume. These are metadata only. Year, paper and question number may be shown as a small label on a past-paper question card.
- Show pathway names and descriptions exactly as given in `pathways[].display_name` / `display_description`.
- Do not show labels such as "weak", "slow", "mastery" or difficulty-based student categories.

## 3. Filtering by pathway

| Section | How to filter for pathway `p` |
|---|---|
| Notes | `chapter.pathways[p].concepts` (each pathway has its own text) |
| Flashcards | cards whose `pathways` contains `p`; order from `chapter.pathway_card_ids[p]` |
| Quizzes | questions whose `pathways` contains `p`; order from `chapter.pathway_question_order[p]` (easy → intermediate → advanced) |
| Past Papers | every question is in both pathways; show `solutions[p].display_steps` |
| Formula Bank | entries whose `pathways` contains `p`; show `pathway_notes[p]` when present |

## 4. Display rules

- Show only fields whose names start with `display_`. IDs, `_check_expression`, `sort_key`, `source_reference` and similar fields are internal.
- Mathematical notation is **Unicode plain text** (√, ², ×, ÷, π, ≤, ∩, θ). No LaTeX renderer is needed. Use a font with good Unicode maths coverage.
- Matrices are written in rows separated by semicolons, for example `[2 8; 0 4]`. You may render these as a grid.
- Optional fields are **omitted**, not null-filled with text. Hide a UI element when its field is missing.
- Notes blocks have a `type` (explanation, real_life_example, rule, diagram, worked_example, tip, common_mistake, exam_tip, practice, foundation_reminder). Render by type and use `display_label` as the block heading.
- `practice` blocks hold the answer separately. Keep the answer hidden until the learner asks for it.
- Diagrams: `asset_id` maps to `Diagram_Assets/<asset_id>.svg`. Always set the image `alt` to the given `alt_text`.

## 5. Quizzes

- `question_type`: mcq, true_false, numeric, fill_blank, short_answer.
- MCQ: show `options[].display_text` in the given key order. The correct key is `correct_option_key`. Positions were shuffled deterministically, so answers are not predictable.
- numeric / fill_blank / short_answer: compare the trimmed learner answer with `accepted_answers` (case-insensitive), or self-mark against `display_correct_answer`.
- After answering, show `display_solution_steps` and `display_explanation`.
- `source_type: original_studybuddy_practice` — these are **not** exam questions. Never label them as past-paper questions.

## 6. Past Papers

- Questions are filed under their primary chapter (`primary_chapter_id`). `secondary_chapter_ids` may be used for "also practises" links.
- Show the exam label from `exam.session_label`, `exam.paper`, `exam.part` and `exam.question_number`, for example "2021 · Paper I · Part A · Q16 · 2 marks".
- If `display_figure_description` is present, show it directly under the question. The original figure is not included.
- Show `display_answer` and the pathway solution. `official_marking.display_partial_mark_steps` can be shown as "How marks are awarded".
- Show `translation_status` as a small information note, since current wording comes from translated official documents.
- If a chapter has no questions, show `availability_note`.

## 7. Updating content

Content is generated. Do not edit the JSON by hand.

```
python -I build_src/build.py        # rebuild the 10 files, index and navigation
python -I build_src/validate.py     # must report PROBLEMS (0) and checks_failed 0
python -I build_src/gen_reports.py  # refresh the report, inventory and excluded record
```

Chapter content lives in `build_src/content/g{grade}_c{NN}.py`. Past papers are in `build_src/pastpapers/s{year}.py`.
