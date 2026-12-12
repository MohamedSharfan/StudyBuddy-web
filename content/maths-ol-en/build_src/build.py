"""Assembles the 10 StudyBuddy Mathematics (English medium) content files + supporting assets.
Run:  python -I build.py   (from anywhere; paths are resolved relative to this file)"""
import sys, os, json, importlib.util, hashlib, random, datetime, re, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import chapters as CHX
import diagrams as DG
import fb_extra_g10, fb_extra_g11
FB_EXTRA = {**fb_extra_g10.EXTRA, **fb_extra_g11.EXTRA}  # supplements; only fill fields a chapter leaves empty

ROOT = os.path.join(os.path.dirname(HERE), "StudyBuddy_Mathematics_English")
if os.name == "nt" and not ROOT.startswith("\\\\?\\"):
    ROOT = "\\\\?\\" + ROOT  # extended-length path (working folder path is very long)
SUP = os.path.join(ROOT, "Supporting_Technical_Assets")
DIAG_DIR = os.path.join(SUP, "Diagram_Assets")
SCHEMA_VERSION = "1.0.0"
UPDATED_NOTES = os.path.join(os.path.dirname(HERE), "updated_notes")
UPDATED_NOTES_PUBLIC = os.path.join(os.path.dirname(HERE), "..", "..", "public", "maths", "notes")

PATHWAYS = [
 {"pathway_id": "foundation", "display_order": 1, "display_name": "Foundation Pathway",
  "display_description": "Build your confidence in Mathematics through simple explanations, practical examples and step-by-step guidance."},
 {"pathway_id": "standard", "display_order": 2, "display_name": "Standard Pathway",
  "display_description": "Strengthen your mathematical knowledge, practise effectively and prepare confidently for your examinations."},
]
SECTIONS = [("notes", "Notes"), ("flashcards", "Flashcards"), ("quizzes", "Quizzes"), ("past_papers", "Past Papers"), ("formula_bank", "Formula Bank")]
PMAP = {"b": ["foundation", "standard"], "f": ["foundation"], "s": ["standard"]}
DIFF = {"E": "easy", "I": "intermediate", "A": "advanced"}
DIFF_DISPLAY = {"E": "Easy", "I": "Intermediate", "A": "Advanced"}
KIND_DISPLAY = {"mcq": "Multiple choice", "numeric": "Numerical answer", "fill_blank": "Fill in the blank",
                "true_false": "True or false", "short_answer": "Problem solving"}

def load_module(path, name):
    spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m); return m

def seeded_shuffle(items, key):
    r = random.Random(int(hashlib.sha256(key.encode()).hexdigest(), 16) % (2**32)); items = list(items); r.shuffle(items); return items

def diagram_ref(name, alts):
    if not name: return None
    if name not in alts: raise KeyError(f"unknown diagram {name}")
    return {"asset_id": name, "file": f"Supporting_Technical_Assets/Diagram_Assets/{name}.svg", "format": "svg", "display_alt_text": alts[name]}

def worked(e, with_why):
    if not e: return None
    return {"type": "worked_example", "display_label": "Worked Example", "display_question": e["question"],
            "display_steps": [{"display_step": s["step"], **({"display_reason": s["why"]} if with_why and s["why"] else {})} for s in e["steps"]],
            "display_answer": e["answer"]}

def practice(t, label):
    if not t: return None
    b = {"type": "practice", "display_label": label, "display_question": t["question"], "answer_hidden_by_default": True,
         "display_answer": t["answer"]}
    if t.get("hint"): b["display_hint"] = t["hint"]
    if t.get("solution"): b["display_solution"] = t["solution"]
    return b

