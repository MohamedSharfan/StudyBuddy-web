"""Validates the generated files and prints/returns real counts and problems."""
import os, sys, json, re, math
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = "\\\\?\\" + os.path.join(os.path.dirname(HERE), "StudyBuddy_Mathematics_English") if os.name == "nt" else os.path.join(os.path.dirname(HERE), "StudyBuddy_Mathematics_English")
BANNED = [r"\\frac", r"\\sqrt", r"\$", r"math-g\d", r"^null$", r"^None$", r"\bNone\b(?! of)", r"_id\b", r"\{[a-z_]+\}", r"\{\s*\"", r"TODO", r"\bundefined\b", r"\\\(", r"\^\{"]
from fractions import Fraction as F
def close(a, b, tol=1e-6): return abs(a - b) <= tol * max(1, abs(b))
SAFE = {"F": F, "close": close, "math": math, "abs": abs, "round": round, "min": min, "max": max, "sum": sum, "pow": pow, "sqrt": math.sqrt, "pi": math.pi, "log10": math.log10, "all": all, "any": any, "range": range, "len": len, "int": int, "float": float, "set": set, "sorted": sorted}

def walk_display(o, path=""):
    if isinstance(o, dict):
        for k, v in o.items():
            if k.startswith("display") and isinstance(v, str): yield path + "." + k, v
            elif k.startswith("display") and isinstance(v, list):
                for i, x in enumerate(v):
                    if isinstance(x, str): yield f"{path}.{k}[{i}]", x
                    else: yield from walk_display(x, f"{path}.{k}[{i}]")
            else: yield from walk_display(v, path + "." + k)
    elif isinstance(o, list):
        for i, x in enumerate(o): yield from walk_display(x, f"{path}[{i}]")

