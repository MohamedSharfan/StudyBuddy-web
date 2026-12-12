"""Tiny helper for StudyBuddy notes diagrams: consistent fonts, colours, labels with leader lines."""
import html, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
INK, BLUE, RED, GREEN, ORANGE, PURPLE, GREY, BROWN = "#1f2937", "#2563eb", "#dc2626", "#16a34a", "#ea580c", "#7c3aed", "#6b7280", "#92400e"


class SVG:
    def __init__(self, w, h, title=""):
        self.w, self.h, self.items, self.title = w, h, [], title

    def add(self, s):
        self.items.append(s); return self

    def rect(self, x, y, w, h, fill="none", stroke=INK, sw=2, rx=0, extra=""):
        return self.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')

    def circle(self, cx, cy, r, fill="none", stroke=INK, sw=2, extra=""):
        return self.add(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')

    def ellipse(self, cx, cy, rx, ry, fill="none", stroke=INK, sw=2, extra=""):
        return self.add(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')

    def line(self, x1, y1, x2, y2, stroke=INK, sw=2, dash=None, arrow=False, extra=""):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        a = f' marker-end="url(#ah{stroke[1:]})"' if arrow else ""
        if arrow: self._marker(stroke)
        return self.add(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}"{d}{a} {extra}/>')

    def path(self, d, fill="none", stroke=INK, sw=2, arrow=False, dash=None, extra=""):
        a = f' marker-end="url(#ah{stroke[1:]})"' if arrow else ""
        if arrow: self._marker(stroke)
        ds = f' stroke-dasharray="{dash}"' if dash else ""
        return self.add(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{a}{ds} {extra}/>')

    def poly(self, pts, fill="none", stroke=INK, sw=2, closed=True):
        tag = "polygon" if closed else "polyline"
        p = " ".join(f"{x},{y}" for x, y in pts)
        return self.add(f'<{tag} points="{p}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>')

    def text(self, x, y, s, size=14, fill=INK, anchor="middle", weight="normal", italic=False):
        st = ' font-style="italic"' if italic else ""
        lines = str(s).split("\n")
        out = []
        for i, ln in enumerate(lines):
            out.append(f'<text x="{x}" y="{y + i * size * 1.2:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}"{st}>{html.escape(ln)}</text>')
        return self.add("".join(out))

    def label(self, px, py, tx, ty, s, size=13, fill=INK, anchor=None):
        """Leader line from point (px,py) on the drawing to text at (tx,ty)."""
        if anchor is None:
            anchor = "end" if tx < px else "start"
        gap = -4 if anchor == "end" else 4
        self.line(px, py, tx, ty, stroke=GREY, sw=1)
        self.circle(px, py, 2.2, fill=GREY, stroke=GREY, sw=1)
        return self.text(tx + gap, ty + size * 0.35, s, size=size, fill=fill, anchor=anchor)

    def arrow(self, x1, y1, x2, y2, color=INK, sw=2):
        return self.line(x1, y1, x2, y2, stroke=color, sw=sw, arrow=True)

    _markers = None

    def _marker(self, color):
        if self._markers is None: self._markers = set()
        self._markers.add(color)

    def render(self):
        defs = "".join(
            f'<marker id="ah{c[1:]}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{c}"/></marker>'
            for c in sorted(self._markers or []))
        t = f"<title>{html.escape(self.title)}</title>" if self.title else ""
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}" '
                f'font-family="Inter, Arial, Helvetica, sans-serif">{t}<defs>{defs}</defs>'
                f'<rect width="{self.w}" height="{self.h}" fill="#ffffff"/>' + "".join(self.items) + "</svg>")

    def save(self, asset_id):
        import re
        m = re.match(r"img_g(\d+)_c(\d+)_", asset_id)
        d = os.path.join(ROOT, "public", "science", f"g{m.group(1)}", f"c{m.group(2)}")
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, asset_id + ".svg"), "w", encoding="utf-8").write(self.render())
        return os.path.join(d, asset_id + ".svg")