def notes_for(ch, mod, alts, pathway):
    c = mod.CH; concepts = []
    for i, k in enumerate(c["concepts"], 1):
        blocks = []
        add = lambda b: b and blocks.append(b)
        if pathway == "foundation":
            if k["pre"]: add({"type": "foundation_reminder", "display_label": "Before You Start", "display_text": k["pre"]})
            add(k["f"] and {"type": "explanation", "display_text": k["f"]})
            add(k["life"] and {"type": "real_life_example", "display_label": "Real-Life Example", "display_text": k["life"]})
            add(k["rule"] and {"type": "rule", "display_label": "Rule", "display_text": k["rule"]})
            add(k["diagram"] and {"type": "diagram", "diagram": diagram_ref(k["diagram"], alts)})
            add(worked(k["ex"], True))
            add(k["tip"] and {"type": "tip", "display_label": "Tip", "display_text": k["tip"]})
            add(k["mistake"] and {"type": "common_mistake", "display_label": "Common Mistake", "display_text": k["mistake"]})
            add(practice(k["tf"] or k["ts"], "Try It Yourself"))
        else:
            add((k["s"] or k["f"]) and {"type": "explanation", "display_text": k["s"] or k["f"]})
            add((k["s_rule"] or k["rule"]) and {"type": "rule", "display_label": "Key Rule", "display_text": k["s_rule"] or k["rule"]})
            add(k["diagram"] and {"type": "diagram", "diagram": diagram_ref(k["diagram"], alts)})
            add(worked(k["sx"] or k["ex"], False))
            add(k["tip"] and {"type": "tip", "display_label": "Technique", "display_text": k["tip"]})
            add(k["mistake"] and {"type": "common_mistake", "display_label": "Common Mistake", "display_text": k["mistake"]})
            add(k["exam"] and {"type": "exam_tip", "display_label": "Exam Tip", "display_text": k["exam"]})
            add(practice(k["ts"] or k["tf"], "Check Your Understanding"))
        concepts.append({"concept_id": f"{ch['chapter_id']}-n{i:02d}", "sequence": i, "display_title": k["title"], "blocks": blocks})
    out = {"display_introduction": c["intro_f"] if pathway == "foundation" else c["intro_s"], "concepts": concepts}
    if pathway == "foundation" and c.get("pre"):
        out["display_foundation_knowledge"] = c["pre"]
    return out

def chapter_head(ch):
    return {"chapter_id": ch["chapter_id"], "sequence": ch["sequence"], "display_name": ch["display_name"],
            "textbook_reference": ch["textbook"], "subtopics": ch["subtopics"]}

