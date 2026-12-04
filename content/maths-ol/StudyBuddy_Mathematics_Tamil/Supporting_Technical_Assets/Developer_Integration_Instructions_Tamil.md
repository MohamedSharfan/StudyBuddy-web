# Developer Integration Instructions — StudyBuddy Mathematics (Tamil medium)

## 1. What to import

```
StudyBuddy_Mathematics_Tamil/
├── Grade_10_Tamil/   Mathematics_Grade10_Tamil_{Notes,Flashcards,Quizzes,Past_Papers,Formula_Bank}.json
├── Grade_11_Tamil/   Mathematics_Grade11_Tamil_{…same five…}.json
├── Supporting_Technical_Assets/
│   ├── Navigation_Configuration_Tamil.json
│   ├── Chapter_Index_Tamil.json
│   ├── Mathematical_Terminology_Glossary_Tamil.json
│   ├── Excluded_Question_Record_Tamil.json
│   ├── Resource_Inventory_Tamil.json
│   ├── Content_Schema_Documentation_Tamil.md
│   ├── Developer_Integration_Instructions_Tamil.md
│   ├── Quality_Validation_Report_Tamil.md
│   └── Diagram_Assets/*.svg
└── Progress_Checkpoint_Tamil.json
```

These files are separate from the English-medium Mathematics files, and nothing in this package replaces them. Register the package as a separate **medium** (`meta.medium = "ta"`) of the same subject.

## 2. Navigation

Build the menu only from `Navigation_Configuration_Tamil.json` and `Chapter_Index_Tamil.json`:

```
Mathematics
├── Foundation Pathway
│   ├── Notes ─ Grade 10 ─ <official Tamil chapter titles, by chapter_sequence>
│   ├── Flashcards
│   ├── Quizzes
│   ├── Past Papers
│   └── Formula Bank
└── Standard Pathway   (same five sections)
```

* Show `chapter_title` (Tamil) as the chapter name. Never show `chapter_id`, `content_id`, file names, exam years or paper numbers as navigation levels.
* In a pathway, show only the items whose IDs appear in `pathway_index[<pathway>]`, in that order. For Notes, show `pathways[<pathway>]`.
* Hide a chapter in a section when its list is empty for the selected pathway. You can also show it with a "Coming soon" state.
* Past Papers are listed by chapter. Year, paper, part and question number are only attributes of each entry, shown as small metadata.

## 3. Rendering rules

* **Labels** are English (`label`, `*_label`). Show them as given.
* **Text** is Tamil Unicode. Use a font with full Tamil coverage (Noto Sans Tamil / Latha) and keep normal line-height. Do not transliterate.
* **Maths** is plain Unicode. No LaTeX renderer is needed. Matrices are written inline as `(a b ; c d)`: rows are separated by `;`. You can render them as a 2-row grid.
* **Hidden answers**: when `answer.hidden_until_revealed` is `true`, show a "Show Answer" button.
* **Diagrams**: `diagram_ref` is a file in `Supporting_Technical_Assets/Diagram_Assets/`. Render it as an inline SVG or `<img>`, with `caption` below it.
* **Formula bank**: show `explanation_foundation` in the Foundation Pathway and `explanation_standard` in the Standard Pathway. If only one exists, use it for both.

## 4. Quizzes — answer checking

| `type` | Check |
|---|---|
| `mcq`, `truefalse` | selected index == `correct_option_index` |
| `numeric` | parse the input (accept `,` or `.` as the decimal point; strip units) and test \|x − `numeric_value`\| ≤ `tolerance` |
| `short` | normalise (trim, collapse spaces, NFC Unicode) and compare with `correct_answer` and every `accepted_answers[]` |

After the attempt, show `explanation`, then `solution` (if present), then `common_mistake`.

## 5. Past papers — mandatory notices

Show this notice once at the top of the Past Papers section:

> Practice questions are original StudyBuddy variants of official G.C.E. O/L questions. They have different numbers and the same skill. The official papers © Department of Examinations, Sri Lanka.

For each entry, show `year`, `paper_label`, `part`, `question_number`, `marks`, then `skill_tested`, then the practice question.

If `translation_status == "practice_variant_of_translated_paper"`, add this tag:

> Based on a translation of the English-medium paper (official Tamil-medium paper not available).

Do not add the official question text unless you have written permission from the Department of Examinations. Commercial reproduction of official questions needs that permission.

## 6. Search and progress tracking

* Use `content_id` as the primary key for bookmarks, spaced-repetition state and quiz attempts. IDs are stable across rebuilds when the source order is unchanged.
* Index `chapter_title`, `topic`, `name` and `skill_tested` for search. Search should work on Tamil text, so do not lowercase it destructively.

## 7. Validation before release

1. Parse every JSON file and check `meta.schema_version == "1.0.0"`.
2. Every `pathway_index` ID must exist in the same chapter.
3. Every `diagram_ref` must resolve to a file.
4. Read `Quality_Validation_Report_Tamil.md`. Errors must be 0.
5. Review `Excluded_Question_Record_Tamil.json` for source limitations.

## 8. Rebuilding

The content is generated from `build/src/**` by `python build.py`, and `python build.py --zip` also packages it. The build validates arithmetic, Tamil terminology, labels and structure. It refuses to package if errors remain. `Progress_Checkpoint_Tamil.json` records what is complete.
