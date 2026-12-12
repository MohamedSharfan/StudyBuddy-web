from svglib import *

def box(s, cx, cy, w, h, txt, fill, size=13, bold=True):
    s.rect(cx - w / 2, cy - h / 2, w, h, fill=fill, stroke=INK, sw=1.5, rx=8)
    lines = txt.split("\n")
    for i, ln in enumerate(lines):
        s.text(cx, cy + size * 0.35 + (i - (len(lines) - 1) / 2) * size * 1.2, ln, size, weight="bold" if bold and i == 0 else "normal")

# Body plans of four invertebrate phyla
s = SVG(1130, 330, "Body plans of Cnidaria, Annelida, Mollusca and Echinodermata")
# Cnidaria: polyp and medusa
s.text(125, 24, "Cnidaria", 15, weight="bold")
# polyp (vase shape)
s.path("M 40 270 L 40 150 Q 40 130 55 128 L 95 128 Q 110 130 110 150 L 110 270 Z", fill="#fecaca", stroke=INK)
s.path("M 52 262 L 52 152 L 98 152 L 98 262 Z", fill="#fff7ed", stroke=RED, sw=1.5)
for x in (50, 65, 85, 100):
    s.path(f"M {x} 128 Q {x - 8} 95 {x + (6 if x < 75 else -6)} 70", stroke=INK, sw=2)
s.rect(30, 270, 90, 8, fill="#9ca3af", stroke=INK, sw=1)
s.text(75, 300, "polyp (attached)", 11)
# medusa (bell)
s.add('<g transform="translate(60,0)">')
s.path("M 150 150 Q 190 80 230 150 Z", fill="#bfdbfe", stroke=INK)
s.path("M 160 150 Q 190 100 220 150", stroke=RED, sw=1.5)
for x in (155, 170, 185, 200, 215, 228):
    s.path(f"M {x} 150 Q {x - 6} 180 {x + 4} 210", stroke=INK, sw=1.5)
s.text(190, 240, "medusa (free-swimming)", 11)
s.add("</g>")
s.label(75, 200, 140, 200, "coelenteron", 11, anchor="start")
s.label(98, 240, 140, 262, "two germ layers", 11, anchor="start")
s.label(86, 80, 130, 45, "tentacles with nematocysts", 11, anchor="start")
# Annelida: earthworm
s.add('<g transform="translate(80,0)">')
s.text(370, 24, "Annelida", 15, weight="bold")
s.rect(270, 140, 200, 34, fill="#fbcfe8", stroke=INK, rx=17)
for k in range(1, 12):
    s.line(270 + k * 17, 142, 270 + k * 17, 172, stroke="#9d174d", sw=1)
s.rect(320, 138, 30, 38, fill="#f472b6", stroke=INK, sw=1.5, rx=4)
s.label(335, 138, 335, 100, "clitellum", 11, anchor="middle")
s.label(406, 172, 420, 215, "segments", 11, anchor="start")
for x in (304, 389, 440):
    s.line(x, 174, x - 4, 184, stroke=INK, sw=1.5)
s.label(300, 184, 280, 215, "setae", 11, anchor="end")
s.text(370, 260, "segmented, bilateral,\ntriploblastic, coelom", 11, fill=BLUE)
s.add("</g>")
# Mollusca
s.add('<g transform="translate(110,0)">')
s.text(600, 24, "Mollusca", 15, weight="bold")
s.path("M 530 210 Q 600 230 680 210 L 680 220 Q 600 245 520 220 Z", fill="#fde68a", stroke=INK)
s.path("M 560 210 Q 560 130 620 125 Q 670 130 660 205 Z", fill="#d6b48a", stroke=BROWN)
s.path("M 580 205 Q 585 160 620 150 Q 645 160 640 200", stroke=BROWN, sw=1.5)
s.circle(527, 205, 12, fill="#fde68a", stroke=INK)
s.line(522, 195, 515, 175, sw=1.5); s.line(530, 194, 532, 172, sw=1.5)
s.label(520, 210, 500, 250, "head", 11, anchor="end")
s.label(610, 230, 610, 270, "muscular foot", 11, anchor="middle")
s.label(620, 140, 680, 95, "visceral mass (in shell)", 11, anchor="start")
s.text(600, 300, "soft, unsegmented body", 11, fill=BLUE)
s.add("</g>")
# Echinodermata starfish
s.add('<g transform="translate(120,0)">')
s.text(870, 24, "Echinodermata", 15, weight="bold")
import math
cx, cy = 870, 165
pts = []
for k in range(10):
    a = -math.pi / 2 + k * math.pi / 5
    r = 85 if k % 2 == 0 else 30
    pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
s.poly(pts, fill="#fdba74", stroke=INK)
s.circle(cx, cy, 14, fill="none", stroke=BLUE, sw=2)
for k in range(5):
    a = -math.pi / 2 + k * 2 * math.pi / 5
    s.line(cx + 14 * math.cos(a), cy + 14 * math.sin(a), cx + 70 * math.cos(a), cy + 70 * math.sin(a), stroke=BLUE, sw=2)
    for t in (30, 45, 60):
        s.circle(cx + t * math.cos(a), cy + t * math.sin(a), 2.5, fill=INK, stroke=INK, sw=1)
