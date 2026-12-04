"""Mathematically constructed SVG diagrams. Every shape is computed from its
measurements (no freehand art). Each generator returns (svg_text, alt_text)."""
import math

INK = "#1f2937"; ACC = "#2563eb"; FILL = "#dbeafe"; FILL2 = "#fde68a"; MUTED = "#6b7280"

def svg(w, h, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" '
            f'style="max-width:{w}px" font-family="Arial, Helvetica, sans-serif" font-size="14">'
            f'<rect width="{w}" height="{h}" fill="#ffffff"/>{body}</svg>')

def T(x, y, s, size=14, anchor="middle", color=INK, italic=False, bold=False):
    st = ' font-style="italic"' if italic else ''
    bw = ' font-weight="bold"' if bold else ''
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" text-anchor="{anchor}" fill="{color}"{st}{bw}>{s}</text>'

def L(x1, y1, x2, y2, color=INK, w=2, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="{w}"{d}/>'

def P(points, fill="none", color=INK, w=2):
    pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in points)
    return f'<polygon points="{pts}" fill="{fill}" stroke="{color}" stroke-width="{w}"/>'

def C(cx, cy, r, fill="none", color=INK, w=2, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{fill}" stroke="{color}" stroke-width="{w}"{d}/>'

def dot(x, y, r=3.5, color=INK):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{color}"/>'

def sector_path(cx, cy, r, a1, a2, fill=FILL, color=INK):
    """angles in degrees, measured anticlockwise from +x axis (screen y flipped)."""
    x1, y1 = cx + r*math.cos(math.radians(a1)), cy - r*math.sin(math.radians(a1))
    x2, y2 = cx + r*math.cos(math.radians(a2)), cy - r*math.sin(math.radians(a2))
    large = 1 if (a2 - a1) % 360 > 180 else 0
    return (f'<path d="M{cx:.1f},{cy:.1f} L{x1:.1f},{y1:.1f} A{r:.1f},{r:.1f} 0 {large} 0 {x2:.1f},{y2:.1f} Z" '
            f'fill="{fill}" stroke="{color}" stroke-width="2"/>')

def arc(cx, cy, r, a1, a2, color=ACC, w=2):
    x1, y1 = cx + r*math.cos(math.radians(a1)), cy - r*math.sin(math.radians(a1))
    x2, y2 = cx + r*math.cos(math.radians(a2)), cy - r*math.sin(math.radians(a2))
    large = 1 if (a2 - a1) % 360 > 180 else 0
    return f'<path d="M{x1:.1f},{y1:.1f} A{r:.1f},{r:.1f} 0 {large} 0 {x2:.1f},{y2:.1f}" fill="none" stroke="{color}" stroke-width="{w}"/>'

def angle_mark(vx, vy, ax, ay, bx, by, r=22, label=None, color=ACC, lr=None):
    a1 = math.degrees(math.atan2(vy - ay, ax - vx)); a2 = math.degrees(math.atan2(vy - by, bx - vx))
    if (a2 - a1) % 360 > 180: a1, a2 = a2, a1
    out = arc(vx, vy, r, a1, a2 if a2 > a1 else a2 + 360, color)
    if label:
        mid = math.radians((a1 + ((a2 - a1) % 360) / 2)); lr = lr or r + 14
        out += T(vx + lr*math.cos(mid), vy - lr*math.sin(mid) + 5, label, 13, color=color)
    return out

def right_mark(vx, vy, ax, ay, bx, by, s=12):
    ux, uy = (ax - vx), (ay - vy); n = math.hypot(ux, uy); ux, uy = ux/n*s, uy/n*s
    wx, wy = (bx - vx), (by - vy); m = math.hypot(wx, wy); wx, wy = wx/m*s, wy/m*s
    return f'<polyline points="{vx+ux:.1f},{vy+uy:.1f} {vx+ux+wx:.1f},{vy+uy+wy:.1f} {vx+wx:.1f},{vy+wy:.1f}" fill="none" stroke="{INK}" stroke-width="1.5"/>'

def tick(x1, y1, x2, y2, n=1):
    mx, my = (x1+x2)/2, (y1+y2)/2; dx, dy = x2-x1, y2-y1; d = math.hypot(dx, dy)
    nx, ny = -dy/d*7, dx/d*7; tx, ty = dx/d*4, dy/d*4; out = ""
    for k in range(n):
        o = (k - (n-1)/2)
        out += L(mx + o*tx - nx, my + o*ty - ny, mx + o*tx + nx, my + o*ty + ny, INK, 1.5)
    return out

# ---------------------------------------------------------------- generators
def fraction_bar(parts=10, shaded=3):
    w = 40*parts + 40; body = ""
    for i in range(parts):
        body += f'<rect x="{20+40*i}" y="20" width="40" height="40" fill="{FILL if i < shaded else "#fff"}" stroke="{INK}" stroke-width="2"/>'
    body += T(w/2, 85, f"{shaded} of {parts} equal parts shaded = {shaded}/{parts}")
    return svg(w, 100, body), f"A bar divided into {parts} equal parts with {shaded} parts shaded, showing the fraction {shaded}/{parts}."

def sector(theta=60, label_r="r", label_l="l"):
    cx, cy, r = 150, 160, 120; a1 = 90 - theta/2; a2 = 90 + theta/2
    body = C(cx, cy, r, color=MUTED, w=1, dash="4 4") + sector_path(cx, cy, r, a1, a2)
    body += arc(cx, cy, r, a1, a2, ACC, 4) + angle_mark(cx, cy, cx+math.cos(math.radians(a1)), cy-math.sin(math.radians(a1)),
                                                      cx+math.cos(math.radians(a2)), cy-math.sin(math.radians(a2)), 24, "θ")
    body += dot(cx, cy) + T(cx, cy+20, "O") + T(cx+r*0.5*math.cos(math.radians(a1))+16, cy-r*0.5*math.sin(math.radians(a1)), label_r, italic=True)
    body += T(cx, cy-r-10, f"arc length {label_l}", color=ACC, italic=True)
    return svg(300, 300, body), "A sector of a circle with centre O, radius r and angle θ at the centre. The curved edge (arc) is highlighted."

def triangle_angles():
    A, B, Cp = (60, 220), (340, 220), (200, 50)
    body = P([A, B, Cp], FILL) + L(B[0], B[1], 420, 220, INK, 2, "6 4")
    body += angle_mark(*A, *B, *Cp, 26, "a") + angle_mark(*Cp, *A, *B, 26, "c") + angle_mark(*B, *Cp, *A, 24, "b")
    body += angle_mark(*B, 420, 220, *Cp, 34, "a + c", color="#dc2626", lr=58)
    body += T(A[0]-12, A[1]+18, "A") + T(B[0], B[1]+20, "B") + T(Cp[0], Cp[1]-10, "C") + T(425, 238, "D")
    return svg(460, 250, body), "Triangle ABC with AB produced to D. Interior angles a, b, c; the exterior angle at B equals a + c."

def isosceles():
    A, B, Cp = (200, 40), (80, 240), (320, 240)
    body = P([A, B, Cp], FILL) + tick(*A, *B) + tick(*A, *Cp)
    body += angle_mark(*B, *Cp, *A, 26, "x") + angle_mark(*Cp, *A, *B, 26, "x")
    body += T(A[0], A[1]-10, "A") + T(B[0]-12, B[1]+16, "B") + T(Cp[0]+12, Cp[1]+16, "C")
    return svg(400, 270, body), "Isosceles triangle ABC with AB = AC (marked) and equal base angles at B and C, both marked x."

def parallelogram():
    A, B, Cp, D = (60, 220), (300, 220), (380, 60), (140, 60)
    body = P([A, B, Cp, D], FILL) + L(*A, *Cp, MUTED, 1.5, "5 4") + L(*B, *D, MUTED, 1.5, "5 4")
    body += tick(*A, *B) + tick(*D, *Cp) + tick(*A, *D, 2) + tick(*B, *Cp, 2)
    body += T(A[0]-12, A[1]+16, "A") + T(B[0]+6, B[1]+18, "B") + T(Cp[0]+12, Cp[1], "C") + T(D[0]-12, D[1], "D")
    return svg(440, 250, body), "Parallelogram ABCD with opposite sides marked equal and both diagonals drawn as dashed lines."

def venn2(shade="AnB", la="A", lb="B"):
    body = f'<rect x="10" y="10" width="380" height="220" fill="#fff" stroke="{INK}" stroke-width="2"/>' + T(30, 32, "ε")
    body += '<defs><clipPath id="ca"><circle cx="150" cy="120" r="80"/></clipPath></defs>'
    if shade == "AnB":
        body += f'<circle cx="250" cy="120" r="80" fill="{FILL2}" clip-path="url(#ca)"/>'
    body += C(150, 120, 80) + C(250, 120, 80) + T(110, 60, la, 16, bold=True) + T(290, 60, lb, 16, bold=True)
    return svg(400, 240, body), f"Venn diagram of two overlapping sets {la} and {lb} inside the universal set; the overlap ({la} ∩ {lb}) is shaded."

def venn3():
    body = f'<rect x="10" y="10" width="420" height="320" fill="#fff" stroke="{INK}" stroke-width="2"/>' + T(30, 32, "ε")
    body += C(170, 130, 85) + C(270, 130, 85) + C(220, 215, 85)
    body += T(110, 75, "A", 16, bold=True) + T(330, 75, "B", 16, bold=True) + T(220, 318, "C", 16, bold=True)
    for x, y, s in [(130, 125, "1"), (310, 125, "2"), (220, 270, "3"), (220, 105, "4"), (172, 200, "5"), (268, 200, "6"), (220, 165, "7"), (400, 300, "8")]:
        body += T(x, y, s, 13, color=ACC)
    return svg(440, 340, body), "Venn diagram of three overlapping sets A, B and C inside the universal set, with the eight regions numbered 1 to 8."

def chord_perp():
    cx, cy, r = 180, 160, 120; y = 210; hx = math.sqrt(r*r - (y-cy)**2)
    A, B, M = (cx-hx, y), (cx+hx, y), (cx, y)
    body = C(cx, cy, r) + L(*A, *B) + L(cx, cy, *M, ACC) + L(cx, cy, *A, MUTED, 1.5, "5 4")
    body += right_mark(*M, *B, cx, cy) + dot(cx, cy) + tick(*A, *M) + tick(*M, *B)
    body += T(cx, cy-10, "O") + T(A[0]-12, A[1]+6, "A") + T(B[0]+12, B[1]+6, "B") + T(M[0], M[1]+20, "M")
    return svg(360, 310, body), "Circle with centre O and chord AB. OM is perpendicular to AB at M, and AM = MB."

def angle_centre():
    cx, cy, r = 180, 170, 120
    pt = lambda a: (cx + r*math.cos(math.radians(a)), cy - r*math.sin(math.radians(a)))
    A, B, Pp = pt(210), pt(330), pt(100)
    body = C(cx, cy, r) + L(*A, cx, cy, ACC) + L(*B, cx, cy, ACC) + L(*A, *Pp) + L(*B, *Pp)
    body += angle_mark(cx, cy, *A, *B, 22, "2x", ACC) + angle_mark(*Pp, *A, *B, 26, "x")
    body += dot(cx, cy) + T(cx+14, cy-4, "O") + T(A[0]-12, A[1]+14, "A") + T(B[0]+12, B[1]+14, "B") + T(Pp[0], Pp[1]-10, "P")
    return svg(360, 320, body), "Circle with centre O. Arc AB subtends angle 2x at the centre O and angle x at point P on the circle."

def semicircle_angle():
    cx, cy, r = 180, 170, 120; A, B = (cx-r, cy), (cx+r, cy)
    Pp = (cx + r*math.cos(math.radians(60)), cy - r*math.sin(math.radians(60)))
    body = C(cx, cy, r) + L(*A, *B) + L(*A, *Pp) + L(*B, *Pp) + right_mark(*Pp, *A, *B) + dot(cx, cy)
    body += T(cx, cy+20, "O") + T(A[0]-14, A[1]+5, "A") + T(B[0]+14, B[1]+5, "B") + T(Pp[0]+8, Pp[1]-10, "P")
    return svg(360, 310, body), "Circle with diameter AB through centre O; P is on the circle and angle APB is a right angle."

def cylinder():
    body = f'<ellipse cx="150" cy="50" rx="80" ry="22" fill="{FILL}" stroke="{INK}" stroke-width="2"/>'
    body += L(70, 50, 70, 230) + L(230, 50, 230, 230)
    body += f'<path d="M70,230 A80,22 0 0 0 230,230" fill="none" stroke="{INK}" stroke-width="2"/>'
    body += f'<path d="M70,230 A80,22 0 0 1 230,230" fill="none" stroke="{MUTED}" stroke-width="1.5" stroke-dasharray="5 4"/>'
    body += L(150, 50, 230, 50, ACC) + T(190, 42, "r", italic=True, color=ACC) + L(250, 50, 250, 230, ACC, 1.5) + T(262, 145, "h", italic=True, color=ACC)
    return svg(300, 270, body), "A right circular cylinder with base radius r and height h."

def prism():
    a, b, c = (60, 220), (200, 220), (130, 120); off = (120, -50)
    a2, b2, c2 = [(p[0]+off[0], p[1]+off[1]) for p in (a, b, c)]
    body = P([a, b, c], FILL) + L(*b, *b2) + L(*c, *c2) + L(*b2, *c2) + L(*a, *a2, MUTED, 1.5, "5 4") + L(*a2, *b2, MUTED, 1.5, "5 4") + L(*a2, *c2, MUTED, 1.5, "5 4")
    body += T(130, 245, "triangular cross-section", 12, color=ACC) + T(300, 190, "length l", 12, italic=True, color=ACC)
    return svg(360, 260, body), "A right prism with a uniform triangular cross-section (shaded) and length l."

def cone():
    body = f'<ellipse cx="150" cy="230" rx="90" ry="24" fill="{FILL}" stroke="{INK}" stroke-width="2"/>'
    body += L(60, 230, 150, 40) + L(240, 230, 150, 40) + L(150, 40, 150, 230, ACC, 1.5, "5 4") + L(150, 230, 240, 230, ACC, 1.5)
    body += T(140, 145, "h", italic=True, color=ACC) + T(195, 248, "r", italic=True, color=ACC) + T(210, 130, "l", italic=True, color=ACC)
    body += right_mark(150, 230, 150, 40, 240, 230, 10)
    return svg(300, 270, body), "A right circular cone with base radius r, perpendicular height h and slant height l."

def pyramid():
    A, B, Cc, D, V = (60, 230), (210, 230), (270, 180), (120, 180), (165, 50)
    O = (165, 205); M = ((A[0]+B[0])/2, 230)
    body = P([A, B, Cc, D], FILL) + L(*V, *A) + L(*V, *B) + L(*V, *Cc) + L(*V, *D, MUTED, 1.5, "5 4")
    body += L(*V, *O, ACC, 1.5, "5 4") + L(*V, *M, ACC, 1.5) + T(176, 140, "h", italic=True, color=ACC) + T(120, 150, "l", italic=True, color=ACC)
    body += T(135, 252, "a", italic=True)
    return svg(320, 270, body), "A square based right pyramid with base side a, perpendicular height h and slant height l (height of a triangular face)."

def sphere():
    body = C(150, 140, 100, FILL) + f'<ellipse cx="150" cy="140" rx="100" ry="25" fill="none" stroke="{MUTED}" stroke-width="1.5" stroke-dasharray="5 4"/>'
    body += L(150, 140, 250, 140, ACC) + dot(150, 140) + T(200, 132, "r", italic=True, color=ACC)
    return svg(300, 280, body), "A sphere with centre marked and radius r."

def right_triangle_trig():
    A, B, Cp = (60, 230), (340, 230), (340, 60)
    body = P([A, B, Cp], FILL) + right_mark(*B, *A, *Cp) + angle_mark(*A, *B, *Cp, 34, "θ")
    body += T(200, 252, "adjacent", 13, color=ACC) + T(372, 150, "opposite", 13, color=ACC) + T(180, 130, "hypotenuse", 13, color=ACC)
    return svg(420, 270, body), "Right-angled triangle with angle θ. The side opposite θ, the adjacent side and the hypotenuse are labelled."

def elevation_depression():
    body = L(40, 230, 420, 230) + L(380, 230, 380, 60, INK, 3) + L(380, 60, 100, 60, MUTED, 1.5, "6 4") + L(100, 230, 380, 60, ACC)
    body += dot(100, 230) + dot(380, 60)
    body += angle_mark(100, 230, 380, 230, 380, 60, 40, "elevation", lr=70) + angle_mark(380, 60, 100, 60, 100, 230, 40, "depression", color="#dc2626", lr=80)
    body += T(100, 250, "observer A") + T(395, 50, "B", anchor="start")
    return svg(460, 270, body), "Observer A on level ground looks up to the top B of a tower (angle of elevation). From B, looking down to A gives the angle of depression, equal to the angle of elevation."

def tangent_radius():
    cx, cy, r = 160, 150, 100; Tp = (cx, cy+r)
    body = C(cx, cy, r) + L(cx, cy, *Tp, ACC) + L(30, Tp[1], 320, Tp[1]) + right_mark(*Tp, cx, cy, 320, Tp[1]) + dot(cx, cy)
    body += T(cx+14, cy, "O") + T(Tp[0]+10, Tp[1]+20, "T") + T(310, Tp[1]-8, "tangent", 12, color=ACC)
    return svg(340, 290, body), "Circle with centre O. The tangent at T is perpendicular to the radius OT."

def cyclic_quad():
    cx, cy, r = 180, 160, 120
    pt = lambda a: (cx + r*math.cos(math.radians(a)), cy - r*math.sin(math.radians(a)))
    A, B, Cp, D = pt(200), pt(320), pt(40), pt(120)
    body = C(cx, cy, r) + P([A, B, Cp, D], FILL)
    body += angle_mark(*A, *B, *D, 24, "x") + angle_mark(*Cp, *D, *B, 24, "180° − x", lr=56)
    body += T(A[0]-14, A[1]+10, "A") + T(B[0]+10, B[1]+16, "B") + T(Cp[0]+14, Cp[1], "C") + T(D[0]-8, D[1]-10, "D")
    return svg(360, 310, body), "Cyclic quadrilateral ABCD inside a circle. Opposite angles A and C add up to 180°."

def midpoint_thm():
    A, B, Cp = (200, 40), (60, 240), (340, 240); D = ((A[0]+B[0])/2, (A[1]+B[1])/2); E = ((A[0]+Cp[0])/2, (A[1]+Cp[1])/2)
    body = P([A, B, Cp], FILL) + L(*D, *E, ACC, 3) + tick(*A, *D) + tick(*D, *B) + tick(*A, *E, 2) + tick(*E, *Cp, 2)
    body += T(A[0], A[1]-10, "A") + T(B[0]-12, B[1]+16, "B") + T(Cp[0]+12, Cp[1]+16, "C") + T(D[0]-14, D[1], "D") + T(E[0]+14, E[1], "E")
    body += T(200, 268, "DE ∥ BC and DE = ½ BC", 13, color=ACC)
    return svg(400, 280, body), "Triangle ABC with D the midpoint of AB and E the midpoint of AC. DE is parallel to BC and half its length."

def number_line(lo=-3, hi=5, start=1, closed=True, direction="right"):
    w = 460; x0 = 30; step = (w - 60) / (hi - lo); X = lambda v: x0 + (v - lo) * step
    body = L(20, 60, w-20, 60)
    for v in range(lo, hi+1):
        body += L(X(v), 54, X(v), 66) + T(X(v), 86, str(v).replace("-", "−"), 13)
    end = w - 25 if direction == "right" else 25
    body += L(X(start), 40, end, 40, ACC, 4) + f'<circle cx="{X(start):.1f}" cy="40" r="6" fill="{ACC if closed else "#fff"}" stroke="{ACC}" stroke-width="2.5"/>'
    return svg(w, 100, body), f"Number line from {lo} to {hi}. A {'filled' if closed else 'hollow'} circle at {start} with an arrow pointing {direction}."

def axes_plot(funcs, xr=(-3, 3), yr=(-5, 10), w=420, h=360, labels=None, points=None, title=None):
    """funcs: list of (callable, colour). Plots on a scaled grid with axis labels."""
    m = 34; sx = (w - 2*m) / (xr[1] - xr[0]); sy = (h - 2*m) / (yr[1] - yr[0])
    X = lambda x: m + (x - xr[0]) * sx; Y = lambda y: h - m - (y - yr[0]) * sy
    body = ""
    for gx in range(math.ceil(xr[0]), math.floor(xr[1]) + 1):
        body += L(X(gx), Y(yr[0]), X(gx), Y(yr[1]), "#e5e7eb", 1)
        if gx != 0: body += T(X(gx), Y(0) + 16, str(gx).replace("-", "−"), 11, color=MUTED)
    ystep = 1 if (yr[1]-yr[0]) <= 16 else 2
    for gy in range(math.ceil(yr[0]), math.floor(yr[1]) + 1):
        if gy % ystep: continue
        body += L(X(xr[0]), Y(gy), X(xr[1]), Y(gy), "#e5e7eb", 1)
        if gy != 0: body += T(X(0) - 6, Y(gy) + 4, str(gy).replace("-", "−"), 11, "end", MUTED)
    body += L(X(xr[0]), Y(0), X(xr[1]), Y(0), INK, 1.5) + L(X(0), Y(yr[0]), X(0), Y(yr[1]), INK, 1.5)
    body += T(X(xr[1]) - 4, Y(0) - 8, "x", 14, italic=True) + T(X(0) + 12, Y(yr[1]) + 12, "y", 14, italic=True) + T(X(0) - 8, Y(0) + 16, "0", 11, color=MUTED)
    for f, col in funcs:
        pts = []; n = 200
        for i in range(n + 1):
            x = xr[0] + (xr[1] - xr[0]) * i / n; y = f(x)
            if yr[0] - 0.5 <= y <= yr[1] + 0.5: pts.append(f"{X(x):.1f},{Y(y):.1f}")
            else:
                if len(pts) > 1: body += f'<polyline points="{" ".join(pts)}" fill="none" stroke="{col}" stroke-width="2.5"/>'
                pts = []
        if len(pts) > 1: body += f'<polyline points="{" ".join(pts)}" fill="none" stroke="{col}" stroke-width="2.5"/>'
    for (px, py, lab) in (points or []):
        body += dot(X(px), Y(py), 4, "#dc2626") + T(X(px) + 8, Y(py) - 8, lab, 12, "start", "#dc2626")
    for (tx, ty, s, col) in (labels or []):
        body += T(X(tx), Y(ty), s, 13, "start", col)
    if title: body += T(w/2, 18, title, 13, color=INK, bold=True)
    return svg(w, h, body)

def pie(values, names, title=None):
    tot = sum(values); a = 90; body = ""; cols = [FILL, FILL2, "#bbf7d0", "#fecaca", "#e9d5ff", "#fed7aa"]
    for i, (v, nm) in enumerate(zip(values, names)):
        ang = 360 * v / tot
        body += sector_path(160, 160, 120, a - ang, a, cols[i % len(cols)])
        mid = math.radians(a - ang/2); body += T(160 + 75*math.cos(mid), 160 - 75*math.sin(mid) + 5, f"{nm}", 12)
        body += T(160 + 75*math.cos(mid), 160 - 75*math.sin(mid) + 20, f"{ang:.0f}°", 11, color=MUTED)
        a -= ang
    if title: body += T(160, 300, title, 13, bold=True)
    return svg(320, 310, body), "Pie chart: " + ", ".join(f"{n} {360*v/tot:.0f}°" for v, n in zip(values, names)) + "."

def histogram(edges, freqs, xlabel="Class", ylabel="Frequency", ogive=False):
    w, h, m = 460, 320, 46; xmax = edges[-1]; xmin = edges[0]
    ymax = (sum(freqs) if ogive else max(freqs)); ymax = int(math.ceil(ymax / 5.0) * 5) or 5
    X = lambda x: m + (x - xmin) * (w - 2*m) / (xmax - xmin); Y = lambda y: h - m - y * (h - 2*m) / ymax
    body = L(m, h-m, w-m+10, h-m) + L(m, h-m, m, m-10)
    for e in edges: body += T(X(e), h-m+16, str(e), 11, color=MUTED)
    for yv in range(0, ymax + 1, max(1, ymax // 5)):
        body += T(m-6, Y(yv)+4, str(yv), 11, "end", MUTED) + L(m, Y(yv), w-m, Y(yv), "#e5e7eb", 1)
    if not ogive:
        base = min(e2 - e1 for e1, e2 in zip(edges, edges[1:]))
        for (e1, e2), f in zip(zip(edges, edges[1:]), freqs):
            hgt = f * base / (e2 - e1)
            body += f'<rect x="{X(e1):.1f}" y="{Y(hgt):.1f}" width="{X(e2)-X(e1):.1f}" height="{Y(0)-Y(hgt):.1f}" fill="{FILL}" stroke="{INK}" stroke-width="1.5"/>'
    else:
        cum = [0]; [cum.append(cum[-1] + f) for f in freqs]
        pts = " ".join(f"{X(e):.1f},{Y(c):.1f}" for e, c in zip(edges, cum))
        body += f'<polyline points="{pts}" fill="none" stroke="{ACC}" stroke-width="2.5"/>' + "".join(dot(X(e), Y(c), 3.5, ACC) for e, c in zip(edges, cum))
    body += T(w/2, h-8, xlabel, 12) + f'<text x="14" y="{h/2}" font-size="12" text-anchor="middle" transform="rotate(-90 14 {h/2})" fill="{INK}">{ylabel}</text>'
    return svg(w, h, body)

def grid_sample_space(xs, ys, xlabel, ylabel, mark=None):
    w = 80 + 50*len(xs); h = 80 + 50*len(ys); body = ""
    for i, xv in enumerate(xs):
        body += T(80 + 50*i, h - 30, str(xv), 13)
        for j, yv in enumerate(ys):
            hit = mark and mark(xv, yv)
            body += T(80 + 50*i, h - 60 - 50*j + 5, "×", 18, color=("#dc2626" if hit else INK), bold=bool(hit))
    for j, yv in enumerate(ys): body += T(50, h - 60 - 50*j + 5, str(yv), 13)
    body += L(60, h-45, w-10, h-45, INK, 1.5) + L(60, h-45, 60, 10, INK, 1.5)
    body += T(w/2 + 20, h - 8, xlabel, 12) + f'<text x="14" y="{h/2}" font-size="12" text-anchor="middle" transform="rotate(-90 14 {h/2})">{ylabel}</text>'
    return svg(w, h, body)

def tree_two_stage(first, second):
    """first: [(label, prob)], second: {label: [(label, prob)]}"""
    body = dot(30, 160); n1 = len(first); ys1 = [60 + i*(200/(n1-1 if n1 > 1 else 1)) for i in range(n1)]
    for (lab, pr), y1 in zip(first, ys1):
        body += L(30, 160, 170, y1) + T(100, (160+y1)/2 - 8, pr, 12, color=ACC) + T(195, y1 + 5, lab, 13, bold=True)
        subs = second.get(lab, []); n2 = len(subs)
        for k, (lab2, pr2) in enumerate(subs):
            y2 = y1 - 35 + k*(70/(n2-1 if n2 > 1 else 1))
            body += L(225, y1, 340, y2) + T(285, (y1+y2)/2 - 6, pr2, 12, color=ACC) + T(350, y2 + 5, lab2, 13, "start")
    return svg(460, 320, body)

# registry: name -> zero-arg callable returning (svg, alt)
def _g(funcs, alt, **kw):
    return lambda: (axes_plot(funcs, **kw), alt)

DIAGRAMS = {
 "fraction_bar_3_10": lambda: fraction_bar(10, 3),
 "sector_basic": lambda: sector(70),
 "triangle_exterior_angle": triangle_angles,
 "isosceles_triangle": isosceles,
 "parallelogram_basic": parallelogram,
 "venn2_intersection": lambda: venn2("AnB"),
 "venn3_regions": venn3,
 "chord_perpendicular": chord_perp,
 "angle_at_centre": angle_centre,
 "angle_in_semicircle": semicircle_angle,
 "cylinder_basic": cylinder,
 "triangular_prism": prism,
 "cone_basic": cone,
 "pyramid_square": pyramid,
 "sphere_basic": sphere,
 "right_triangle_sides": right_triangle_trig,
 "elevation_depression": elevation_depression,
 "tangent_radius": tangent_radius,
 "cyclic_quadrilateral": cyclic_quad,
 "midpoint_theorem": midpoint_thm,
 "number_line_x_ge_1": lambda: number_line(-3, 5, 1, True, "right"),
 "number_line_x_lt_2": lambda: number_line(-3, 5, 2, False, "left"),
 "graph_y_eq_2x_plus_1": _g([(lambda x: 2*x + 1, ACC)], "Straight-line graph of y = 2x + 1 with gradient 2 and intercept 1 on the y-axis.", xr=(-3, 3), yr=(-5, 7), points=[(0, 1, "(0, 1)"), (1, 3, "(1, 3)")]),
 "graph_y_eq_x2": _g([(lambda x: x*x, ACC), (lambda x: -x*x, "#dc2626")], "Graphs of y = x² (opening upwards, minimum point at the origin) and y = −x² (opening downwards, maximum point at the origin).", xr=(-3, 3), yr=(-9, 9), labels=[(1.6, 6, "y = x²", ACC), (1.6, -6, "y = −x²", "#dc2626")]),
 "graph_y_eq_x2_minus_4": _g([(lambda x: x*x - 4, ACC)], "Graph of y = x² − 4: a parabola with minimum point (0, −4) cutting the x-axis at x = −2 and x = 2.", xr=(-3, 3), yr=(-5, 6), points=[(0, -4, "(0, −4)"), (-2, 0, "−2"), (2, 0, "2")]),
 "graph_quadratic_general": _g([(lambda x: x*x - 2*x - 3, ACC)], "Graph of y = x² − 2x − 3: minimum point (1, −4), axis of symmetry x = 1, roots x = −1 and x = 3.", xr=(-2, 4), yr=(-5, 6), points=[(1, -4, "(1, −4)"), (-1, 0, "−1"), (3, 0, "3")]),
 "graph_simultaneous": _g([(lambda x: x + 1, ACC), (lambda x: 5 - x, "#dc2626")], "Graphs of y = x + 1 and y = 5 − x intersecting at (2, 3), the solution of the simultaneous equations.", xr=(-1, 5), yr=(-1, 6), points=[(2, 3, "(2, 3)")]),
 "distance_time_graph": lambda: (axes_plot([(lambda t: (40*t if t <= 2 else (80 if t <= 3 else 80 + 40*(t-3))) / 20, ACC)], xr=(0, 5), yr=(0, 8), title="Distance (× 20 km) against time (hours)"), "Distance–time graph: 80 km in the first 2 hours, a 1-hour stop (horizontal line), then 80 km more in the next 2 hours."),
 "pie_sports": lambda: pie([10, 5, 15, 6], ["Cricket", "Volleyball", "Elle", "Netball"], "Favourite sport of 36 students"),
 "histogram_sample": lambda: (histogram([0, 10, 20, 30, 40, 50], [4, 7, 12, 9, 3], "Marks", "Number of students"), "Histogram of marks with classes 0–10, 10–20, 20–30, 30–40, 40–50 and frequencies 4, 7, 12, 9, 3."),
 "ogive_sample": lambda: (histogram([0, 10, 20, 30, 40, 50], [4, 7, 12, 9, 3], "Marks (upper boundary)", "Cumulative frequency", ogive=True), "Cumulative frequency curve through (0,0), (10,4), (20,11), (30,23), (40,32), (50,35)."),
 "grid_two_dice": lambda: (grid_sample_space([1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6], "First die", "Second die", mark=lambda a, b: a + b == 7), "Grid of the 36 outcomes of rolling two dice; the six outcomes with a total of 7 are highlighted."),
 "tree_two_coins": lambda: (tree_two_stage([("H", "1/2"), ("T", "1/2")], {"H": [("H  (HH)", "1/2"), ("T  (HT)", "1/2")], "T": [("H  (TH)", "1/2"), ("T  (TT)", "1/2")]}), "Tree diagram for tossing two coins. Each branch has probability 1/2, giving outcomes HH, HT, TH, TT."),
}

def render_all(outdir):
    import os
    os.makedirs(outdir, exist_ok=True); meta = {}
    for name, fn in DIAGRAMS.items():
        s, alt = fn()
        with open(os.path.join(outdir, name + ".svg"), "w", encoding="utf-8") as f:
            f.write(s)
        meta[name] = alt
    return meta
