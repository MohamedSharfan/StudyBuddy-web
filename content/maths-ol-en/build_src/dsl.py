"""Compact authoring helpers. Content modules call these; build.py expands them
into the documented JSON schema. Nothing here is student-facing except the text values."""

def ex(question, steps, answer, check=None):
    """Worked example. steps: list of str or (step, why) tuples."""
    norm = []
    for s in steps:
        if isinstance(s, tuple):
            norm.append({"step": s[0], "why": s[1]})
        else:
            norm.append({"step": s, "why": None})
    return {"question": question, "steps": norm, "answer": answer, "check": check}

def tr(question, answer, solution=None, hint=None, check=None):
    """Try It Yourself practice item (answer kept separate from question)."""
    return {"question": question, "hint": hint, "answer": answer, "solution": solution, "check": check}

def concept(title, f=None, life=None, rule=None, ex=None, s=None, sx=None, tip=None,
            mistake=None, exam=None, tf=None, ts=None, pre=None, diagram=None, s_rule=None):
    return dict(title=title, f=f, life=life, rule=rule, ex=ex, s=s, sx=sx, tip=tip,
                mistake=mistake, exam=exam, tf=tf, ts=ts, pre=pre, diagram=diagram, s_rule=s_rule)

def q(kind, d, p, question, answer, opts=None, exp="", steps=None, hint=None,
      check=None, accept=None, diagram=None, concept=None):
    """Quiz question.
    kind: mcq | numeric | fill_blank | true_false | short_answer
    d: E | I | A (easy / intermediate / advanced)
    p: b (both pathways) | f (foundation only) | s (standard only)
    opts (mcq): list of WRONG options; the builder mixes in the answer and shuffles deterministically."""
    return dict(kind=kind, d=d, p=p, question=question, answer=answer, opts=opts, exp=exp,
                steps=steps or [], hint=hint, check=check, accept=accept, diagram=diagram, concept=concept)

def fm(name, formula, symbols=None, when=None, units=None, example=None, conditions=None,
       mistake=None, f_note=None, s_note=None, kind="formula", check=None):
    return dict(name=name, formula=formula, symbols=symbols or [], when=when, units=units,
                example=example, conditions=conditions, mistake=mistake, f_note=f_note,
                s_note=s_note, kind=kind, check=check)

def chapter(intro_f, intro_s, concepts, cards, quiz, formulas, pre=None):
    return dict(intro_f=intro_f, intro_s=intro_s, concepts=concepts, cards=cards,
                quiz=quiz, formulas=formulas, pre=pre)
