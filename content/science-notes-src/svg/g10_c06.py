from svglib import *
import math

def mito(s, cx, cy, w=46, h=22, rot=0):
    s.add(f'<g transform="rotate({rot} {cx} {cy})">')
    s.ellipse(cx, cy, w/2, h/2, fill="#fed7aa", stroke="#c2410c", sw=1.8)
    d = f"M{cx-w/2+6},{cy} " + " ".join(f"Q{cx-w/2+6+i*8+4},{cy+(-7 if i%2==0 else 7)} {cx-w/2+6+(i+1)*8},{cy}" for i in range(int((w-12)/8)))
    s.path(d, stroke="#c2410c", sw=1.3)
    s.add("</g>")

def golgi(s, x, y):
    for i in range(4):
        s.path(f"M{x},{y+i*7} Q{x+22},{y+i*7-10} {x+44},{y+i*7}", stroke=PURPLE, sw=3)
    s.circle(x+50, y+2, 4, fill="#e9d5ff", stroke=PURPLE, sw=1.2); s.circle(x+52, y+22, 4, fill="#e9d5ff", stroke=PURPLE, sw=1.2)

def rer(s, x, y, w=80):
    for k in range(3):
        yy = y + k * 9
        s.path(f"M{x},{yy} q{w/4},-7 {w/2},0 t{w/2},0", stroke="#0e7490", sw=2)
        for j in range(7):
            s.circle(x + 6 + j * (w - 12) / 6, yy - 4, 1.9, fill=INK, stroke="none")

def ser(s, x, y, w=70):
    for k in range(2):
        yy = y + k * 10
        s.path(f"M{x},{yy} q{w/4},-8 {w/2},0 t{w/2},0", stroke="#0e7490", sw=2)

def chloro(s, cx, cy, rot=0):
    s.add(f'<g transform="rotate({rot} {cx} {cy})">')
    s.ellipse(cx, cy, 25, 13, fill="#86efac", stroke="#15803d", sw=1.8)
    for dx in (-12, 0, 12):
        for dy in (-4, 0, 4):
            s.line(cx+dx-4, cy+dy, cx+dx+4, cy+dy, stroke="#166534", sw=1.6)
    s.add("</g>")

def nucleus(s, cx, cy, r=40):
    s.circle(cx, cy, r, fill="#ddd6fe", stroke=PURPLE, sw=2.5)
    s.circle(cx, cy, r - 4, fill="none", stroke=PURPLE, sw=1, extra='stroke-dasharray="3 3"')
    s.circle(cx + 6, cy - 4, r * 0.32, fill="#8b5cf6", stroke="none")

# ---------- Plant cell (EM based) ----------
s = SVG(820, 440, "Typical plant cell based on electron microscope information")
s.rect(60, 40, 420, 360, fill="#bbf7d0", stroke="#166534", sw=3, rx=18)       # cell wall
s.rect(72, 52, 396, 336, fill="#fefce8", stroke=INK, sw=1.5, rx=12)          # plasma membrane + cytoplasm
s.rect(170, 120, 210, 190, fill="#dbeafe", stroke=BLUE, sw=2.5, rx=30)       # vacuole/tonoplast
s.text(275, 220, "cell sap", 14, fill=BLUE)
nucleus(s, 120, 110, 36)
chloro(s, 420, 110, 20); chloro(s, 110, 300, -20); chloro(s, 420, 330, 10); chloro(s, 260, 355, 0)
mito(s, 115, 220, rot=70); mito(s, 410, 230, rot=-60)
golgi(s, 300, 330)
rer(s, 200, 75, 90)
for (x, y) in ((160, 360), (400, 180), (95, 360), (440, 280)):
    s.circle(x, y, 2.3, fill=INK, stroke="none")
