import importlib, os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pp_common import cid

SESSION_MODULES = ["s2016", "s2017", "s2018", "s2019", "s2020", "s2021", "s2022", "s2023", "s2024", "s2025"]

def _load():
    mods = []
    for name in SESSION_MODULES:
        if os.path.exists(os.path.join(HERE, name + ".py")):
            mods.append(importlib.import_module(name))
    return mods

def collect():
    out = []
    for m in _load():
        S = m.SESSION
        for q in m.QUESTIONS:
            y = S["year"]
            qid = f"math-pp-{y}-p{q['paper']}-{q['part'].lower()}-q{q['n']:02d}"
            rec = {
                "question_id": qid,
                "exam": {"year": y, "session_label": S["session_label"], "paper": q["paper"], "part": q["part"],
                         "question_number": q["n"], "subsection": None},
                "sort_key": q["n"],
                "marks": q["marks"],
                "question_type": q["qtype"],
                "display_question": q["question"],
                "pathways": ["foundation", "standard"],
                "primary_chapter_id": cid(*q["primary"]),
                "secondary_chapter_ids": [cid(*c) for c in q["secondary"]],
                "display_answer": q["answer"],
                "solutions": {
                    "foundation": {"display_steps": q["f"]},
                    "standard": {"display_steps": q["s"] or q["f"]},
                },
                "official_marking": {"display_partial_mark_steps": q["mk"]} if q["mk"] else None,
                "answer_source": S["answer_source"],
                "verification_status": ("answer_taken_from_official_source_and_independently_recalculated"
                                        if q["check"] else "answer_taken_from_official_source"),
                "translation_status": q.get("wording") or S["translation_status"],
                "source_reference": {"document": S["source_document"], "location": f"Paper {'I' if q['paper']==1 else 'II'}, Part {q['part']}, Question {q['n']}"},
                "reproduction_note": S["reproduction_note"],
                "verification": {"_check_expression": q["check"]},
            }
            if q["fig"]:
                rec["display_figure_description"] = q["fig"]
                rec["figure_handling"] = "original_figure_described_in_words"
            if q["facility"] is not None:
                rec["official_facility_percent"] = q["facility"]
            out.append(rec)
    return out

def excluded():
    rows = []
    for m in _load():
        S = m.SESSION
        for (paper, part, n, reason) in m.EXCLUDED:
            rows.append({"year": S["year"], "session_label": S["session_label"], "paper": paper, "part": part,
                         "question_number": n, "reason": reason, "source_document": S["source_document"]})
    return rows

if __name__ == "__main__":
    qs = collect()
    print(len(qs), "questions;", len(excluded()), "excluded")
