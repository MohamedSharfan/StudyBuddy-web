from svglib import *

def balance(s, x, y, horiz=True, label=""):
    if horiz:
        s.rect(x, y - 9, 56, 18, fill="#f1f5f9", stroke=INK, sw=1.5, rx=3)
        for k in range(5): s.line(x + 10 + k * 9, y - 9, x + 10 + k * 9, y - 3, stroke=GREY, sw=1)
        s.text(x + 28, y - 14, label, 13, weight="bold")
    else:
        s.rect(x - 9, y, 18, 56, fill="#f1f5f9", stroke=INK, sw=1.5, rx=3)
        for k in range(5): s.line(x - 9, y + 10 + k * 9, x - 3, y + 10 + k * 9, stroke=GREY, sw=1)
        s.text(x + 20, y + 32, label, 13, weight="bold", anchor="start")

def trolley(s, x, y, w=150, h=50):
    s.rect(x, y, w, h, fill="#bfdbfe", stroke=INK, sw=2, rx=6)
    s.circle(x + 25, y + h + 10, 10, fill="#9ca3af", stroke=INK); s.circle(x + w - 25, y + h + 10, 10, fill="#9ca3af", stroke=INK)

def pulley(s, x, y):
    s.circle(x, y, 13, fill="#e5e7eb", stroke=INK, sw=2); s.circle(x, y, 3, fill=INK, stroke="none")
    s.line(x, y, x - 10, y + 30, sw=3)

# Activity 1 and 2
s = SVG(900, 330, "Activities with Newton balances and a trolley")
TY = 150
s.rect(20, TY + 20, 420, 10, fill="#d6b48a", stroke=BROWN)
s.rect(10, 60, 12, 120, fill="#9ca3af", stroke=INK)
balance(s, 40, 125, label="A")
s.line(22, 125, 40, 125); s.line(96, 125, 140, 125)
trolley(s, 140, 100)
s.circle(300, 125, 6, fill="none", stroke=INK)
pulley(s, 400, 112); pulley(s, 450, 140)
s.line(306, 125, 400, 99, stroke=BROWN, sw=1.5); s.line(306, 125, 450, 127, stroke=BROWN, sw=1.5)
s.line(413, 112, 413, 220, stroke=BROWN, sw=1.5); s.line(463, 140, 463, 220, stroke=BROWN, sw=1.5)
balance(s, 413, 220, horiz=False, label="B"); balance(s, 463, 220, horiz=False, label="C")
s.text(220, 30, "Activity 1: forces in the same direction", 14, weight="bold")
s.text(220, 50, "reading of A = reading of B + reading of C", 13, fill=GREEN)
# activity 2
ox = 490
s.rect(ox + 40, TY + 20, 320, 10, fill="#d6b48a", stroke=BROWN)
trolley(s, ox + 125, 100)
pulley(s, ox + 40, 125); pulley(s, ox + 360, 125)
s.line(ox + 125, 125, ox + 40, 112, stroke=BROWN, sw=1.5); s.line(ox + 275, 125, ox + 360, 112, stroke=BROWN, sw=1.5)
s.line(ox + 27, 125, ox + 27, 210, stroke=BROWN, sw=1.5); s.line(ox + 373, 125, ox + 373, 210, stroke=BROWN, sw=1.5)
balance(s, ox + 27, 210, horiz=False, label="A"); balance(s, ox + 373, 210, horiz=False, label="B")
s.text(ox + 200, 30, "Activity 2: forces in opposite directions", 14, weight="bold")
s.text(ox + 200, 50, "4 N and 4 N → no motion;  4 N (A) and 6 N (B) → moves towards B", 12)
s.text(ox + 200, 70, "resultant = 6 N − 4 N = 2 N towards B", 13, fill=GREEN, weight="bold")
s.save("img_g10_c09_trolley_balances_en")

# Activity 3: strip of wood with three balances
s = SVG(640, 300, "Finding the resultant of two parallel forces with a strip of wood")
s.rect(300, 40, 24, 220, fill="#fcd34d", stroke=BROWN, sw=2)
for name, y in (("X", 70), ("Z", 150), ("Y", 230)):
    s.circle(312, y, 5, fill="white", stroke=BROWN, sw=1.5); s.text(338, y + (-8 if name == "Z" else 5), name, 13, weight="bold", anchor="start")
for name, y in (("A", 70), ("B", 230)):
    s.line(307, y, 200, y, stroke=BROWN, sw=1.5); balance(s, 144, y, label=name); s.arrow(140, y, 80, y, RED)
s.line(317, 150, 430, 150, stroke=BROWN, sw=1.5); balance(s, 430, 150, label="C"); s.arrow(490, 150, 560, 150, BLUE)
s.text(100, 290, "A and B pull one way at X and Y", 12, fill=RED)
s.text(510, 200, "C pulls the other way at Z", 12, fill=BLUE)
s.text(320, 20, "When the strip is at rest: reading of C = reading of A + reading of B", 13, weight="bold")
s.save("img_g10_c09_parallel_strip_en")
