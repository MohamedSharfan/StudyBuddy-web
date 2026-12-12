from svglib import *

def bulb(s, x, y, r=11):
    s.circle(x, y, r, fill="white", stroke=INK, sw=2)
    d = r * 0.7
    s.line(x - d, y - d, x + d, y + d, sw=1.6); s.line(x - d, y + d, x + d, y - d, sw=1.6)

def meter(s, x, y, t, r=12):
    s.circle(x, y, r, fill="white", stroke=INK, sw=2)
    s.text(x, y + 4, t, 11, weight="bold")

def cell(s, x, y):
    # long plate (+) on the left, short plate (-) on the right
    s.rect(x - 8, y - 16, 16, 32, fill="white", stroke="none")
    s.line(x - 5, y - 16, x - 5, y + 16, sw=2.5)
    s.line(x + 5, y - 8, x + 5, y + 8, sw=4)
    s.text(x - 14, y - 18, "+", 13, fill=RED, weight="bold")
    s.text(x + 15, y - 18, "−", 13, fill=BLUE, weight="bold")

# Exercise 19.4 (2): bulb B1 (20 Ω) in series with B2 (6 Ω) parallel to B3 (12 Ω)
s = SVG(900, 360, "Exercise 19.4 circuit: 20 Ω in series with 6 Ω parallel 12 Ω, 12 V supply")
Y, YB, YT, YL = 150, 290, 100, 200
s.line(60, Y, 60, YB); s.line(60, YB, 380, YB); s.line(420, YB, 560, YB); s.line(560, YB, 560, 240)
cell(s, 400, YB); s.text(400, YB + 32, "12 V", 13, weight="bold")
s.line(60, Y, 330, Y)
s.circle(90, Y, 4, fill=INK); s.text(90, Y - 12, "P", 13, weight="bold")
bulb(s, 200, Y); s.text(200, Y - 20, "B1  20 Ω", 12); 
s.circle(310, Y, 4, fill=INK); s.text(310, Y - 12, "Q", 13, weight="bold")
s.line(330, YT, 330, YL); s.line(330, YT, 520, YT); s.line(330, YL, 520, YL); s.line(520, YT, 520, YL)
bulb(s, 400, YT); s.text(400, YT - 18, "B2  6 Ω", 12)
meter(s, 470, YT, "A1")
bulb(s, 400, YL); s.text(400, YL + 30, "B3  12 Ω", 12)
meter(s, 470, YL, "A2")
s.line(520, Y, 560, Y); s.line(560, Y, 560, 216)
s.circle(540, Y, 4, fill=INK); s.text(540, Y - 12, "R", 13, weight="bold")
meter(s, 560, 228, "A3")
s.text(760, 60, "Answers", 14, weight="bold")
lines = ["R(QR) = 6 × 12 ÷ (6 + 12) = 4 Ω", "R(PR) = 20 + 4 = 24 Ω", "A3 reads the total current",
         "I = 12 ÷ 24 = 0.5 A", "V(PQ) = 0.5 × 20 = 10 V", "V(QR) = 0.5 × 4 = 2 V", "I(B1) = 0.5 A",
         "B2 burns out: 12 ÷ 32 = 0.375 A"]
for i, t in enumerate(lines):
    s.text(760, 92 + i * 28, t, 12.5, fill=BLUE if i < 7 else RED)
s.save("img_g10_c19_exercise_circuit_en")

# Exercise 19.1: current directions in two circuits
s = SVG(820, 300, "Conventional current directions in a series circuit and a parallel circuit")
def loop(x0, par):
    L, R, T, B = x0, x0 + 280, 50, 230
    cell(s, x0 + 140, T)
    s.line(L, T, x0 + 132, T); s.line(x0 + 148, T, R, T); s.line(L, T, L, B); s.line(R, T, R, B)
    if not par:
        s.line(L, B, R, B); bulb(s, x0 + 140, B)
        s.arrow(L + 60, T, L + 100, T, color=RED) if False else None
        # current leaves + (left plate) -> goes left along top, down left side, right along bottom, up right side
        s.arrow(x0 + 100, T, x0 + 60, T, color=RED); s.arrow(L, 120, L, 170, color=RED)
        s.arrow(x0 + 60, B, x0 + 100, B, color=RED); s.arrow(R, 170, R, 120, color=RED)
    else:
        M = 150
        s.line(L, M, R, M); s.line(L, B, R, B); bulb(s, x0 + 140, M); bulb(s, x0 + 140, B)
        s.arrow(x0 + 100, T, x0 + 60, T, color=RED); s.arrow(L, 80, L, 120, color=RED)
        s.arrow(L, 175, L, 205, color=RED)
        s.arrow(x0 + 60, M, x0 + 100, M, color=RED); s.arrow(x0 + 60, B, x0 + 100, B, color=RED)
        s.arrow(R, 205, R, 175, color=RED); s.arrow(R, 120, R, 80, color=RED)
        for xx in (L, R):
            s.circle(xx, M, 4, fill=INK)
loop(60, False); loop(480, True)
s.text(200, 275, "series: the same current everywhere", 12.5, fill=GREY)
s.text(620, 275, "parallel: the current splits at the junction and rejoins", 12.5, fill=GREY)
s.save("img_g10_c19_current_arrows_en")
