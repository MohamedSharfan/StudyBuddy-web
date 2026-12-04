# Quality Validation Report — StudyBuddy Mathematics (English medium)

Generated 2026-12-03 by `build_src/gen_reports.py` from the built JSON files. Every number below is computed, not estimated.

## 1. Automated validation

| Check | Result |
|---|---|
| JSON files that parse | 10 of 10 |
| Problems reported by validate.py | 0 |
| Calculation check expressions run | 1275 |
| Check expressions failed | 0 |
| Diagram references (all resolve to an SVG file) | 82 |

validate.py checks: JSON parses; chapters in official order with valid IDs; no IDs, `None`, braces, raw LaTeX or TODO text in any `display_*` field; MCQ correct keys exist and options are distinct; every quiz item has an explanation or steps; every check expression evaluates true; every diagram reference exists.

## 2. Content counts

| Item | Grade 10 | Grade 11 | Total |
|---|---|---|---|
| Chapters (official sequence) | 32 | 25 | 57 |
| Chapters with complete Notes in both pathways | 32 | 25 | 57 |

| Item | Count |
|---|---|
| Concepts (each written for both pathways) | 145 |
| Worked examples (both pathways) | 290 |
| Try It Yourself / Check Your Understanding items | 290 |
| Flashcards (total / Foundation / Standard / shared) | 439 / 334 / 337 / 232 |
| Quiz questions (total / Foundation / Standard) | 406 / 286 / 338 |
| Quiz difficulty (easy / intermediate / advanced) | 137 / 161 / 108 |
| Quiz types | fill_blank 2, mcq 240, numeric 73, short_answer 58, true_false 33 |
| MCQ correct-answer positions | A: 57, B: 51, C: 59, D: 73 |
| Formula Bank entries | 192 |
| Past paper questions | 383 |

## 3. Past papers

| Session | Questions included | Answer source |
|---|---|---|
| 2016 | 39 | Official evaluation report (translated) |
| 2017 | 38 | Official evaluation report (translated) |
| 2018 | 40 | Official English scheme (scan read visually) |
| 2019 | 38 | Official English scheme (scan read visually) |
| 2020 | 37 | Official English paper pages in the scheme (scan read visually) |
| 2021 | 40 | Official marking scheme (translated from Sinhala) |
| 2022 | 39 | Official marking scheme (translated from Tamil) |
| 2023 | 39 | Official English paper and scheme (scans read visually) |
| 2024 | 36 | Official English scheme (scan read visually) |
| 2025 | 37 | Official English paper and scheme (scans read visually) |

- Questions filed under Grade 10 chapters: 216; under Grade 11 chapters: 167.
- Questions whose official answer was also recalculated by a check expression: 353 of 383.
- Questions that rely on a figure and carry a word description of it instead of an image: 162.
- Individually excluded questions: 37; unprocessed blocks (whole parts/papers/sessions): 0. See Excluded_Question_Record.json.
- By paper and part: Paper I Part A 224; Paper I Part B 49 (each a whole structured question with its parts labelled (i), (ii) ...). Paper I Part B is included for all 10 sessions; for 2016, 2017, 2021 and 2022 its wording is read from the English-medium paper scans and its answers come from the translated official documents. Paper II: Part A 60; Part B 50 — included for all 10 sessions (2018–2020 and 2023–2025: official English wording reprinted in the English scheme; 2016, 2017, 2021 and 2022: wording from the official English-medium question paper, answers and marks translated from the official Sinhala- or Tamil-medium scheme).

## 4. Formula Bank field coverage

| Field | Entries with it | Of |
|---|---|---|
| display_example | 163 | 192 |
| display_conditions | 12 | 192 |
| display_symbols | 130 | 192 |
| display_when_to_use | 192 | 192 |
| display_units | 192 | 192 |
| display_common_mistake | 192 | 192 |
| pathway_notes | 192 | 192 |

Fields missing from an entry are omitted from the JSON (never filled with placeholder text). See Limitations for which fields are intentionally absent.

## 5. Limitations (honest status)

1. Past papers: Paper I (Parts A and B) is included for all 10 sessions (2016 to 2025). Paper II is included for all 10 sessions, with one construction question excluded in each year. For 2016, 2017, 2021 and 2022 the Paper II wording is read from the English-medium question paper and the answers, working and marks are translated from the official Sinhala- or Tamil-medium scheme. Parts of structured questions that ask for a drawing (graphs, histograms, sketches) have the drawing explained in words in the solution steps.
2. For 2016, 2017, 2021 and 2022 all question wording is read from the English-medium question papers, while answers, working and marks come from English translations of the official Sinhala/Tamil answer documents (no official English scheme was available for those sessions).
3. Figure-based past-paper questions carry a word description of the figure (`display_figure_description`), not an image of the original figure. Questions whose figure could not be described with certainty were excluded.
4. Formula Bank: every entry has when-to-use, units (or a note that none apply), a common mistake and Foundation and Standard notes. Symbol lists are given only where the entry uses letters (properties and theorems stated in words have none), and worked examples and conditions are not given for every entry (coverage in section 4). Fields not written in a chapter module are supplied from build_src/fb_extra_g10.py and fb_extra_g11.py, which never override authored text.
5. Quiz items without a numeric answer (definitions, true/false facts) have no check expression; they are marked `verification.method: manual_review`.
6. All Notes, Flashcards, Quizzes and Formula Bank content is original StudyBuddy material written from the official textbook syllabus; it has not yet been reviewed by a practising Sri Lankan mathematics teacher.
7. Reproduction permission for official examination material should be confirmed before public release (each past-paper record carries a `reproduction_note`).
