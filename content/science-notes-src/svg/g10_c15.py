from svglib import *
import math

WATER = "#bfdbfe"

# Pressure and depth: holes at the same level, and holes at different depths
s = SVG(900, 380, "Water jets from holes in a bottle")
s.text(220, 26, "Holes at the same level", 14, weight="bold")
s.rect(170, 70, 100, 230, fill=WATER, stroke=INK, sw=2)
s.rect(170, 60, 100, 12, fill="white", stroke=INK, sw=1.5)
for sgn in (-1, 1):
    x0 = 270 if sgn > 0 else 170
    pts = [(x0 + sgn * 1.4 * math.sqrt(220 * d), 270 + d) for d in [0, 2, 5, 9, 14, 20, 27, 35]]
    s.path("M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in pts), stroke=BLUE, sw=2.5)
    s.circle(x0, 270, 4, fill=INK, stroke=INK)
s.text(220, 340, "equal jets → equal pressure at the same level", 12, fill=GREEN)
s.text(650, 26, "Holes at different depths", 14, weight="bold")
TOP = 70
s.rect(520, TOP, 100, 260, fill=WATER, stroke=INK, sw=2)
s.line(520, TOP, 620, TOP, stroke=BLUE, sw=2)
for y in (110, 160, 210, 260, 310):
    d = y - TOP
    pts = [(620 + 1.5 * math.sqrt(d * s_), y + s_) for s_ in [0, 1, 3, 6, 10, 15, 21, 28, 36, 45]]
    s.path("M " + " L ".join(f"{x:.1f} {yy:.1f}" for x, yy in pts), stroke=BLUE, sw=2.5)
    s.circle(620, y, 4, fill=INK, stroke=INK)
s.line(500, TOP, 500, 310, stroke=GREY, sw=1.2, arrow=True)
s.text(490, 200, "depth", 12, fill=GREY, anchor="end")
s.text(790, 120, "shallow hole: slow jet", 12, fill=GREY)
s.text(780, 345, "deep hole: fastest jet", 12, fill=RED, weight="bold")
s.text(650, 370, "Pressure increases with depth: P = hρg", 13, weight="bold")
s.save("img_g10_c15_pressure_depth_en")

# Shape independence (Activity 15.1)
s = SVG(760, 380, "Connected tubes of different shapes")
L, BASE, TOPY = 150, 300, 90
s.rect(50, BASE, 640, 34, fill=WATER, stroke=INK, sw=2)
def frac(y): return (BASE - y) / (BASE - TOPY)
# a narrow
s.rect(90, TOPY, 20, BASE - TOPY, fill="white", stroke=INK, sw=2); s.rect(91, L, 18, BASE - L, fill=WATER, stroke="none")
# b wide
s.rect(180, TOPY, 70, BASE - TOPY, fill="white", stroke=INK, sw=2); s.rect(181, L, 68, BASE - L, fill=WATER, stroke="none")
# c slanted
sh = 80
s.poly([(320, BASE), (342, BASE), (342 + sh, TOPY), (320 + sh, TOPY)], fill="white", stroke=INK, sw=2)
fx = sh * frac(L)
s.poly([(321, BASE), (341, BASE), (341 + fx, L), (321 + fx, L)], fill=WATER, stroke="none")
# d funnel
s.poly([(500, BASE), (520, BASE), (560, TOPY), (460, TOPY)], fill="white", stroke=INK, sw=2)
f = frac(L)
s.poly([(501, BASE), (519, BASE), (520 + 40 * f - 1, L), (500 - 40 * f + 1, L)], fill=WATER, stroke="none")
# e bulb
s.rect(620, TOPY, 20, BASE - TOPY, fill="white", stroke=INK, sw=2)
s.circle(630, 240, 34, fill=WATER, stroke=INK, sw=2)
s.rect(621, L, 18, BASE - L, fill=WATER, stroke="none")
for x in (90, 110, 180, 250, 500, 520, 620, 640):
    s.line(x, BASE, x, BASE + 1, stroke=WATER, sw=3)
s.line(40, L, 720, L, stroke=RED, sw=1.5, dash="6 4")
s.text(720, L - 8, "same level", 12, fill=RED, anchor="end")
for x, n in ((100, "a"), (215, "b"), (370, "c"), (510, "d"), (630, "e")):
    s.text(x, TOPY - 10, n, 14, weight="bold")
s.text(370, 365, "The water stands at the same vertical height in every tube, whatever its shape or width.", 13)
s.save("img_g10_c15_shape_independence_en")

# Aneroid barometer
s = SVG(640, 300, "Aneroid barometer")
s.circle(320, 150, 120, fill="#f8fafc", stroke=INK, sw=3)
for k in range(0, 13):
    a = math.radians(210 - k * 20)
    s.line(320 + 100 * math.cos(a), 150 - 100 * math.sin(a), 320 + 112 * math.cos(a), 150 - 112 * math.sin(a), stroke=INK, sw=1.5)
s.rect(270, 190, 100, 34, fill="#cbd5e1", stroke=INK, sw=2, rx=6)
for x in range(278, 370, 12): s.line(x, 190, x, 224, stroke=GREY, sw=1)
s.line(320, 190, 320, 160, stroke=INK, sw=2)
s.line(320, 160, 380, 80, stroke=RED, sw=3)
s.circle(320, 160, 5, fill=INK, stroke=INK)
s.label(300, 215, 140, 260, "sealed metal box\n(air removed)", 12)
s.label(360, 100, 520, 60, "pointer (indicator)", 12, anchor="start")
s.label(410, 80, 520, 120, "scale", 12, anchor="start")
s.arrow(320, 290, 320, 228, BLUE); s.text(340, 285, "atmospheric pressure", 12, fill=BLUE, anchor="start")
s.text(130, 40, "Higher pressure squeezes the box;\nthe lever turns the pointer.", 12, fill=GREEN)
s.save("img_g10_c15_aneroid_barometer_en")