def run():
    problems, stats = [], {}
    idx = json.load(open(os.path.join(ROOT, "Supporting_Technical_Assets", "Chapter_Index.json"), encoding="utf-8"))
    ids = {c["chapter_id"] for c in idx["chapters"]}
    diag_dir = os.path.join(ROOT, "Supporting_Technical_Assets", "Diagram_Assets"); diags = set(os.listdir(diag_dir))
    names = ["Notes", "Flashcards", "Quizzes", "Past_Papers", "Formula_Bank"]
    totals = {"files_ok": 0, "notes_chapters_complete": 0, "concepts": 0, "practice_items": 0, "worked_examples": 0,
              "cards_total": 0, "cards_foundation": 0, "cards_standard": 0, "cards_shared": 0,
              "quiz_total": 0, "quiz_foundation": 0, "quiz_standard": 0, "formula_entries": 0, "past_paper_questions": 0,
              "checks_run": 0, "checks_failed": 0, "diagram_refs": 0}
    per_grade = {}
    for g in (10, 11):
        pg = per_grade.setdefault(g, {"chapters": 0, "notes_complete": 0, "empty": {}})
        for n in names:
            fn = os.path.join(ROOT, f"Grade_{g}_English", f"Mathematics_Grade{g}_English_{n}.json")
            try: d = json.load(open(fn, encoding="utf-8")); totals["files_ok"] += 1
            except Exception as e: problems.append(f"{n} G{g}: JSON error {e}"); continue
            seqs = [c["sequence"] for c in d["chapters"]]
            if seqs != sorted(seqs): problems.append(f"{n} G{g}: chapters out of order")
            for ch in d["chapters"]:
                if ch["chapter_id"] not in ids: problems.append(f"bad chapter id {ch['chapter_id']}")
                for p, v in walk_display(ch):
                    for b in BANNED:
                        if re.search(b, v): problems.append(f"G{g} {n} {ch['display_name']}{p}: banned pattern {b!r} in {v[:80]!r}")
                    if not v.strip(): problems.append(f"G{g} {n} {ch['display_name']}{p}: empty text")
                def chk(expr, where):
                    if not expr: return
                    totals["checks_run"] += 1
                    try: ok = bool(eval(expr, dict(SAFE, __builtins__={})))
                    except Exception as e: ok = False; where += f" (error {e})"
                    if not ok: totals["checks_failed"] += 1; problems.append(f"CHECK FAILED {where}: {expr}")
                def dref(o):
                    if isinstance(o, dict):
                        if "asset_id" in o:
                            totals["diagram_refs"] += 1
                            if o["asset_id"] + ".svg" not in diags and not o.get("file", "").endswith(".png"): problems.append(f"missing diagram {o['asset_id']}")
                        for v in o.values(): dref(v)
                    elif isinstance(o, list):
                        for v in o: dref(v)
                dref(ch)
                if n == "Notes":
                    pg["chapters"] += 1
                    if all(ch["pathways"].get(p) and ch["pathways"][p]["concepts"] for p in ("foundation", "standard")):
                        pg["notes_complete"] += 1; totals["notes_chapters_complete"] += 1
                        for p in ("foundation", "standard"):
                            for c in ch["pathways"][p]["concepts"]:
                                totals["concepts"] += (p == "foundation")
                                for b in c["blocks"]:
                                    totals["practice_items"] += b["type"] == "practice"
                                    totals["worked_examples"] += b["type"] == "worked_example"
                    else: pg["empty"].setdefault("notes", []).append(ch["display_name"])
                elif n == "Flashcards":
                    if not ch["cards"]: pg["empty"].setdefault("flashcards", []).append(ch["display_name"])
                    for c in ch["cards"]:
                        totals["cards_total"] += 1; totals["cards_shared"] += c["shared"]
                        totals["cards_foundation"] += "foundation" in c["pathways"]; totals["cards_standard"] += "standard" in c["pathways"]
                elif n == "Quizzes":
                    if not ch["questions"]: pg["empty"].setdefault("quizzes", []).append(ch["display_name"])
                    for q in ch["questions"]:
                        totals["quiz_total"] += 1; totals["quiz_foundation"] += "foundation" in q["pathways"]; totals["quiz_standard"] += "standard" in q["pathways"]
                        if q["question_type"] in ("mcq", "true_false"):
                            keys = [o["key"] for o in q["options"]]; texts = [o["display_text"] for o in q["options"]]
                            if q["correct_option_key"] not in keys: problems.append(f"{q['question_id']}: bad correct key")
                            if len(set(texts)) != len(texts): problems.append(f"{q['question_id']}: duplicate options")
                        if not q["display_explanation"] and not q["display_solution_steps"]: problems.append(f"{q['question_id']}: no explanation")
                        chk(q["verification"]["_check_expression"], q["question_id"])
                    for p in ("foundation", "standard"):
                        if ch["questions"] and not ch["pathway_question_order"][p]: problems.append(f"{ch['display_name']}: no {p} quiz questions")
                elif n == "Formula_Bank":
                    if not ch["entries"]: pg["empty"].setdefault("formula_bank", []).append(ch["display_name"])
                    for e in ch["entries"]:
                        totals["formula_entries"] += 1; chk(e["verification"]["_check_expression"], e["entry_id"])
                elif n == "Past_Papers":
                    totals["past_paper_questions"] += len(ch["questions"])
                    if not ch["questions"]: pg["empty"].setdefault("past_papers", []).append(ch["display_name"])
                    for q in ch["questions"]:
                        chk(q.get("verification", {}).get("_check_expression"), q["question_id"])
            # notes check expressions live in content modules; validated through checks in build-time worked examples
    # worked example / practice checks from content modules
    sys.path.insert(0, HERE); import importlib.util
    for f in sorted(os.listdir(os.path.join(HERE, "content"))):
        if not f.endswith(".py"): continue
        spec = importlib.util.spec_from_file_location(f[:-3], os.path.join(HERE, "content", f)); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        for i, k in enumerate(m.CH["concepts"], 1):
            for key in ("ex", "sx", "tf", "ts"):
                if k[key] and k[key].get("check"):
                    totals["checks_run"] += 1
                    try: ok = bool(eval(k[key]["check"], dict(SAFE, __builtins__={})))
                    except Exception as e: ok = False
                    if not ok: totals["checks_failed"] += 1; problems.append(f"CHECK FAILED {f} concept {i} {key}: {k[key]['check']}")
    return totals, per_grade, problems

if __name__ == "__main__":
    t, pg, pr = run()
    print(json.dumps(t, indent=1)); print(json.dumps({g: {"chapters": v["chapters"], "notes_complete": v["notes_complete"]} for g, v in pg.items()}))
    print(f"PROBLEMS ({len(pr)}):"); [print(" -", p) for p in pr[:80]]
