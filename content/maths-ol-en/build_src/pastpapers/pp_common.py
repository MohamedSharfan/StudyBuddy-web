"""Helpers for authoring past-paper questions.

Each session module defines SESSION (metadata) and QUESTIONS (list built with Q()) and EXCLUDED
(list of (paper, part, number, reason)). pp_build.collect() turns them into the JSON schema.
"""

def cid(grade, n):
    return f"math-g{grade}-c{n:02d}"

def Q(n, question, answer, primary, secondary=(), f=(), s=(), mk=(), check=None,
      fig=None, marks=2, paper=1, part="A", facility=None, adapted_figure=False, qtype="short_answer",
      wording=None):
    """n: question number; primary/secondary: (grade, chapter) tuples;
    f: Foundation steps (friendly, with reasons); s: Standard steps (concise);
    mk: official partial-mark steps as printed in the source;
    fig: words describing the figure when the original question relies on one."""
    return dict(n=n, question=question, answer=answer, primary=primary, secondary=list(secondary),
                f=list(f), s=list(s), mk=list(mk), check=check, fig=fig, marks=marks, paper=paper,
                part=part, facility=facility, adapted_figure=adapted_figure, qtype=qtype, wording=wording)