s.label(cx + 12, cy - 60, 930, 50, "radial arm", 11, anchor="start")
s.label(cx - 45 * 0.95, cy - 45 * 0.31, 775, 230, "water vascular system", 11, anchor="end")
s.label(cx + 26, cy + 36, 930, 270, "tube feet", 11, anchor="start")
s.text(870, 300, "five-part radial symmetry", 11, fill=BLUE)
s.add("</g>")
s.save("img_g10_c13_invertebrate_body_plans_en")

# Chordate features
s = SVG(820, 290, "Features of a chordate")
s.path("M 90 150 Q 120 90 260 95 L 600 110 Q 660 115 720 140 L 760 150 L 720 160 Q 660 185 600 190 L 260 205 Q 120 210 90 150 Z", fill="#e0f2fe", stroke=INK)
s.line(140, 118, 640, 126, stroke=BLUE, sw=5)
s.line(140, 138, 610, 142, stroke=ORANGE, sw=8)
for x in (180, 200, 220, 240):
    s.line(x, 160, x, 195, stroke=INK, sw=2)
s.path("M 160 200 Q 175 215 195 200 Q 185 185 160 200 Z", fill=RED, stroke=RED)
s.line(140, 165, 560, 170, stroke=GREEN, sw=4)
s.label(400, 122, 400, 50, "dorsal hollow nerve cord (spinal cord)", 12, anchor="middle")
s.label(450, 141, 520, 80, "notochord", 12, anchor="start")
s.label(210, 190, 230, 250, "gill slits", 12, anchor="start")
s.label(177, 204, 120, 250, "ventral heart", 12, anchor="end")
s.label(400, 168, 420, 250, "gut", 12, anchor="start")
s.label(700, 150, 720, 230, "post-anal tail", 12, anchor="start")
s.text(410, 280, "Every chordate has these features at some stage of its life cycle.", 13, weight="bold")
s.save("img_g10_c13_chordate_features_en")

# Animal kingdom tree
s = SVG(960, 300, "Classification of Kingdom Animalia")
box(s, 480, 35, 220, 40, "Kingdom Animalia", "#bbf7d0", 14)
box(s, 240, 110, 230, 44, "Invertebrates\nno vertebral column", "#fde68a", 13)
box(s, 720, 110, 230, 44, "Vertebrates\nvertebral column", "#bfdbfe", 13)
s.line(480, 55, 240, 88); s.line(480, 55, 720, 88)
inv = ["Cnidaria", "Annelida", "Mollusca", "Arthropoda", "Echinodermata"]
ex1 = ["Hydra,\njellyfish", "earthworm,\nleech", "snail,\noctopus", "butterfly,\nspider, prawn", "starfish,\nsea urchin"]
for i, (n, e) in enumerate(zip(inv, ex1)):
    x = 50 + i * 95
    s.line(240, 132, x, 182, stroke=GREY, sw=1.2)
    box(s, x, 195, 90, 28, n, "#fef3c7", 11)
    s.text(x, 228, e, 10, fill=GREY)
ver = ["Pisces", "Amphibia", "Reptilia", "Aves", "Mammalia"]
ex2 = ["tilapia,\nshark", "frog,\ntoad", "cobra,\ncrocodile", "jungle fowl,\nparrot", "human,\nbat, whale"]
for i, (n, e) in enumerate(zip(ver, ex2)):
    x = 530 + i * 95
    s.line(720, 132, x, 182, stroke=GREY, sw=1.2)
    box(s, x, 195, 90, 28, n, "#dbeafe", 11)
    s.text(x, 228, e, 10, fill=GREY)
s.text(240, 280, "five main phyla", 12, fill=BROWN)
s.text(720, 280, "five classes", 12, fill=BLUE)
s.save("img_g10_c13_animal_classification_en")

# Exercise 5 mammal tree (one valid answer)
s = SVG(820, 330, "A tree diagram classifying five mammals")
box(s, 410, 30, 260, 34, "Bat, Whale, Monkey, Rat, Bear", "#e5e7eb", 13)
box(s, 220, 105, 160, 34, "Lives in water", "#bfdbfe", 12); box(s, 600, 105, 180, 34, "Lives on land / air", "#fde68a", 12)
s.line(410, 47, 220, 88); s.line(410, 47, 600, 88)
box(s, 220, 175, 100, 30, "Whale", "#dbeafe", 12); s.line(220, 122, 220, 160)
box(s, 470, 175, 140, 30, "Can fly", "#fef3c7", 12); box(s, 700, 175, 160, 30, "Cannot fly", "#fef3c7", 12)
s.line(600, 122, 470, 160); s.line(600, 122, 700, 160)
box(s, 470, 240, 100, 30, "Bat", "#fef9c3", 12); s.line(470, 190, 470, 225)
box(s, 610, 240, 150, 30, "Grasping hands\n(climbs trees)", "#fef9c3", 10, bold=False); box(s, 770, 240, 90, 30, "No grasping\nhands", "#fef9c3", 10, bold=False)
s.line(700, 190, 610, 225); s.line(700, 190, 770, 225)
box(s, 610, 300, 100, 28, "Monkey", "#fef9c3", 12); s.line(610, 255, 610, 286)
s.text(770, 290, "large → Bear", 12, anchor="middle"); s.text(770, 310, "small → Rat", 12, anchor="middle"); s.line(770, 255, 770, 276)
s.text(160, 300, "Other criteria are also correct\nif they divide the group clearly.", 11, fill=GREY)
s.save("img_g10_c13_mammal_tree_en")
