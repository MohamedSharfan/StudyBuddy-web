#!/usr/bin/env python3
"""
StudyBuddy Science Notes builder (English medium).

Source: content/science-notes-src/<medium>/g<G>/cNN_<pathway>.sbn  (authoring format, see deliverables/science-notes-en/TECHNICAL_STRUCTURE.md)
Output:
  1. Site files (schema 1.1.0, unchanged layout):
       content/science-ol-en/Science_G<G>_EN_Notes/data/Science_G<G>_EN_Notes.json
       content/science-ol-en/Science_G<G>_EN_Notes/assets/images/image_manifest.json (new images merged in)
  2. Delivery files (pathway-wise):
       deliverables/science-notes-en/Science_English_Foundation_Notes.json
       deliverables/science-notes-en/Science_English_Standard_Notes.json
Run:  python3 -I content/science-notes-src/build_notes.py [--zip] [--check]
"""
import json, os, re, sys, copy, zipfile, shutil, collections

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "content", "science-notes-src")
SITE = os.path.join(ROOT, "content", "science-ol-en")
PUBLIC = os.path.join(ROOT, "public", "science")
OUT = os.path.join(ROOT, "deliverables", "science-notes-en")
MEDIUM = "en"

CALLOUTS = {"did_you_know", "science_around_you", "think_about_it", "observe_it", "remember_this",
            "common_mistake", "quick_check", "exam_tip", "try_it_yourself"}
REVEAL = {"think_about_it", "quick_check", "try_it_yourself"}
LEVELS = {"foundation", "intermediate", "exam"}

errors, warnings = [], []


def err(where, msg):
    errors.append(f"{where}: {msg}")


# ---------------------------------------------------------------- parser
FIELD_KEYS = {
    "def": {"simple"},
    "formula": {"expr", "sym", "rearr"},
    "example": {"problem", "given", "find", "step", "answer", "mistake", "img"},
    "exp": {"aim", "need", "safety", "step", "care", "obs", "concl", "why", "tip", "img"},
    "eq": {"word", "eq", "why"},
    "callout": {"q", "a", "why"},
}
JOIN = {"obs", "concl", "why"}  # repeated lines become separate lines of one field
REPEAT = {"given", "step", "need", "safety", "care", "sym", "rearr"}


def parse_fields(kind, lines, where):
    """key: value lines, continuation lines appended with a newline."""
    keys = FIELD_KEYS[kind]
    out, last = collections.OrderedDict(), None
    pre = []
    for ln in lines:
        m = re.match(r"^([a-z]+):\s?(.*)$", ln)
        if m and m.group(1) in keys:
            k, v = m.group(1), m.group(2)
            if k in REPEAT:
                out.setdefault(k, []).append(v)
            elif k in out and k in JOIN:
                out[k] = out[k] + "\n" + v
            else:
                if k in out:
                    err(where, f"duplicate field {k}")
                out[k] = v
            last = k
        else:
            if last is None:
                pre.append(ln)
                continue
            if isinstance(out[last], list):
                out[last][-1] = (out[last][-1] + "\n" + ln) if ln.strip() else out[last][-1] + "\n"
            else:
                out[last] = (out[last] + "\n" + ln) if ln.strip() else out[last] + "\n"
    clean = lambda s: re.sub(r"\n{3,}", "\n\n", s).strip()
    for k, v in out.items():
        out[k] = [clean(x) for x in v] if isinstance(v, list) else clean(v)
    return out, clean("\n".join(pre))


def split_paragraphs(lines):
    paras, cur = [], []
    for ln in lines:
        if ln.strip():
            cur.append(ln.rstrip())
        elif cur:
            paras.append("\n".join(cur)); cur = []
    if cur:
        paras.append("\n".join(cur))
    return paras


