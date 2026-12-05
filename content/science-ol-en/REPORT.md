# StudyBuddy Science — English medium: verification summary

Release: schema 1.1.0, English medium only, 10 ZIPs in `dist/`. There is no Tamil content and there are no `_ta` assets.

## Status at a glance
| Area | Status |
|---|---|
| Notes, Flashcards, Quizzes and Revision Bank: Grade 10 (20 chapters) and Grade 11 (15 chapters) | **Complete**: every official chapter, in official order, for both pathways |
| Past papers, Paper I (MCQ), 2016–2025 | **Complete**: 400 of 400 items, each with key, marks, explanation and figures |
| Past papers, Paper II (structured and essay), 2016–2025 | **Complete**: 1,051 sub-question items across all 10 years, Parts A and B, each with the scheme answer, marks, mark split where the scheme gives one, explanation and figures |

## Build verification
`python -I tools/build_files.py <root> --zip` was run on the final build:
- **0 errors.**
- All 10 ZIPs pass the CRC test and the JSON parse.
- No ZIP has a missing image.

A separate audit of all 10 ZIPs found:
- 0 Tamil characters
- 0 `_ta` files
- 0 placeholder or TODO text
- no empty images
- one `image_manifest.json` inside each ZIP

| ZIP | Files | Images |
|---|---|---|
| Science_G10_EN_Notes | 167 | 164 |
| Science_G10_EN_Flashcards | 17 | 14 |
| Science_G10_EN_Quizzes | 9 | 6 |
| Science_G10_EN_PastPapers | 103 | 100 |
| Science_G10_EN_RevisionBank | 59 | 56 |
| Science_G11_EN_Notes | 230 | 227 |
| Science_G11_EN_Flashcards | 3 | 0 |
| Science_G11_EN_Quizzes | 3 | 0 |
| Science_G11_EN_PastPapers | 138 | 135 |
| Science_G11_EN_RevisionBank | 47 | 44 |

## Content counts (from the build script)
| Measure | Grade 10 | Grade 11 |
|---|---|---|
| Chapters complete | 20 / 20 | 15 / 15 |
| Notes blocks: Foundation / Standard | 628 / 647 | 544 / 569 |
| Notes images: Foundation / Standard | 146 / 144 | 224 / 226 |
| Worked examples: Foundation / Standard | 44 / 53 | 12 / 38 |
| Experiments: Foundation / Standard | 10 / 60 | **0** / 54 |
| Callouts: Foundation / Standard | 126 / 77 | 107 / 35 |
| Flashcards | 441 | 258 |
| Quiz questions | 316 | 184 |
| Revision-bank items | 416 | 331 |
| Past-paper items | 635 | 816 |

## Past papers
| Year | Paper I | Paper II |
|---|---|---|
| 2016 | 40 | 98 |
| 2017 | 40 | 93 |
| 2018 | 40 | 108 |
| 2019 | 40 | 103 |
| 2020 | 40 | 103 |
| 2021 | 40 | 113 |
| 2022 | 40 | 114 |
| 2023 | 40 | 118 |
| 2024 | 40 | 98 |
| 2025 | 40 | 103 |
| **Total** | **400** | **1,051** |

Paper II items are filed under the chapter each sub-question tests. Where one question spans two chapters, the other chapter's module holds the parts and the first module carries a cross-reference.

**Answer sources**
- 1,367 items use the official English marking scheme.
- 80 items (2016 and 2017 Paper I) use the English translation of the Sinhala scheme.
- 4 items are marked `independently_derived`: 2016 Paper II Q9 (A)(i)(c) and (A)(ii)(a)–(c). Their answers cannot be read in the supplied scheme copy, so they are worked out from the question and the readable answers. Each item has a note saying so.
- No questions, years or marks were invented.

**Mark values** are as each scheme states them. Paper I has 2 marks per item for 2016–2019 and 1 mark from 2020. In Paper II, each Part A question totals 15 marks and each Part B question totals 20. Every Paper II question was checked against its total.

**Paper II scheme details, recorded in a `marking_note`**
- Handwritten additions to the scheme (extra accepted answers) are kept and labelled as handwritten.
- All-or-nothing items (02/00) are flagged. Examples: 2023 Q8 (B)(iii), 2024 Q5 (A)(ii), 2024 Q7 (B)(ii)(b) and 2025 Q8 (C)(iii).
- Free marks are flagged. Examples: 2023 Q5 (B)(iii) and 2024 Q5 (B)(ii)(c).
- Where a mark is cut off or unclear in the scan, it is inferred from the question total, and the note says so. Example: 2023 Q6 (B)(iv), where the printed "any two" is read as "any one" for 2 marks.
- Part A of the supplied 2023 question paper is a scheme copy with the answers printed on it. Figures that would show answers are left out for those parts.

**Years** use the exam labels, for example 2021(2022) and 2025(2026).

**Scheme quirks, recorded exactly and flagged in a `marking_note`**
- Some items have "All" (every answer accepted):
  - 2016 Q29
  - 2017 Q35
  - 2019 Q39
  - 2023 Q9, Q24 and Q39
  - 2024 Q1 and Q29
  - 2025 Q14
- Some items accept two answers:
  - 2021 Q29
  - 2023 Q26
  - 2025 Q11

Every past-paper item has a short student-friendly explanation. Calculations show step-by-step working.

**Figures**
- 227 figures were cropped from the official question papers (Paper I and Paper II), with their English labels.
- They are listed in each PastPapers manifest, which records the source page.
- The papers are © Department of Examinations, Sri Lanka. Each PastPapers file carries a `rights_notice`. Confirm reuse permission before a public release.
- Some 2023 and 2025 pages are scans, so a few crops show faint text from the other side of the page.

## Gaps
1. **Grade 11 Foundation experiments.** There are none as formal `experiment` blocks. In Grade 11 the experiments appear only in the Standard pathway (54). The Foundation notes describe the activities in plain text and callouts.
2. **Grade 11 Flashcards and Quizzes have no images.** The cards and questions are text only. The diagrams are in the Notes and the Revision Bank.

## Developer files (not in the ZIPs)
- `docs/SCHEMA.md`: v1.1.0, English medium.
- `master/syllabus_map.json`: 35 chapters, 148 topics, English status "complete". The topic 15.5 title is "Buoyancy (Archimedes' principle)".
- `content/`: the source text, and `content/pastpapers/YYYY.txt` for each year.
- `tools/`: the build, image and past-paper scripts.
