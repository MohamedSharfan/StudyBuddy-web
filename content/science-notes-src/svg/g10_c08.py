from svglib import *
import math

# Food web showing modes of nutrition
s = SVG(820, 380, "A food web showing autotrophic, heterotrophic and saprophytic nutrition")
nodes = {"grass / plants\n(autotrophs)": (120, 300, "#bbf7d0"), "grasshopper": (330, 200, "#fde68a"), "rabbit": (330, 320, "#fde68a"),
         "frog": (520, 140, "#fed7aa"), "snake": (700, 140, "#fecaca"), "eagle": (700, 40, "#fecaca"), "fox": (500, 320, "#fed7aa"),
         "decomposers\n(saprophytes: fungi, bacteria)": (715, 300, "#e5e7eb")}
def box(name):
    x, y, c = nodes[name]
    w = 200 if "decomp" in name else 150
    s.rect(x - w / 2, y - 24, w, 48, fill=c, stroke=INK, sw=1.5, rx=10)
    s.text(x, y - 3 if "\n" in name else y + 5, name, 12)
for a, b in [("grass / plants\n(autotrophs)", "grasshopper"), ("grass / plants\n(autotrophs)", "rabbit"), ("grasshopper", "frog"),
             ("frog", "snake"), ("snake", "eagle"), ("rabbit", "fox"), ("rabbit", "snake")]:
    x1, y1, _ = nodes[a]; x2, y2, _ = nodes[b]
    dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy)
    s.arrow(x1 + dx / L * 78, y1 + dy / L * 28, x2 - dx / L * 80, y2 - dy / L * 30, INK)
for a in ("fox", "snake"):
    x1, y1, _ = nodes[a]; x2, y2, _ = nodes["decomposers\n(saprophytes: fungi, bacteria)"]
    s.line(x1 + 20, y1 + 24 if a == "snake" else y1, x2 - 20 if a == "snake" else x2 - 101, y2 - 24 if a == "snake" else y2, stroke=GREY, sw=1.5, dash="5 4", arrow=True)
for n in nodes: box(n)
s.text(410, 375, "arrows show the direction in which food (energy) passes; dashed arrows: dead bodies decomposed by saprophytes", 11, fill=GREY)
s.save("img_g10_c08_food_web_en")

# Specialised plant cells
s = SVG(860, 260, "Different types of cells in a plant body")
def panel(x, title, note):
    s.text(x, 225, title, 13, weight="bold"); s.text(x, 243, note, 11, fill=GREY)
# palisade
for i in range(3):
    s.rect(40 + i * 34, 50, 30, 120, fill="#dcfce7", stroke="#166534", sw=1.5, rx=8)
    for j in range(6): s.ellipse(55 + i * 34, 65 + j * 18, 7, 4, fill="#22c55e", stroke="none")
panel(90, "palisade cells", "many chloroplasts")
# guard cells
s.path("M210,110 C210,60 270,60 270,110 C270,160 210,160 210,110 Z", fill="#bbf7d0", stroke="#166534", sw=1.5)
s.path("M232,78 C222,100 222,120 232,142 C238,120 238,100 232,78 Z", fill="white", stroke="#166534", sw=1.2)
s.path("M248,78 C258,100 258,120 248,142 C242,120 242,100 248,78 Z", fill="white", stroke="#166534", sw=1.2)
s.ellipse(240, 110, 5, 26, fill="#f8fafc", stroke=INK, sw=1)
panel(240, "guard cells", "open/close stomata")
# xylem
s.rect(345, 40, 40, 150, fill="#fef3c7", stroke=BROWN, sw=2)
for j in range(8): s.line(345, 50 + j * 18, 385, 58 + j * 18, stroke=BROWN, sw=2)
panel(365, "xylem vessel", "carries water")
# phloem
s.rect(470, 40, 36, 150, fill="#e0f2fe", stroke=BLUE, sw=1.8)
for y in (90, 140): s.line(470, y, 506, y, stroke=BLUE, sw=2, dash="3 2")
s.rect(508, 40, 14, 150, fill="#bae6fd", stroke=BLUE, sw=1.2)
panel(495, "phloem (sieve tube)", "carries food")
# root hair
s.path("M580,190 L580,130 L640,130 C660,130 700,120 760,90 L762,96 C705,128 665,140 640,145 L640,190 Z", fill="#fef9c3", stroke=BROWN, sw=1.8)
s.circle(605, 160, 8, fill=BROWN, stroke="none")
panel(670, "root hair cell", "long extension absorbs water")
# pollen
s.circle(800, 110, 28, fill="#fde047", stroke="#a16207", sw=2)
for k in range(10):
    a = k * math.pi / 5; s.line(800 + 28 * math.cos(a), 110 + 28 * math.sin(a), 800 + 36 * math.cos(a), 110 + 36 * math.sin(a), stroke="#a16207", sw=2)
panel(800, "pollen grain", "male gametes")
s.save("img_g10_c08_plant_cell_types_en")

# Specialised human cells
s = SVG(860, 260, "Different types of cells in the human body")
# RBC
s.ellipse(70, 100, 45, 45, fill="#fca5a5", stroke="#b91c1c", sw=2); s.ellipse(70, 100, 20, 20, fill="#fecaca", stroke="none")
panel(70, "red blood cell", "no nucleus; carries O₂")
# WBC
s.circle(195, 100, 42, fill="#f1f5f9", stroke=INK, sw=1.8)
s.path("M175,90 C170,70 200,70 195,90 C215,85 220,110 200,110 C205,130 175,125 180,108 Z", fill="#a78bfa", stroke=PURPLE, sw=1.2)
panel(195, "white blood cell", "fights germs")
# neuron
s.circle(330, 80, 22, fill="#fde68a", stroke=BROWN, sw=1.8); s.circle(330, 80, 7, fill=BROWN, stroke="none")
for a in (200, 240, 280, 320):
    r = math.radians(a); s.line(330 + 22 * math.cos(r), 80 + 22 * math.sin(r), 330 + 50 * math.cos(r), 80 + 50 * math.sin(r), stroke=BROWN, sw=2)
s.line(352, 85, 440, 175, stroke=BROWN, sw=3)
for d in (-12, 0, 12): s.line(440, 175, 452 + d, 190 + abs(d) / 2, stroke=BROWN, sw=2)
panel(370, "nerve cell (neuron)", "long; carries impulses")
# muscle
for i in range(3):
    s.path(f"M{480},{70 + i * 30} C{520},{55 + i * 30} {580},{55 + i * 30} {620},{70 + i * 30} C{580},{85 + i * 30} {520},{85 + i * 30} {480},{70 + i * 30} Z", fill="#fecaca", stroke="#b91c1c", sw=1.5)
    s.ellipse(550, 70 + i * 30, 9, 4, fill="#7f1d1d", stroke="none")
panel(550, "muscle cells", "contract for movement")
# sperm & egg
s.ellipse(690, 100, 14, 10, fill="#bfdbfe", stroke=BLUE, sw=1.5)
s.path("M704,100 C720,90 730,112 745,100 S770,90 780,100", stroke=BLUE, sw=1.5)
s.circle(815, 100, 30, fill="#fce7f3", stroke="#be185d", sw=2); s.circle(815, 100, 8, fill="#be185d", stroke="none")
panel(750, "gametes (sperm, egg)", "reproduction")
s.save("img_g10_c08_human_cell_types_en")