def make_block(kind, arg, lines, where):
    arg = arg.strip()
    if kind == "text":
        # Runs of "- " lines inside prose become bullet lists (the site draws text lines as plain paragraphs).
        out = []
        for p in split_paragraphs(lines):
            prose, items = [], []
            for ln in p.split("\n"):
                if re.match(r"^\s*- ", ln):
                    if prose:
                        out.append({"type": "text", "text": "\n".join(prose)}); prose = []
                    items.append(re.sub(r"^\s*- ", "", ln).rstrip())
                else:
                    if items:
                        out.append({"type": "bullets", "items": items}); items = []
                    prose.append(ln)
            if prose:
                out.append({"type": "text", "text": "\n".join(prose)})
            if items:
                out.append({"type": "bullets", "items": items})
        return out
    if kind == "h":
        if not arg:
            err(where, "empty heading")
        return [{"type": "heading", "text": arg}]
    if kind == "bullets":
        items = []
        for ln in lines:
            if re.match(r"^\s*- ", ln):
                items.append(re.sub(r"^\s*- ", "", ln).rstrip())
            elif ln.strip():
                if not items:
                    err(where, f"bullet continuation without item: {ln[:40]}")
                    continue
                items[-1] += "\n" + ln.strip()
        if not items:
            err(where, "empty bullets")
        b = {"type": "bullets", "items": items}
        if arg:
            b["title"] = arg
        return [b]
    if kind == "def":
        f, pre = parse_fields("def", lines, where)
        if not arg or not pre:
            err(where, "definition needs term and text")
        b = {"type": "definition", "term": arg, "definition": pre}
        if f.get("simple"):
            b["simple_explanation"] = f["simple"]
        return [b]
    if kind == "table":
        rows = [[c.strip() for c in ln.split("|")] for ln in lines if ln.strip()]
        if len(rows) < 2:
            err(where, "table needs header + rows")
            return []
        n = len(rows[0])
        for r in rows:
            if len(r) != n:
                err(where, f"table row has {len(r)} cells, header has {n}: {r}")
        b = {"type": "table", "headers": rows[0], "rows": rows[1:]}
        if arg:
            b["caption"] = arg
        return [b]
    if kind == "img":
        ref, _, cap = arg.partition("|")
        return [{"type": "image", "image_ref": ref.strip(), "caption": cap.strip()}]
    if kind == "formula":
        f, pre = parse_fields("formula", lines, where)
        if not f.get("expr"):
            err(where, "formula without expr")
        syms = []
        for s in f.get("sym", []):
            p = [x.strip() for x in s.split("|")]
            p += [""] * (3 - len(p))
            syms.append({"symbol": p[0], "meaning": p[1], "unit": p[2]})
        b = {"type": "formula", "name": arg or "Formula", "expression": f.get("expr", ""), "symbols": syms}
        if f.get("rearr"):
            b["rearrangements"] = f["rearr"]
        return [b]
    if kind == "vocab":
        items = []
        for ln in lines:
            if not ln.strip():
                continue
            p = [x.strip() for x in ln.split("|")]
            p += [""] * (3 - len(p))
            items.append({"term": p[0], "simple_meaning": p[1], "example": p[2]})
        return [{"type": "vocabulary", "items": items}]
    if kind == "example":
        title, _, level = arg.partition("|")
        level = level.strip() or "foundation"
        if level not in LEVELS:
            err(where, f"bad level {level}")
        f, pre = parse_fields("example", lines, where)
        if pre:
            err(where, f"example text outside fields: {pre[:50]}")
        steps = []
        for s in f.get("step", []):
            w, _, e = s.partition("||")
            steps.append({"step": len(steps) + 1, "working": w.strip(), "explanation": e.strip()})
        if not f.get("problem") or not steps or not f.get("answer"):
            err(where, "example needs problem, step, answer")
        b = {"type": "worked_example", "title": title.strip(), "level": level, "problem": f.get("problem", ""),
             "given": f.get("given", []), "required": f.get("find", ""), "steps": steps, "final_answer": f.get("answer", "")}
        if f.get("mistake"):
            b["common_mistake"] = f["mistake"]
        if f.get("img"):
            b["image_ref"] = f["img"]
        return [b]
    if kind == "exp":
        f, pre = parse_fields("exp", lines, where)
        if pre:
            err(where, f"experiment text outside fields: {pre[:50]}")
        for k in ("aim", "step", "obs", "concl"):
            if not f.get(k):
                err(where, f"experiment missing {k}")
        b = {"type": "experiment", "title": arg or "Activity", "aim": f.get("aim", ""), "materials": f.get("need", []),
             "safety": f.get("safety", []), "steps": f.get("step", []), "observations": f.get("obs", ""),
             "conclusion": f.get("concl", ""), "explanation": f.get("why", ""), "exam_tip": f.get("tip", "")}
        if f.get("care"):
            b["precautions"] = f["care"]
        if f.get("img"):
            b["image_ref"] = f["img"]
        return [b]
    if kind == "eq":
        f, pre = parse_fields("eq", lines, where)
        if not (f.get("eq") or f.get("word")):
            err(where, "equation block empty")
        b = {"type": "chemical_equation", "title": arg or "Equation"}
        if f.get("word"): b["word_equation"] = f["word"]
        if f.get("eq"): b["equation"] = f["eq"]
        if f.get("why") or pre: b["explanation"] = "\n".join(x for x in (pre, f.get("why", "")) if x)
        return [b]
    if kind == "callout":
        ct = arg
        if ct not in CALLOUTS:
            err(where, f"bad callout type {ct}")
        if ct in REVEAL:
            f, pre = parse_fields("callout", lines, where)
            if not f.get("q") or not f.get("a"):
                err(where, "reveal callout needs q and a")
            b = {"type": "callout", "callout_type": ct, "question": f.get("q", ""), "answer": f.get("a", ""), "reveal": True}
            if f.get("why"): b["explanation"] = f["why"]
            return [b]
        text = "\n".join(l.rstrip() for l in lines).strip()
        text = re.sub(r"\n{3,}", "\n\n", text)
        if not text:
            err(where, "empty callout")
        return [{"type": "callout", "callout_type": ct, "text": text}]
    err(where, f"unknown block kind ::{kind}")
    return []