L = 560
labels = [(65, 70, "cell wall (cellulose)"), (74, 160, "plasma membrane"), (120, 110, "nucleus"), (126, 106, "nucleolus"),
          (245, 70, "rough endoplasmic reticulum"), (400, 180, "ribosome"), (420, 110, "chloroplast"), (379, 160, "tonoplast"),
          (275, 240, "vacuole (cell sap)"), (410, 230, "mitochondrion"), (455, 300, "cytoplasm"), (320, 335, "Golgi complex")]
labels.sort(key=lambda t: t[1])
for i, (px, py, t) in enumerate(labels):
    ty = 45 + i * 31
    if px < 200 and t in ("cell wall (cellulose)", "plasma membrane", "nucleus", "nucleolus"):
        pass
    s.label(px, py, L, ty, t)
s.save("img_g10_c06_plant_cell_en")

# ---------- Cheek cells and onion peel cells (light microscope) ----------
s = SVG(820, 330, "Cheek cells and onion peel cells as seen through a light microscope")
s.circle(190, 150, 125, fill="#f8fafc", stroke=INK, sw=3)
for (cx, cy, rx, ry, r) in ((150, 110, 55, 38, 0), (235, 165, 50, 40, 15), (150, 210, 45, 32, -10)):
    s.add(f'<g transform="rotate({r} {cx} {cy})">'); s.ellipse(cx, cy, rx, ry, fill="#fbcfe8", stroke="#be185d", sw=1.5); s.add("</g>")
    s.circle(cx + 3, cy, 8, fill="#9d174d", stroke="none")
s.label(238, 165, 330, 60, "nucleus (stained)")
s.label(283, 175, 330, 230, "cell membrane")
s.label(178, 95, 330, 120, "cytoplasm")
s.text(190, 305, "cheek cells (animal cells)", 14, weight="bold")
ox = 620
s.circle(ox, 150, 125, fill="#f8fafc", stroke=INK, sw=3)
s.add(f'<clipPath id="cp"><circle cx="{ox}" cy="150" r="123"/></clipPath><g clip-path="url(#cp)">')
for row in range(5):
    for col in range(5):
        x = ox - 170 + col * 80 + (40 if row % 2 else 0); y = 40 + row * 46
        s.rect(x, y, 78, 44, fill="#fef9c3", stroke="#92400e", sw=2.5)
        s.circle(x + 18, y + 22, 6, fill="#92400e", stroke="none")
s.add("</g>")
s.label(668, 108, 765, 40, "nucleus")
s.label(700, 86, 765, 70, "cell wall")
s.text(ox, 305, "onion peel cells (plant cells)", 14, weight="bold")
s.text(ox, 322, "regular, box-like cells with a cell wall; large vacuole fills most of each cell", 11, fill=GREY)
s.save("img_g10_c06_cheek_onion_cells_en")

# ---------- Robert Hooke's cork cells ----------
s = SVG(700, 260, "Cork cells observed by Robert Hooke")
# microscope sketch
s.rect(90, 210, 120, 16, fill="#78350f", stroke=INK)
s.line(150, 210, 150, 175, sw=6)
s.path("M120,60 L160,60 L170,170 L130,170 Z", fill="#a16207", stroke=INK)
s.rect(118, 40, 44, 22, fill="#ca8a04", stroke=INK, rx=4)
s.text(150, 250, "Hooke's simple compound microscope (1665)", 12, fill=GREY)
s.arrow(230, 120, 300, 120, GREY)
for row in range(4):
    for col in range(7):
        x = 320 + col * 48 + (24 if row % 2 else 0); y = 40 + row * 42
        if x < 330 or x > 640: continue
        s.rect(x, y, 46, 40, fill="#fde68a", stroke="#92400e", sw=3, rx=3)
s.text(480, 225, "thin slice of cork: empty box-like compartments", 13, weight="bold")
s.text(480, 245, "(dead cells; Hooke called them 'cells')", 12, fill=GREY)
s.save("img_g10_c06_hooke_cork_en")

