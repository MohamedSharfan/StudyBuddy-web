from svglib import *
import math, random

# 1. Surfaces magnified: tiny bumps interlock -> friction; lubricant separates them
s = SVG(820, 300, "Why friction happens: magnified contact surfaces")
def rough(y0, up, amp, seed, color):
    random.seed(seed)
    pts = []
    x = 20
    while x <= 380:
        pts.append((x, y0 + (random.uniform(0.3, 1) * amp if (x // 12) % 2 else 0) * (1 if up else -1)))
        x += 12
    return pts
for ox, title, lub in ((0, "Dry surfaces: bumps catch on each other", False), (410, "With oil/grease: a thin layer separates them", True)):
    top = [(x + ox, y) for x, y in rough(112, True, 22, 3, None)]
    bot = [(x + ox, y) for x, y in rough(150 if lub else 126, False, 22, 7, None)]
    s.poly([(20 + ox, 50)] + top + [(380 + ox, 50)], fill="#fed7aa", stroke=BROWN, sw=1.5)
    s.poly([(20 + ox, 230)] + bot + [(380 + ox, 230)], fill="#d1d5db", stroke=INK, sw=1.5)
    if lub:
        s.rect(20 + ox, 112, 360, 38, fill="#fde68a", stroke="none")
        s.text(200 + ox, 136, "lubricant layer", 11, fill=BROWN)
    s.text(200 + ox, 85, "moving block (magnified)", 13)
    s.text(200 + ox, 205, "floor (magnified)", 13)
    s.arrow(250 + ox, 70, 330 + ox, 70, BLUE); s.text(290 + ox, 62, "motion", 12, fill=BLUE)
    s.arrow(150 + ox, 255, 70 + ox, 255, RED); s.text(110 + ox, 275, "friction" + (" (small)" if lub else " (large)"), 12, fill=RED)
    s.text(200 + ox, 30, title, 14, weight="bold")
s.save("img_g10_c05_surface_roughness_en")

# 2. Disc brake
s = SVG(760, 340, "Disc brake of a motor vehicle")
s.circle(300, 175, 120, fill="#e5e7eb", stroke=INK, sw=3)
for k in range(8):
    a = k * math.pi / 4
    s.circle(300 + 85 * math.cos(a), 175 + 85 * math.sin(a), 7, fill="white", stroke=GREY, sw=1.5)
s.circle(300, 175, 40, fill="#9ca3af", stroke=INK)
for k in range(5):
    a = k * 2 * math.pi / 5
    s.circle(300 + 24 * math.cos(a), 175 + 24 * math.sin(a), 5, fill=INK, stroke="none")
# caliper on the right edge
s.rect(385, 105, 60, 140, fill="#dc2626", stroke=INK, rx=10)
s.rect(398, 125, 12, 100, fill="#78350f", stroke=INK, sw=1)
s.label(404, 150, 520, 110, "brake pads press\non the disc")
s.label(425, 230, 520, 280, "calliper with piston\n(pushed by brake fluid)")
s.label(230, 100, 110, 40, "rotor (disc) turns\nwith the wheel")
s.label(300, 175, 250, 325, "wheel is bolted here")
s.text(610, 195, "friction between pads\nand disc stops the wheel", 12, fill=GREEN, weight="bold")
s.save("img_g10_c05_disc_brake_en")