def parse_file(path):
    rel = os.path.relpath(path, SRC)
    doc = {"intro": {"what_you_will_learn": [], "why_it_matters": "", "after_this_chapter": ""},
           "before": [], "topics": [], "summary": {"summary": [], "key_formulae": [], "essential_exam_points": [], "learning_checklist": []}}
    section, target = None, None
    cur_kind, cur_arg, cur_lines, cur_line_no = "text", "", [], 0

    def flush():
        nonlocal cur_kind, cur_arg, cur_lines
        if target is not None and (cur_kind != "text" or any(l.strip() for l in cur_lines)):
            target.extend(make_block(cur_kind, cur_arg, cur_lines, f"{rel}:{cur_line_no}"))
        cur_kind, cur_arg, cur_lines = "text", "", []

    text = open(path, encoding="utf-8").read().replace("\r\n", "\n")
    for no, ln in enumerate(text.split("\n"), 1):
        if ln.startswith("%%"):
            continue  # comment
        if ln.startswith("@"):
            flush()
            m = re.match(r"^@(\w+)\s*(.*)$", ln)
            tag, rest = m.group(1), m.group(2)
            section = tag
            if tag == "intro" or tag == "summary":
                target = None
            elif tag == "before":
                target = doc["before"]
            elif tag == "topic":
                mm = re.match(r"^(\d+)\s+(.+)$", rest)
                if not mm:
                    err(f"{rel}:{no}", "bad @topic line")
                    continue
                t = {"n": int(mm.group(1)), "title": mm.group(2).strip(), "blocks": []}
                doc["topics"].append(t)
                target = t["blocks"]
            else:
                err(f"{rel}:{no}", f"unknown section @{tag}")
            continue
        if section in ("intro", "summary"):
            if not ln.strip():
                continue
            m = re.match(r"^(learn|why|after|sum|formula|exam|check):\s?(.*)$", ln)
            if not m:
                # continuation
                if section == "intro" and doc["intro"].get("_last"):
                    k = doc["intro"]["_last"]
                    if isinstance(doc["intro"][k], list): doc["intro"][k][-1] += " " + ln.strip()
                    else: doc["intro"][k] += "\n" + ln.strip()
                elif section == "summary" and doc["summary"].get("_last"):
                    doc["summary"][doc["summary"]["_last"]][-1] += " " + ln.strip()
                else:
                    err(f"{rel}:{no}", f"stray line in @{section}: {ln[:40]}")
                continue
            k, v = m.group(1), m.group(2).strip()
            if section == "intro":
                key = {"learn": "what_you_will_learn", "why": "why_it_matters", "after": "after_this_chapter"}.get(k)
                if not key: err(f"{rel}:{no}", f"bad intro key {k}"); continue
                if key == "what_you_will_learn": doc["intro"][key].append(v)
                else: doc["intro"][key] = v
                doc["intro"]["_last"] = key
            else:
                key = {"sum": "summary", "formula": "key_formulae", "exam": "essential_exam_points", "check": "learning_checklist"}.get(k)
                if not key: err(f"{rel}:{no}", f"bad summary key {k}"); continue
                doc["summary"][key].append(v)
                doc["summary"]["_last"] = key
            continue
        m = re.match(r"^::(\w+)\s*(.*)$", ln)
        if m:
            flush()
            cur_kind, cur_arg, cur_lines, cur_line_no = m.group(1), m.group(2), [], no
            if cur_kind in ("h", "img"):  # one-line blocks
                flush()
            continue
        if cur_kind in ("table", "vocab", "bullets") and not ln.strip() and cur_lines:
            flush()  # a blank line ends a list-like block
            continue
        if cur_kind not in ("text", "table", "vocab", "bullets") and ln.strip() and cur_lines and not cur_lines[-1].strip():
            # blank line inside a field block: a following line that is not a field key starts a new paragraph
            if not (re.match(r"^([a-z]+):", ln) and re.match(r"^([a-z]+):", ln).group(1) in FIELD_KEYS.get(cur_kind, ())):
                flush()
                cur_line_no = no
        if cur_kind == "text" and not cur_lines:
            cur_line_no = no
        cur_lines.append(ln)
    flush()
    doc["intro"].pop("_last", None)
    doc["summary"].pop("_last", None)
    return doc


