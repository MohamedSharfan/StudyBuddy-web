"""Generate Excluded_Question_Record.json, Resource_Inventory.json, Quality_Validation_Report.md
and copy Progress_Checkpoint.json, using real counts from the built files."""
import json, os, sys, shutil, collections, datetime
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, "pastpapers"))
import validate, pp_build
ROOT = validate.ROOT
SUP = os.path.join(ROOT, "Supporting_Technical_Assets")
TODAY = datetime.date.today().isoformat()
DL = r"C:\Users\arkam\Downloads"  # sources are referenced by file name only in outputs

PROCESSED = {2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025}
SCANNED_DONE = {2018, 2019, 2020, 2023, 2024, 2025}   # read visually from the English-medium scans
SCHEME_WORDING = {2018, 2019, 2020, 2024}   # question wording taken from the scheme, which reprints the English paper
PENDING = {}

def load(g, n):
    return json.load(open(os.path.join(ROOT, f"Grade_{g}_English", f"Mathematics_Grade{g}_English_{n}.json"), encoding="utf-8"))

def main():
    totals, per_grade, problems = validate.run()
    pp = pp_build.collect(); ex = pp_build.excluded()
    for y, why in PENDING.items():
        ex.append({"year": y, "session_label": f"G.C.E. (O/L) Examination {y}", "paper": "I and II", "part": "all",
                   "question_number": 0, "reason": why, "source_document": f"Mathematics_English_{y}_Past_Paper.pdf"})
    excl = {"schema_version": "1.0.0", "generated_on": TODAY,
            "note": "question_number 0 means a whole part or paper not yet processed. Individual exclusions give the specific reason. Nothing listed here appears in the Past Papers files.",
            "summary": {"individually_excluded_questions": sum(1 for e in ex if e["question_number"] != 0),
                        "unprocessed_blocks": sum(1 for e in ex if e["question_number"] == 0)},
            "records": sorted(ex, key=lambda e: (e["year"], str(e["paper"]), e["part"], e["question_number"]))}
    json.dump(excl, open(os.path.join(SUP, "Excluded_Question_Record.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # ---- resource inventory
    res = []
    def add(name, kind, role, status, notes=""):
        p = os.path.join(DL, name)
        res.append({"file_name": name, "kind": kind, "role": role, "status": status, "size_bytes": os.path.getsize(p) if os.path.exists(p) else None, "notes": notes})
    for g, parts in ((10, (1, 2)), (11, (1, 2, 3))):
        for k in parts:
            add(f"Mathematics_Grade{g}_English_Part{k}.pdf", "official_textbook", "Chapter structure, sequence, page ranges and subtopics", "used", "Searchable text. Educational Publications Department textbook, English medium.")
    for y in range(2016, 2026):
        if y in SCHEME_WORDING:
            add(f"Mathematics_English_{y}_Past_Paper.pdf", "official_question_paper", "Past paper questions", "used_indirectly", "Image scan. Paper I Part A wording was read from the official scheme, which reprints the English-medium paper.")
        elif y in SCANNED_DONE:
            add(f"Mathematics_English_{y}_Past_Paper.pdf", "official_question_paper", "Past paper questions", "used", "Image scan, read visually. Paper I Part A processed.")
        else:
            add(f"Mathematics_English_{y}_Past_Paper.pdf", "official_question_paper", "Past paper questions", "used" if y in PROCESSED else "pending",
                "Image scan, read visually. All question wording for this session (Paper I Parts A and B, Paper II) is read from this paper; answers come from the translated official answer document." if y in PROCESSED else PENDING[y])
    for y in (2018, 2019, 2020, 2023, 2024, 2025):
        if y in SCANNED_DONE:
            add(f"Mathematics_English_{y}_Marking_Scheme.pdf", "official_marking_scheme", "Official answers", "used",
                "Image scan of the official English scheme, read visually (Paper I Part A). Handwritten notes on the scan were ignored." + (" The page footer reads '2024 (2025)' but the content matches the 2025 (2026) paper." if y == 2025 else ""))
        else:
            add(f"Mathematics_English_{y}_Marking_Scheme.pdf", "official_marking_scheme", "Official answers", "pending", PENDING[y])
    for y, kind in ((2016, "Evaluation_Report"), (2017, "Evaluation_Report"), (2021, "Marking_Scheme"), (2022, "Marking_Scheme")):
        add(f"Mathematics_English_{y}_{kind}_Translated.md", "translated_official_answer_document", "Official answers, working and marks", "used",
            "English translation of the official Sinhala/Tamil-medium document; numbers, working and marks as in the original.")
    add("gce-ordinary-level-exam-2016-mathematics-past-papers-61a7530943fea.pdf", "duplicate_question_paper", "Duplicate of the 2016 paper", "not_used", "Duplicate copy.")
    inv = {"schema_version": "1.0.0", "generated_on": TODAY, "authority_policy": "Only official Department of Examinations and Educational Publications Department material is treated as an authority. No tuition material was used.",
           "resources": res}
    json.dump(inv, open(os.path.join(SUP, "Resource_Inventory.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # ---- extra statistics
    fb_fields = collections.Counter(); fb_total = 0
    diff = collections.Counter(); qtypes = collections.Counter(); keypos = collections.Counter()
    for g in (10, 11):
        for ch in load(g, "Formula_Bank")["chapters"]:
            for e in ch["entries"]:
                fb_total += 1
                for k in ("display_symbols", "display_when_to_use", "display_units", "display_example", "display_conditions", "display_common_mistake"):
                    fb_fields[k] += bool(e.get(k))
                fb_fields["pathway_notes"] += bool(e.get("pathway_notes") and (e["pathway_notes"].get("foundation") or e["pathway_notes"].get("standard")))
        for ch in load(g, "Quizzes")["chapters"]:
            for q in ch["questions"]:
                diff[q["difficulty"]] += 1; qtypes[q["question_type"]] += 1
                if q["question_type"] == "mcq": keypos[q["correct_option_key"]] += 1
    by_year = collections.Counter(q["exam"]["year"] for q in pp)
    by_grade = collections.Counter(q["primary_chapter_id"][6:8] for q in pp)
    checked = sum(1 for q in pp if q["verification"]["_check_expression"])
    figs = sum(1 for q in pp if q.get("display_figure_description"))

    L = []
    L += [f"# Quality Validation Report — StudyBuddy Mathematics (English medium)", "", f"Generated {TODAY} by `build_src/gen_reports.py` from the built JSON files. Every number below is computed, not estimated.", ""]
    L += ["## 1. Automated validation", "", "| Check | Result |", "|---|---|",
          f"| JSON files that parse | {totals['files_ok']} of 10 |",
          f"| Problems reported by validate.py | {len(problems)} |",
          f"| Calculation check expressions run | {totals['checks_run']} |",
          f"| Check expressions failed | {totals['checks_failed']} |",
          f"| Diagram references (all resolve to an SVG file) | {totals['diagram_refs']} |", ""]
    L += ["validate.py checks: JSON parses; chapters in official order with valid IDs; no IDs, `None`, braces, raw LaTeX or TODO text in any `display_*` field; MCQ correct keys exist and options are distinct; every quiz item has an explanation or steps; every check expression evaluates true; every diagram reference exists.", ""]
    if problems:
        L += ["Problems:", ""] + [f"- {p}" for p in problems] + [""]
    L += ["## 2. Content counts", "", "| Item | Grade 10 | Grade 11 | Total |", "|---|---|---|---|"]
    pg = per_grade
    L += [f"| Chapters (official sequence) | {pg[10]['chapters']} | {pg[11]['chapters']} | {pg[10]['chapters'] + pg[11]['chapters']} |",
          f"| Chapters with complete Notes in both pathways | {pg[10]['notes_complete']} | {pg[11]['notes_complete']} | {totals['notes_chapters_complete']} |", ""]
    L += ["| Item | Count |", "|---|---|",
          f"| Concepts (each written for both pathways) | {totals['concepts']} |",
          f"| Worked examples (both pathways) | {totals['worked_examples']} |",
          f"| Try It Yourself / Check Your Understanding items | {totals['practice_items']} |",
          f"| Flashcards (total / Foundation / Standard / shared) | {totals['cards_total']} / {totals['cards_foundation']} / {totals['cards_standard']} / {totals['cards_shared']} |",
          f"| Quiz questions (total / Foundation / Standard) | {totals['quiz_total']} / {totals['quiz_foundation']} / {totals['quiz_standard']} |",
          f"| Quiz difficulty (easy / intermediate / advanced) | {diff['easy']} / {diff['intermediate']} / {diff['advanced']} |",
          f"| Quiz types | {', '.join(f'{k} {v}' for k, v in sorted(qtypes.items()))} |",
          f"| MCQ correct-answer positions | {', '.join(f'{k}: {v}' for k, v in sorted(keypos.items()))} |",
          f"| Formula Bank entries | {totals['formula_entries']} |",
          f"| Past paper questions | {totals['past_paper_questions']} |", ""]
    L += ["## 3. Past papers", "", "| Session | Questions included | Answer source |", "|---|---|---|"]
    for y in range(2016, 2026):
        src = {2016: "Official evaluation report (translated)", 2017: "Official evaluation report (translated)", 2018: "Official English scheme (scan read visually)", 2019: "Official English scheme (scan read visually)", 2020: "Official English paper pages in the scheme (scan read visually)", 2021: "Official marking scheme (translated from Sinhala)", 2022: "Official marking scheme (translated from Tamil)", 2023: "Official English paper and scheme (scans read visually)", 2024: "Official English scheme (scan read visually)", 2025: "Official English paper and scheme (scans read visually)"}.get(y, "Not yet processed")
        L.append(f"| {y} | {by_year.get(y, 0)} | {src} |")
    L += ["", f"- Questions filed under Grade 10 chapters: {by_grade.get('10', 0)}; under Grade 11 chapters: {by_grade.get('11', 0)}.",
          f"- Questions whose official answer was also recalculated by a check expression: {checked} of {len(pp)}.",
          f"- Questions that rely on a figure and carry a word description of it instead of an image: {figs}.",
          f"- Individually excluded questions: {excl['summary']['individually_excluded_questions']}; unprocessed blocks (whole parts/papers/sessions): {excl['summary']['unprocessed_blocks']}. See Excluded_Question_Record.json.",
          f"- By paper and part: Paper I Part A {sum(1 for q in pp if q['exam']['paper'] == 1 and q['exam']['part'] == 'A')}; Paper I Part B {sum(1 for q in pp if q['exam']['paper'] == 1 and q['exam']['part'] == 'B')} (each a whole structured question with its parts labelled (i), (ii) ...). Paper I Part B is included for all 10 sessions; for 2016, 2017, 2021 and 2022 its wording is read from the English-medium paper scans and its answers come from the translated official documents. Paper II: Part A {sum(1 for q in pp if q['exam']['paper'] == 2 and q['exam']['part'] == 'A')}; Part B {sum(1 for q in pp if q['exam']['paper'] == 2 and q['exam']['part'] == 'B')} — included for all 10 sessions (2018–2020 and 2023–2025: official English wording reprinted in the English scheme; 2016, 2017, 2021 and 2022: wording from the official English-medium question paper, answers and marks translated from the official Sinhala- or Tamil-medium scheme).", ""]
    L += ["## 4. Formula Bank field coverage", "", "| Field | Entries with it | Of |", "|---|---|---|"]
    for k in ("display_example", "display_conditions", "display_symbols", "display_when_to_use", "display_units", "display_common_mistake", "pathway_notes"):
        L.append(f"| {k} | {fb_fields[k]} | {fb_total} |")
    L += ["", "Fields missing from an entry are omitted from the JSON (never filled with placeholder text). See Limitations for which fields are intentionally absent.", ""]
    L += ["## 5. Limitations (honest status)", "",
          "1. Past papers: Paper I (Parts A and B) is included for all 10 sessions (2016 to 2025). Paper II is included for all 10 sessions, with one construction question excluded in each year. For 2016, 2017, 2021 and 2022 the Paper II wording is read from the English-medium question paper and the answers, working and marks are translated from the official Sinhala- or Tamil-medium scheme. Parts of structured questions that ask for a drawing (graphs, histograms, sketches) have the drawing explained in words in the solution steps.",
          "2. For 2016, 2017, 2021 and 2022 all question wording is read from the English-medium question papers, while answers, working and marks come from English translations of the official Sinhala/Tamil answer documents (no official English scheme was available for those sessions).",
          "3. Figure-based past-paper questions carry a word description of the figure (`display_figure_description`), not an image of the original figure. Questions whose figure could not be described with certainty were excluded.",
          "4. Formula Bank: every entry has when-to-use, units (or a note that none apply), a common mistake and Foundation and Standard notes. Symbol lists are given only where the entry uses letters (properties and theorems stated in words have none), and worked examples and conditions are not given for every entry (coverage in section 4). Fields not written in a chapter module are supplied from build_src/fb_extra_g10.py and fb_extra_g11.py, which never override authored text.",
          "5. Quiz items without a numeric answer (definitions, true/false facts) have no check expression; they are marked `verification.method: manual_review`.",
          "6. All Notes, Flashcards, Quizzes and Formula Bank content is original StudyBuddy material written from the official textbook syllabus; it has not yet been reviewed by a practising Sri Lankan mathematics teacher.",
          "7. Reproduction permission for official examination material should be confirmed before public release (each past-paper record carries a `reproduction_note`).", ""]
    open(os.path.join(SUP, "Quality_Validation_Report.md"), "w", encoding="utf-8").write("\n".join(L))
    shutil.copy(os.path.join(HERE, "Progress_Checkpoint.json"), os.path.join(SUP, "Progress_Checkpoint.json"))
    print(json.dumps({"problems": len(problems), "pp": len(pp), "by_year": dict(by_year), "excluded": excl["summary"], "fb_fields": dict(fb_fields), "fb_total": fb_total, "keypos": dict(keypos), "diff": dict(diff)}, ensure_ascii=False))

if __name__ == "__main__":
    main()

