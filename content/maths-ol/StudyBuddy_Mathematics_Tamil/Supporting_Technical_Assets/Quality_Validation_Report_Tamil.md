# Quality Validation Report — StudyBuddy Mathematics (Tamil medium)

Generated on 2026-12-04 by `build.py`. Every number below is counted from the generated files.

## Validation result

- Errors: **0**
- Warnings: **0**

## Coverage

| Grade | Official chapters | Chapters with content | Notes sections (F / S) | Worked examples | Try It Yourself | Flashcards | Quiz questions | Formula entries | Past-paper items |
|---|---|---|---|---|---|---|---|---|---|
| Grade 10 | 32 | 32 | 105 / 52 | 150 | 133 | 257 | 271 | 111 | 222 |
| Grade 11 | 25 | 25 | 49 / 28 | 107 | 70 | 160 | 181 | 89 | 198 |

Flashcards by pathway: Grade 10: {'foundation_only': 75, 'standard_only': 64, 'shared': 118}; Grade 11: {'foundation_only': 43, 'standard_only': 47, 'shared': 70}

Quiz question types: Grade 10: {'mcq': 115, 'numeric': 114, 'truefalse': 16, 'short': 26}; Grade 11: {'mcq': 72, 'truefalse': 8, 'short': 15, 'numeric': 86}

Quiz answer verification: Grade 10: {'computed': 176, 'manual': 95}; Grade 11: {'manual': 63, 'computed': 118}

## Past papers

- Distinct practice entries: **420** (an entry linked to a secondary chapter is also listed there, so the per-grade item counts above can be higher).
- From official Tamil-medium papers: 390; from the translated 2021 (2022) Paper I: 30.
- By session: 2016: 42, 2017: 42, 2018: 42, 2019: 42, 2020: 42, 2021 (2022): 42, 2022 (2023): 42, 2023 (2024): 42, 2024 (2025): 42, 2025 (2026): 42
- By verification: computed: 384, worked_and_checked: 36
- Questions excluded: 0 (see Excluded_Question_Record_Tamil.json for source limitations).

## Diagrams

- SVG diagram assets: 25; diagram references in notes: 30.

## Checks performed by the validator

1. Every JSON file is written as UTF-8 and parsed back.
2. Chapter titles match the official Tamil chapter list (Chapter_Index_Tamil.json); navigation never uses years or file names.
3. Student-facing text must contain Tamil; glossary 'avoid' variants (non-textbook spellings) are rejected.
4. Content strings must be NFC-normalised Unicode with no LaTeX, raw markup or internal identifiers (Tanglish was avoided at authoring time; it is not machine-detected).
5. Numeric answers are recomputed from a stored expression (`v`) and algebraic identities are checked at sample points (`va`); a stated numeric answer must equal the recomputed value.
6. MCQ: at least three unique options, answer index in range, correct positions not clustered; true/false answers are booleans; a stated numeric answer must match `num`.
7. Every diagram reference resolves to an SVG in Diagram_Assets.
8. Past-paper entries: official reference fields present, translation status set, translated sessions flagged.

## Known limitations

- Past-paper entries are original practice variants, not the official wording (copyright). They are labelled 'Practice Question' with the official reference and skill tested.
- 2021 (2022) Paper I variants derive from an unofficial translation and carry translation_status = practice_variant_of_translated_paper.
- 2016 and 2017 had no marking scheme; their answers were worked independently.
- Answers that rely on reading a drawn graph or curve (for example interpolated medians) are given as approximate values.
- Content was machine-checked for arithmetic and structure; a subject-teacher review of Tamil phrasing is still recommended before publication.