# ---- common apparatus -------------------------------------------------
def test_tube(s, x, y, h=120, w=30, liquid=None, level=0.5, stroke=INK):
    """x,y = top-left of the tube mouth."""
    r = w / 2
    if liquid:
        ly = y + h - (h - r) * level - r
        s.path(f"M{x},{ly} L{x},{y+h-r} A{r},{r} 0 0 0 {x+w},{y+h-r} L{x+w},{ly} Z", fill=liquid, stroke="none")
    s.path(f"M{x},{y} L{x},{y+h-r} A{r},{r} 0 0 0 {x+w},{y+h-r} L{x+w},{y}", stroke=stroke)


def beaker(s, x, y, w=120, h=130, liquid=None, level=0.6):
    if liquid:
        s.rect(x, y + h * (1 - level), w, h * level, fill=liquid, stroke="none")
    s.path(f"M{x-6},{y} L{x},{y+6} L{x},{y+h} L{x+w},{y+h} L{x+w},{y}")


def burner(s, cx, ybase, flame=True):
    """Spirit lamp / burner: base at ybase, flame above."""
    s.rect(cx - 22, ybase - 34, 44, 34, fill="#e5e7eb", rx=6)
    s.rect(cx - 5, ybase - 44, 10, 10, fill="#9ca3af")
    if flame:
        s.path(f"M{cx},{ybase-92} C{cx+16},{ybase-70} {cx+12},{ybase-50} {cx},{ybase-46} C{cx-12},{ybase-50} {cx-16},{ybase-70} {cx},{ybase-92} Z", fill="#fdba74", stroke=ORANGE, sw=1.5)
        s.path(f"M{cx},{ybase-74} C{cx+7},{ybase-62} {cx+5},{ybase-52} {cx},{ybase-49} C{cx-5},{ybase-52} {cx-7},{ybase-62} {cx},{ybase-74} Z", fill="#93c5fd", stroke="none")


def graph(s, ox, oy, w, h, xmax, ymax, xstep, ystep, xlabel, ylabel, grid=True, xfmt=str, yfmt=str):
    """Draw axes with origin (ox,oy) in pixels; returns a function mapping data (x,y) -> pixels."""
    P = lambda x, y: (ox + x / xmax * w, oy - y / ymax * h)
    if grid:
        x = xstep
        while x <= xmax + 1e-9:
            s.line(P(x, 0)[0], oy, P(x, 0)[0], oy - h, stroke="#e5e7eb", sw=1); x += xstep
        y = ystep
        while y <= ymax + 1e-9:
            s.line(ox, P(0, y)[1], ox + w, P(0, y)[1], stroke="#e5e7eb", sw=1); y += ystep
    s.line(ox, oy, ox + w + 15, oy, arrow=True); s.line(ox, oy, ox, oy - h - 15, arrow=True)
    x = 0
    while x <= xmax + 1e-9:
        px = P(x, 0)[0]; s.line(px, oy, px, oy + 5, sw=1); s.text(px, oy + 19, xfmt(round(x, 3)), 12); x += xstep
    y = ystep
    while y <= ymax + 1e-9:
        py = P(0, y)[1]; s.line(ox - 5, py, ox, py, sw=1); s.text(ox - 9, py + 4, yfmt(round(y, 3)), 12, anchor="end"); y += ystep
    s.text(ox + w, oy + 38, xlabel, 13, anchor="end")
    s.text(ox - 5, oy - h - 24, ylabel, 13, anchor="start")
    return P


def plot(s, P, pts, color=RED, sw=2.5, dots=False, fill=None, base=0):
    pp = [P(x, y) for x, y in pts]
    if fill:
        poly = [P(pts[0][0], base)] + pp + [P(pts[-1][0], base)]
        s.add('<polygon points="%s" fill="%s" stroke="none"/>' % (" ".join(f"{x:.1f},{y:.1f}" for x, y in poly), fill))
    s.add('<polyline points="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linejoin="round"/>' % (" ".join(f"{x:.1f},{y:.1f}" for x, y in pp), color, sw))
    if dots:
        for x, y in pp: s.circle(x, y, 3.5, fill=color, stroke=color, sw=1)