# ---------- Organelle gallery ----------
s = SVG(860, 400, "Main cell organelles")
cells = [(110, 90, "nucleus", "nuclear envelope, nucleolus,\nchromatin; controls the cell"),
         (320, 90, "mitochondrion", "aerobic respiration;\n'power house' of the cell"),
         (530, 90, "Golgi complex", "stacked sacs + vesicles;\nmakes, packs, secretes"),
         (740, 90, "ribosome", "no membrane; large + small\nsubunit; protein synthesis"),
         (110, 270, "rough ER", "ribosomes attached;\ntransports proteins"),
         (320, 270, "smooth ER", "no ribosomes; makes and\ntransports lipids, steroids"),
         (530, 270, "chloroplast", "plants only;\nphotosynthesis"),
         (740, 270, "vacuole", "tonoplast + cell sap;\nwater balance, support, colour")]
for cx, cy, name, txt in cells:
    s.rect(cx - 100, cy - 75, 200, 170, fill="#f8fafc", stroke="#e5e7eb", sw=1.5, rx=10)
    s.text(cx, cy + 50, name, 14, weight="bold")
    s.text(cx, cy + 68, txt, 11, fill=GREY)
nucleus(s, 110, 80, 32)
mito(s, 320, 80, 90, 42)
golgi(s, 495, 60); s.add('<g transform="scale(1)"></g>')
s.circle(740, 70, 12, fill="#cbd5e1", stroke=INK, sw=1.5); s.circle(740, 90, 18, fill="#94a3b8", stroke=INK, sw=1.5)
s.text(775, 66, "small", 10, fill=GREY, anchor="start"); s.text(762, 100, "large", 10, fill=GREY, anchor="start")
rer(s, 65, 255, 90)
ser(s, 280, 255, 80)
chloro(s, 530, 260)
s.rect(690, 215, 100, 80, fill="#dbeafe", stroke=BLUE, sw=2.5, rx=22); s.text(740, 260, "cell sap", 11, fill=BLUE)
s.save("img_g10_c06_organelles_en")

# ---------- Homologous chromosomes / chromosomes before & during division ----------
s = SVG(820, 280, "Chromosomes and homologous pairs")
s.circle(130, 130, 95, fill="#fefce8", stroke=INK, sw=2)
s.circle(130, 130, 50, fill="#ede9fe", stroke=PURPLE, sw=2)
s.path("M95,120 C110,95 125,150 140,110 S165,140 160,150 M100,145 C120,160 140,120 160,125", stroke=PURPLE, sw=1.4)
s.text(130, 250, "before division: long thin\nchromatin threads in the nucleus", 12, fill=GREY)
def chrom(x, y, h, col):
    s.rect(x - 7, y - h/2, 7, h, fill=col, stroke=INK, sw=1, rx=3.5)
    s.rect(x + 1, y - h/2, 7, h, fill=col, stroke=INK, sw=1, rx=3.5)
    s.circle(x + 0.5, y - h * 0.15, 4, fill=INK, stroke="none")
chrom(360, 120, 90, "#93c5fd")
s.label(353, 100, 300, 50, "sister chromatid")
s.label(368, 100, 430, 50, "sister chromatid")
s.label(361, 106, 430, 150, "centromere")
s.text(370, 250, "during division: each chromosome\nis short, thick, two chromatids", 12, fill=GREY)
chrom(590, 120, 100, "#93c5fd"); chrom(630, 120, 100, "#fca5a5")
chrom(700, 125, 60, "#93c5fd"); chrom(735, 125, 60, "#fca5a5")
s.text(610, 195, "pair 1", 12); s.text(717, 195, "pair 2", 12)
s.text(660, 40, "homologous pairs: blue from father, red from mother", 12, weight="bold")
s.text(660, 250, "human body cell: 23 pairs = 46 chromosomes (2n)\ngamete: one of each pair = 23 (n)", 12, fill=GREY)
s.save("img_g10_c06_chromosomes_en")
