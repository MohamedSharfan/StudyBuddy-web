from svglib import *
import math
s = SVG(760, 230, "The atomic mass unit: one-twelfth of the mass of a carbon-12 atom")
cx, cy, r = 110, 105, 70
for k in range(12):
    a1, a2 = k * math.pi / 6, (k + 1) * math.pi / 6
    fill = "#fde047" if k == 0 else "#e5e7eb"
    s.path(f"M{cx},{cy} L{cx + r*math.cos(a1):.1f},{cy + r*math.sin(a1):.1f} A{r},{r} 0 0 1 {cx + r*math.cos(a2):.1f},{cy + r*math.sin(a2):.1f} Z", fill=fill, stroke=INK, sw=1.5)
s.text(cx, 195, "one ¹²C atom divided\ninto 12 equal parts", 12, fill=GREY)
s.arrow(195, 105, 270, 105, INK)
s.path("M290,120 L360,120 A70,70 0 0 0 350.6,85 Z", fill="#fde047", stroke=INK, sw=1.5)
s.text(330, 150, "1/12 of a ¹²C atom", 13, weight="bold")
s.text(330, 170, "= 1 atomic mass unit", 13, fill=BLUE, weight="bold")
s.text(330, 190, "= 1.99 × 10⁻²³ g ÷ 12 ≈ 1.66 × 10⁻²⁴ g", 12)
s.line(470, 95, 730, 95, sw=1.5)
s.text(600, 85, "mass of one atom of the element", 13)
s.text(600, 115, "1/12 × mass of one ¹²C atom", 13)
s.text(445, 100, "Ar =", 15, weight="bold", anchor="end")
s.text(600, 150, "relative atomic mass has no unit", 12, fill=GREY)
s.save("img_g10_c07_atomic_mass_unit_en")