def markdown_math(text):
    """Turn the LaTeX notation used in the new notes into readable plain math."""
    text = re.sub(r"\\(?:dfrac|tfrac|frac)\{([^{}]*)\}\{([^{}]*)\}", r"(\1)/(\2)", text)
    # Repeat to resolve simple nested fractions from the inside out.
    for _ in range(8):
        updated = re.sub(r"\\(?:dfrac|tfrac|frac)\{([^{}]*)\}\{([^{}]*)\}", r"(\1)/(\2)", text)
        if updated == text: break
        text = updated
    text = re.sub(r"\\sqrt\{([^{}]*)\}", r"√(\1)", text)
    text = re.sub(r"\\hat\{([^{}]*)\}", r"\1̂", text)
    text = re.sub(r"\\bar\{([^{}]*)\}", r"\1̄", text)
    text = re.sub(r"\\(?:text|mathrm|mathbf|mathbb|boxed|overline|underline)\{([^{}]*)\}", r"\1", text)
    text = re.sub(r"\\begin\{(?:aligned|array|cases|matrix|pmatrix|bmatrix)\}(?:\{[^}]*\})?", "", text)
    text = re.sub(r"\\end\{(?:aligned|array|cases|matrix|pmatrix|bmatrix)\}", "", text)
    text = text.replace("\\\\", "<br>")
    symbols = {
        r"\times": "×", r"\cdot": "·", r"\div": "÷", r"\pi": "π", r"\theta": "θ",
        r"\angle": "∠", r"\triangle": "△", r"\parallel": "∥", r"\perp": "⊥",
        r"\le": "≤", r"\ge": "≥", r"\neq": "≠", r"\ne": "≠", r"\approx": "≈",
        r"\equiv": "≡", r"\cap": "∩", r"\cup": "∪", r"\in": "∈", r"\notin": "∉",
        r"\Rightarrow": "⇒", r"\Longrightarrow": "⇒", r"\to": "→", r"\therefore": "∴",
        r"\pm": "±", r"\mp": "∓", r"\sum": "Σ", r"\log": "log", r"\lg": "lg",
        r"\sin": "sin", r"\cos": "cos", r"\tan": "tan", r"\circ": "°", r"\%": "%",
        r"\ldots": "…", r"\dots": "…", r"\cdots": "⋯", r"\quad": " ", r"\qquad": "  ",
        r"\,": " ", r"\;": " ", r"\!": "", r"\left": "", r"\right": "",
        r"\{": "{", r"\}": "}", r"\_": "_", r"\checkmark": "✓", r"\blacksquare": "■",
        r"\Longleftrightarrow": "⇔", r"\iff": "⇔", r"\implies": "⇒", r"\propto": "∝",
        r"\varnothing": "∅", r"\infty": "∞", r"\alpha": "α", r"\beta": "β", r"\gamma": "γ",
        r"\Delta": "Δ", r"\ell": "ℓ", r"\gtrless": "≷", r"\setminus": "\\",
    }
    for source, target in sorted(symbols.items(), key=lambda pair: -len(pair[0])): text = text.replace(source, target)
    text = re.sub(r"\\(?:[a-zA-Z]+)", "", text)
    text = text.replace("\\(", "").replace("\\)", "").replace("\\[", "").replace("\\]", "")
    text = text.replace("$$", "").replace("$", "")
    text = re.sub(r"\\hat\s*([A-Za-z])", r"\1̂", text)
    text = re.sub(r"\\bar\s*([A-Za-z])", r"\1̄", text)
    return text

def updated_markdown_notes(grade, number, pathway, source):
    chapter = next(c for g in source["grades"] if g["grade"] == grade for c in g["chapters"] if c["chapter_number"] == number)
    markdown = markdown_math(chapter["content_markdown"])
    markdown = re.sub(r"!\[([^]]*)\]\((assets/[^)]+)\)", r"![\1](/maths/notes/\2)", markdown)
    headings = re.findall(r"^##\s+(.+?)\s*#*\s*$", markdown, re.M)
    return {"display_markdown": markdown, "concepts": [{"display_title": h, "blocks": []} for h in headings]}

def file_head(grade, section, title):
    return {"schema_version": SCHEMA_VERSION, "file_type": "studybuddy_content",
            "generated_on": datetime.date.today().isoformat(),
            "subject": {"subject_id": "mathematics", "display_name": "Mathematics"},
            "medium": {"medium_id": "en", "display_name": "English"},
            "grade": {"grade_id": f"g{grade}", "value": grade, "display_name": f"Grade {grade}"},
            "learning_section": {"section_id": section, "display_name": title},
            "pathways": PATHWAYS, "math_notation": "unicode_plain_text"}

