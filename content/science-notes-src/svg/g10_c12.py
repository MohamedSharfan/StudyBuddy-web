from svglib import *

WOOD = "#d6b48a"

def bal(s, x, y, w=60):
    s.rect(x, y - 9, w, 18, fill="#f1f5f9", stroke=INK, sw=1.5, rx=3)
    for k in range(5): s.line(x + 10 + k * 9, y - 9, x + 10 + k * 9, y - 3, stroke=GREY, sw=1)

# Activities 1 and 2: two balances pulling a ring / block
s = SVG(860, 300, "Two equal and opposite forces on a ring and on a block")
s.text(210, 30, "Activity 1: ring pulled by two balances", 14, weight="bold")
s.circle(210, 110, 22, fill="none", stroke=INK, sw=4)
s.line(60, 110, 188, 110, stroke=BROWN, sw=1.5); s.line(232, 110, 360, 110, stroke=BROWN, sw=1.5)
bal(s, 90, 110); bal(s, 270, 110)
s.arrow(80, 150, 20, 150, RED); s.text(50, 170, "6 N", 13, fill=RED)
s.arrow(340, 150, 400, 150, RED); s.text(370, 170, "6 N", 13, fill=RED)
s.text(210, 210, "At rest only when the two readings are equal", 12, fill=GREEN)
s.text(210, 228, "and the two forces lie along the same line.", 12, fill=GREEN)
s.text(650, 30, "Activity 2: block pulled from opposite faces", 14, weight="bold")
s.rect(610, 80, 80, 60, fill=WOOD, stroke=BROWN)
s.circle(605, 110, 5, fill="none", stroke=INK); s.circle(695, 110, 5, fill="none", stroke=INK)
s.line(480, 110, 600, 110, stroke=BROWN, sw=1.5); s.line(700, 110, 820, 110, stroke=BROWN, sw=1.5)
bal(s, 500, 110); bal(s, 740, 110)
s.text(650, 190, "equal readings → block stays still", 12, fill=GREEN)
s.text(650, 208, "unequal readings → block moves towards the larger force", 12, fill=RED)
s.text(430, 280, "Two-force equilibrium: equal size, opposite direction, same line of action", 14, weight="bold")
s.save("img_g10_c12_two_balances_en")

# Fig 12.8/12.9 and 12.11: three parallel forces examples
s = SVG(880, 300, "Examples of equilibrium under three parallel coplanar forces")
# rod on two supports
s.text(150, 30, "Rod on two supports", 14, weight="bold")
s.rect(30, 130, 240, 12, fill=WOOD, stroke=BROWN)
for x in (60, 240):
    s.poly([(x, 142), (x - 16, 172), (x + 16, 172)], fill="#e5e7eb")
    s.arrow(x, 210, x, 144, BLUE)
s.text(60, 228, "R₁", 13, fill=BLUE); s.text(240, 228, "R₂", 13, fill=BLUE)
s.arrow(150, 142, 150, 230, RED); s.text(162, 225, "W", 13, fill=RED, anchor="start")
s.text(150, 265, "R₁ + R₂ = W", 13, fill=GREEN, weight="bold")
# bananas on a light rod
s.text(440, 30, "Bunch hung from a light rod", 14, weight="bold")
s.rect(330, 45, 220, 8, fill="#9ca3af", stroke=INK)
s.line(360, 53, 360, 130, stroke=BROWN, sw=1.5); s.line(520, 53, 520, 130, stroke=BROWN, sw=1.5)
s.rect(350, 130, 180, 8, fill=WOOD, stroke=BROWN)
s.line(470, 138, 470, 175, stroke=BROWN, sw=1.5)
s.ellipse(470, 200, 26, 30, fill="#fde047", stroke="#a16207")
s.arrow(360, 125, 360, 70, BLUE); s.text(348, 95, "T₁", 13, fill=BLUE, anchor="end")
s.arrow(520, 125, 520, 70, BLUE); s.text(532, 95, "T₂", 13, fill=BLUE, anchor="start")
s.arrow(470, 232, 470, 280, RED); s.text(482, 270, "W", 13, fill=RED, anchor="start")
s.text(440, 295, "T₁ + T₂ = W", 13, fill=GREEN, weight="bold")
# swing
s.text(750, 30, "Child on a swing", 14, weight="bold")
s.rect(650, 45, 200, 8, fill="#9ca3af", stroke=INK)
s.line(690, 53, 690, 190, stroke=BROWN, sw=1.5); s.line(810, 53, 810, 190, stroke=BROWN, sw=1.5)
s.rect(680, 190, 140, 10, fill=WOOD, stroke=BROWN)
s.circle(750, 150, 14, fill="#fed7aa", stroke=INK); s.rect(738, 164, 24, 26, fill="#93c5fd", stroke=INK, sw=1.5)
s.arrow(690, 120, 690, 70, BLUE); s.text(678, 95, "F₁", 13, fill=BLUE, anchor="end")
s.arrow(810, 120, 810, 70, BLUE); s.text(822, 95, "F₂", 13, fill=BLUE, anchor="start")
s.arrow(750, 200, 750, 260, RED); s.text(762, 252, "W", 13, fill=RED, anchor="start")
s.text(750, 285, "F₁ + F₂ = W", 13, fill=GREEN, weight="bold")
s.save("img_g10_c12_parallel_examples_en")

# Fig 12.14: plank held by four strings
s = SVG(560, 300, "A plank in equilibrium under five forces")
s.poly([(150, 170), (430, 170), (380, 220), (100, 220)], fill=WOOD, stroke=BROWN)
for (x, y), lab in (((150, 170), "T₁"), ((430, 170), "T₂"), ((100, 220), "T₃"), ((380, 220), "T₄")):
    s.line(x, y, x, 30 if y == 170 else 60, stroke=BROWN, sw=1.5)
    s.arrow(x, y - 10, x, y - 70, BLUE); s.text(x + 8, y - (40 if y == 170 else 66), lab, 13, fill=BLUE, anchor="start")
s.arrow(265, 195, 265, 280, RED); s.text(277, 270, "W", 14, fill=RED, anchor="start")
s.text(470, 250, "T₁ + T₂ + T₃ + T₄ = W", 13, fill=GREEN, weight="bold")
s.save("img_g10_c12_five_forces_en")