# ---------------------------------------------------------------- images
def load_new_images():
    p = os.path.join(SRC, MEDIUM, "images.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else []


def manifest_path(g):
    return os.path.join(SITE, f"Science_G{g}_EN_Notes", "assets", "images", "image_manifest.json")


def all_manifest_assets():
    """asset_id -> asset entry, from every English package manifest (so notes can reuse any verified figure)."""
    out = {}
    for pkg in sorted(os.listdir(SITE)):
        mp = os.path.join(SITE, pkg, "assets", "images", "image_manifest.json")
        if os.path.exists(mp):
            for a in json.load(open(mp, encoding="utf-8"))["assets"]:
                out.setdefault(a["asset_id"], a)
    return out


def image_entry(meta):
    aid = meta["asset_id"]
    m = re.match(r"img_g(\d+)_c(\d+)_(.+)_en$", aid)
    g, c = int(m.group(1)), int(m.group(2))
    return {"asset_id": aid, "base_asset_id": aid[:-3], "grade": g, "chapter_id": f"sci_g{g}_c{c:02d}",
            "topic_id": meta.get("topic_id", ""), "language": "en", "image_type": meta.get("image_type", "labelled_diagram"),
            "format": "svg", "relative_path": f"assets/images/g{g}/c{c:02d}/{aid}.svg",
            "description": meta["description"], "alt_text": meta["alt_text"],
            "scientific_reference": meta.get("scientific_reference", f"Science Grade {g} textbook (NIE), Chapter {c}"),
            "reuse_status": "original_work_studybuddy", "verification_status": "checked_against_textbook_by_author_review"}


# ---------------------------------------------------------------- build
def number_blocks(blocks, cid, p, tn):
    out = []
    for i, b in enumerate(blocks, 1):
        nb = {"block_id": f"{cid}_{p}_t{tn:02d}_b{i:03d}"}
        nb.update(b)
        out.append(nb)
    return out


def collect_refs(blocks):
    for b in blocks:
        if b.get("image_ref"):
            yield b["image_ref"]


def build(do_zip=False, check_only=False):
    new_imgs = {m["asset_id"]: m for m in load_new_images()}
    known = all_manifest_assets()
    for aid, m in new_imgs.items():
        known[aid] = image_entry(m)
        f = os.path.join(PUBLIC, f"g{known[aid]['grade']}", f"c{int(aid.split('_c')[1][:2]):02d}", f"{aid}.svg")
        if not os.path.exists(f):
            err("images.json", f"SVG file missing for {aid}: {f}")
    pathways_out = {"foundation": [], "standard": []}
    stats = []
    used_imgs = set()
    for g in (10, 11):
        site_file = os.path.join(SITE, f"Science_G{g}_EN_Notes", "data", f"Science_G{g}_EN_Notes.json")
        site = json.load(open(site_file, encoding="utf-8"))
        gch = []
        for ch in site["chapters"]:
            cid, cn = ch["chapter_id"], ch["chapter_number"]
            topic_ids = {t["display_order"]: t for t in ch["topics"]}
            bodies = {}
            for pw in ("foundation", "standard"):
                path = os.path.join(SRC, MEDIUM, f"g{g}", f"c{cn:02d}_{pw}.sbn")
                if not os.path.exists(path):
                    bodies[pw] = None
                    continue
                doc = parse_file(path)
                rel = os.path.relpath(path, SRC)
                p = pw[0]
                got = [t["n"] for t in doc["topics"]]
                if sorted(got) != sorted(topic_ids):
                    err(rel, f"topics {got} != official {sorted(topic_ids)}")
                body = {"introduction": doc["intro"], "before_you_begin": number_blocks(doc["before"], cid, p, 0), "topics": [],
                        "chapter_summary": {k: v for k, v in doc["summary"].items() if v or k != "essential_exam_points"}}
                for t in doc["topics"]:
                    off = topic_ids.get(t["n"])
                    if off and off["title"].lower().replace("-", " ") != t["title"].lower().replace("-", " "):
                        warnings.append(f"{rel}: topic {t['n']} title '{t['title']}' vs official '{off['title']}'")
                    body["topics"].append({"topic_id": f"{cid}_t{t['n']:02d}", "display_order": t["n"], "title": off["title"] if off else t["title"],
                                           "blocks": number_blocks(t["blocks"], cid, p, t["n"])})
                if not doc["intro"]["what_you_will_learn"] or not doc["summary"]["summary"]:
                    err(rel, "intro/summary missing")
                allb = body["before_you_begin"] + [b for t in body["topics"] for b in t["blocks"]]
                for t in body["topics"]:
                    if len(t["blocks"]) < 3:
                        err(rel, f"topic {t['display_order']} has only {len(t['blocks'])} blocks")
                for ref in collect_refs(allb):
                    used_imgs.add(ref)
                    if ref not in known:
                        err(rel, f"unknown image {ref}")
                words = sum(len(json.dumps(b, ensure_ascii=False).split()) for b in allb)
                stats.append({"grade": g, "chapter": cn, "pathway": pw, "blocks": len(allb), "words": words,
                              "images": sum(1 for b in allb if b.get("image_ref")),
                              "examples": sum(1 for b in allb if b["type"] == "worked_example"),
                              "experiments": sum(1 for b in allb if b["type"] == "experiment"),
                              "headings": sum(1 for b in allb if b["type"] == "heading")})
                bodies[pw] = body
            if bodies["foundation"] and bodies["standard"]:
                ch["content_status"] = "complete"
                ch["pathways"] = {"foundation": bodies["foundation"], "standard": bodies["standard"]}
                ch["notes_generation"] = "v2_full_teaching_notes"
            for pw in ("foundation", "standard"):
                if bodies[pw]:
                    pathways_out[pw].append((g, {k: ch[k] for k in ("chapter_id", "chapter_number", "display_order", "chapter_name", "topics")}, bodies[pw]))
        if not check_only:
            json.dump(site, open(site_file, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
            # merge new images into the grade's notes manifest
            mp = manifest_path(g)
            man = json.load(open(mp, encoding="utf-8"))
            have = {a["asset_id"] for a in man["assets"]}
            for aid, m in new_imgs.items():
                e = known[aid]
                if e["grade"] == g and aid not in have:
                    man["assets"].append(e)
                elif e["grade"] == g:
                    man["assets"] = [e if a["asset_id"] == aid else a for a in man["assets"]]
            man["asset_count"] = len(man["assets"])
            json.dump(man, open(mp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    # delivery files
    if not check_only:
        os.makedirs(OUT, exist_ok=True)
        for pw, items in pathways_out.items():
            doc = {"schema_version": "2.0.0", "subject_id": "science", "subject_name": "Science", "medium": MEDIUM,
                   "file_type": "notes", "pathway": pw, "pathway_label": pw.title(),
                   "file_name": f"Science_English_{pw.title()}_Notes",
                   "navigation": {"path": ["Science", "Pathway", "Notes", "Grade", "Chapter"], "pathway": pw},
                   "grades": []}
            for g in (10, 11):
                chs = []
                for gg, meta, body in items:
                    if gg == g:
                        c = dict(meta); c["grade"] = g; c["pathway"] = pw; c["medium"] = MEDIUM; c["content"] = body
                        chs.append(c)
                doc["grades"].append({"grade": g, "chapter_count": len(chs), "chapters": chs})
            json.dump(doc, open(os.path.join(OUT, f"Science_English_{pw.title()}_Notes.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        # assets for delivery
        man = {"schema_version": "1.1.0", "medium": MEDIUM, "assets": [known[a] for a in sorted(used_imgs) if a in known]}
        man["asset_count"] = len(man["assets"])
        json.dump(man, open(os.path.join(OUT, "image_manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        json.dump(stats, open(os.path.join(OUT, "build_stats.json"), "w"), indent=1)
    return stats, used_imgs, known


def make_zip(used, known):
    zp = os.path.join(OUT, "Science_English_Medium_Notes.zip")
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as z:
        for f in ("Science_English_Foundation_Notes.json", "Science_English_Standard_Notes.json", "image_manifest.json",
                  "COVERAGE_AUDIT.md", "TECHNICAL_STRUCTURE.md"):
            p = os.path.join(OUT, f)
            if os.path.exists(p):
                z.write(p, f"Science_English_Medium_Notes/{f}")
        for a in sorted(used):
            e = known[a]
            src = os.path.join(PUBLIC, e["relative_path"].replace("assets/images/", ""))
            z.write(src, f"Science_English_Medium_Notes/{e['relative_path']}")
    return zp


if __name__ == "__main__":
    check = "--check" in sys.argv
    stats, used, known = build(check_only=check)
    for w in warnings:
        print("WARN", w)
    for e in errors:
        print("ERROR", e)
    tot = collections.defaultdict(int)
    for s in stats:
        print(f"G{s['grade']} c{s['chapter']:02d} {s['pathway']:10s} blocks={s['blocks']:4d} words~{s['words']:6d} img={s['images']:3d} ex={s['examples']:2d} exp={s['experiments']:2d} h={s['headings']}")
    print(f"{len(errors)} errors, {len(warnings)} warnings, {len(used)} images used")
    if "--zip" in sys.argv and not errors:
        print(make_zip(used, known))
    sys.exit(1 if errors else 0)