def build(past_papers=None):
    idx = CHX.index(); alts = DG.render_all(DIAG_DIR)
    new_notes = {}
    for pathway in ("foundation", "standard"):
        fn = os.path.join(UPDATED_NOTES, f"Mathematics_English_{pathway.title()}_Notes.json")
        with open(fn, encoding="utf-8") as fh: new_notes[pathway] = json.load(fh)
    if os.path.isdir(os.path.join(UPDATED_NOTES, "assets")):
        if os.path.isdir(UPDATED_NOTES_PUBLIC): shutil.rmtree(UPDATED_NOTES_PUBLIC)
        os.makedirs(UPDATED_NOTES_PUBLIC, exist_ok=True)
        shutil.copytree(os.path.join(UPDATED_NOTES, "assets"), os.path.join(UPDATED_NOTES_PUBLIC, "assets"))
    status = {"missing_content_modules": [], "files": {}}
    pp_by_ch = {}
    for q in (past_papers or []):
        pp_by_ch.setdefault(q["primary_chapter_id"], []).append(q)
    for grade in (10, 11):
        chs = [c for c in idx if c["grade"] == grade]
        files = {k: file_head(grade, k, t) for k, t in SECTIONS}
        for k in files: files[k]["chapters"] = []
        for ch in chs:
            path = os.path.join(HERE, "content", f"g{grade}_c{ch['sequence']:02d}.py")
            if not os.path.exists(path):
                status["missing_content_modules"].append(ch["chapter_id"]); mod = None
            else:
                mod = load_module(path, f"g{grade}_c{ch['sequence']:02d}")
            head = chapter_head(ch)
            # ---- notes
            n = dict(head); n["pathways"] = {p: updated_markdown_notes(grade, ch["sequence"], p, new_notes[p]) for p in ("foundation", "standard")}
            files["notes"]["chapters"].append(n)
            # ---- flashcards
            cards = []
            for i, (front, back, p) in enumerate(mod.CH["cards"] if mod else [], 1):
                cards.append({"card_id": f"{ch['chapter_id']}-fc{i:03d}", "pathways": PMAP[p], "shared": p == "b",
                              "display_front": front, "display_back": back})
            fc = dict(head); fc["cards"] = cards
            fc["pathway_card_ids"] = {p: [c["card_id"] for c in cards if p in c["pathways"]] for p in ("foundation", "standard")}
            files["flashcards"]["chapters"].append(fc)
            # ---- quizzes
            qs = []
            for i, qq in enumerate(mod.CH["quiz"] if mod else [], 1):
                qid = f"{ch['chapter_id']}-q{i:03d}"
                item = {"question_id": qid, "pathways": PMAP[qq["p"]], "difficulty": DIFF[qq["d"]], "display_difficulty": DIFF_DISPLAY[qq["d"]],
                        "question_type": qq["kind"], "display_question_type": KIND_DISPLAY[qq["kind"]],
                        "display_question": qq["question"], "chapter_id": ch["chapter_id"], "source_type": "original_studybuddy_practice"}
                if qq["kind"] == "mcq":
                    opts = seeded_shuffle([qq["answer"]] + qq["opts"], qid)
                    keys = "ABCD"[:len(opts)]
                    item["options"] = [{"key": k, "display_text": o} for k, o in zip(keys, opts)]
                    item["correct_option_key"] = keys[opts.index(qq["answer"])]
                elif qq["kind"] == "true_false":
                    item["options"] = [{"key": "A", "display_text": "True"}, {"key": "B", "display_text": "False"}]
                    item["correct_option_key"] = "A" if qq["answer"] == "True" else "B"
                item["display_correct_answer"] = qq["answer"]
                if qq["accept"]: item["accepted_answers"] = qq["accept"]
                if qq["hint"]: item["display_hint"] = qq["hint"]
                item["display_solution_steps"] = qq["steps"]
                item["display_explanation"] = qq["exp"]
                if qq["diagram"]: item["diagram"] = diagram_ref(qq["diagram"], alts)
                item["verification"] = {"method": "automated_numeric_check" if qq["check"] else "manual_review", "_check_expression": qq["check"]}
                qs.append(item)
            order = {"E": 0, "I": 1, "A": 2}
            qz = dict(head); qz["questions"] = qs
            qz["pathway_question_order"] = {p: [x["question_id"] for x in sorted([x for x in qs if p in x["pathways"]], key=lambda x: order[x["difficulty"][0].upper()])] for p in ("foundation", "standard")}
            files["quizzes"]["chapters"].append(qz)
            # ---- formula bank
            ents = []
            for i, f in enumerate(mod.CH["formulas"] if mod else [], 1):
                f = dict(f)
                for k, v in FB_EXTRA.get((grade, ch["sequence"], i), {}).items():
                    if not f.get(k): f[k] = v
                e = {"entry_id": f"{ch['chapter_id']}-fb{i:02d}", "pathways": ["foundation", "standard"], "entry_type": f["kind"],
                     "display_name": f["name"], "display_formula": f["formula"]}
                for key, out in (("symbols", "display_symbols"), ("when", "display_when_to_use"), ("units", "display_units"), ("example", "display_example"),
                                 ("conditions", "display_conditions"), ("mistake", "display_common_mistake")):
                    if f[key]: e[out] = f[key]
                e["pathway_notes"] = {"foundation": f["f_note"], "standard": f["s_note"]}
                e["verification"] = {"_check_expression": f["check"]}
                ents.append(e)
            fb = dict(head); fb["entries"] = ents; files["formula_bank"]["chapters"].append(fb)
            # ---- past papers
            pq = sorted(pp_by_ch.get(ch["chapter_id"], []), key=lambda x: (x["exam"]["year"], x["exam"]["paper"], x["exam"]["part"], x["sort_key"]))
            pp = dict(head); pp["questions"] = pq
            pp["availability_note"] = None if pq else "No verified past paper questions are available for this chapter yet."
            files["past_papers"]["chapters"].append(pp)
        names = {"notes": "Notes", "flashcards": "Flashcards", "quizzes": "Quizzes", "past_papers": "Past_Papers", "formula_bank": "Formula_Bank"}
        for k, d in files.items():
            fn = os.path.join(ROOT, f"Grade_{grade}_English", f"Mathematics_Grade{grade}_English_{names[k]}.json")
            with open(fn, "w", encoding="utf-8") as fh:
                json.dump(d, fh, ensure_ascii=False, indent=1)
            status["files"][os.path.basename(fn)] = os.path.getsize(fn)
    # ---- chapter index + navigation
    with open(os.path.join(SUP, "Chapter_Index.json"), "w", encoding="utf-8") as fh:
        json.dump({"schema_version": SCHEMA_VERSION, "subject": "mathematics", "medium": "en", "chapters": idx}, fh, ensure_ascii=False, indent=1)
    nav = {"schema_version": SCHEMA_VERSION, "hierarchy": ["subject", "pathway", "learning_section", "grade", "chapter", "content"],
           "rules": ["The Mathematics landing page shows exactly the two pathways below, in display_order.",
                     "Each pathway shows exactly the five learning sections below, in display_order.",
                     "Each section shows Grade 10 and Grade 11; each grade lists chapters in official sequence from this file.",
                     "Examination year, paper number and textbook volume are question/chapter metadata only and must never become navigation nodes."],
           "subject": {"subject_id": "mathematics", "display_name": "Mathematics", "medium_id": "en",
             "pathways": [dict(p, learning_sections=[{"section_id": s, "display_name": t, "display_order": i + 1,
                 "grades": [{"grade_id": f"g{g}", "display_name": f"Grade {g}", "display_order": j + 1,
                     "content_file": f"Grade_{g}_English/Mathematics_Grade{g}_English_{ {'notes':'Notes','flashcards':'Flashcards','quizzes':'Quizzes','past_papers':'Past_Papers','formula_bank':'Formula_Bank'}[s] }.json",
                     "pathway_filter": p["pathway_id"],
                     "chapters": [{"chapter_id": c["chapter_id"], "display_name": c["display_name"], "display_order": c["sequence"]} for c in idx if c["grade"] == g]}
                   for j, g in enumerate((10, 11))]} for i, (s, t) in enumerate(SECTIONS)]) for p in PATHWAYS]}}
    with open(os.path.join(SUP, "Navigation_Configuration.json"), "w", encoding="utf-8") as fh:
        json.dump(nav, fh, ensure_ascii=False, indent=1)
    return status

if __name__ == "__main__":
    pp = []
    ppdir = os.path.join(HERE, "pastpapers")
    if os.path.isdir(ppdir):
        sys.path.insert(0, ppdir)
        import pp_build
        pp = pp_build.collect()
    print(json.dumps(build(pp), indent=1))
