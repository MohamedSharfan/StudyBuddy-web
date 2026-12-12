from svglib import *
import math

def atom(s, x, y, sym, pairs=(), size=22):
    s.text(x, y + size * 0.35, sym, size, weight="bold")
    off = {"t": (0, -20), "b": (0, 22), "l": (-22, 0), "r": (22, 0)}
    for p in pairs:
        dx, dy = off[p]
        if p in "tb":
            s.circle(x + dx - 5, y + dy, 2.6, fill=INK, stroke="none"); s.circle(x + dx + 5, y + dy, 2.6, fill=INK, stroke="none")
        else:
            s.circle(x + dx, y + dy - 5, 2.6, fill=INK, stroke="none"); s.circle(x + dx, y + dy + 5, 2.6, fill=INK, stroke="none")

def bond(s, x1, y1, x2, y2, n=1):
    dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy); ux, uy = dx / L, dy / L; px, py = -uy, ux
    for k in range(n):
        o = (k - (n - 1) / 2) * 6
        s.line(x1 + ux * 16 + px * o, y1 + uy * 16 + py * o, x2 - ux * 16 + px * o, y2 - uy * 16 + py * o, sw=2.2)

s = SVG(940, 410, "Lewis structures with bond pairs (lines) and lone pairs (dots)")
cells = []
def cap(x, y, t, note=""):
    s.text(x, y, t, 14, weight="bold"); s.text(x, y + 18, note, 11, fill=GREY)
# H2
atom(s, 60, 90, "H"); atom(s, 120, 90, "H"); bond(s, 60, 90, 120, 90); cap(90, 170, "H₂", "1 bond pair")
# Cl2
atom(s, 220, 90, "Cl", "tbl"); atom(s, 300, 90, "Cl", "tbr"); bond(s, 225, 90, 295, 90); cap(260, 170, "Cl₂", "1 bond pair, 6 lone pairs")
# O2
atom(s, 420, 90, "O", "tl"); atom(s, 490, 90, "O", "tr"); bond(s, 420, 90, 490, 90, 2); cap(455, 170, "O₂", "double bond, 4 lone pairs")
# N2
atom(s, 610, 90, "N", "l"); atom(s, 680, 90, "N", "r"); bond(s, 610, 90, 680, 90, 3); cap(645, 170, "N₂", "triple bond, 2 lone pairs")
# CO2
atom(s, 770, 90, "O", "tb"); atom(s, 830, 90, "C"); atom(s, 890 - 0, 90, "O", "tb"); bond(s, 770, 90, 830, 90, 2); bond(s, 830, 90, 890, 90, 2)
cap(830, 170, "CO₂", "two double bonds")
# H2O
atom(s, 120, 290, "O", "tl"); atom(s, 70, 340, "H"); atom(s, 170, 340, "H"); bond(s, 120, 290, 70, 340); bond(s, 120, 290, 170, 340)
cap(120, 380, "H₂O", "2 bond pairs, 2 lone pairs (angular)")
# NH3
atom(s, 360, 270, "N", "t"); atom(s, 300, 330, "H"); atom(s, 360, 345, "H"); atom(s, 420, 330, "H")
bond(s, 360, 270, 300, 330); bond(s, 360, 270, 360, 345); bond(s, 360, 270, 420, 330)
cap(360, 380, "NH₃", "3 bond pairs, 1 lone pair")
# CH4
atom(s, 590, 290, "C"); atom(s, 590, 230, "H"); atom(s, 590, 350, "H"); atom(s, 530, 290, "H"); atom(s, 650, 290, "H")
for (x, y) in ((590, 230), (590, 350), (530, 290), (650, 290)): bond(s, 590, 290, x, y)
cap(720, 380, "", "")
s.text(590, 380, "CH₄", 14, weight="bold"); s.text(590, 398, "4 bond pairs, no lone pair", 11, fill=GREY)
# HCl
atom(s, 780, 290, "H"); atom(s, 850, 290, "Cl", "tbr"); bond(s, 780, 290, 845, 290)
s.text(815, 380, "HCl", 14, weight="bold"); s.text(815, 398, "1 bond pair, 3 lone pairs", 11, fill=GREY)
s.text(450, 22, "line ( — ) = bond pair (2 shared electrons);  ••  = lone (non-bonding) pair", 13)
s.save("img_g10_c10_lewis_structures_en")

# CaO formation
s = SVG(860, 330, "Formation of calcium oxide by transfer of two electrons")
def shells(cx, cy, counts, label, mark, col, extra=None):
    r0 = 18
    s.circle(cx, cy, r0, fill=col, stroke=INK, sw=1.5); s.text(cx, cy + 5, label, 12, weight="bold")
    for i, n in enumerate(counts):
        r = r0 + 14 + i * 14
        s.circle(cx, cy, r, fill="none", stroke=GREY, sw=1)
        for k in range(n):
            a = -math.pi / 2 + k * 2 * math.pi / max(n, 1)
            x, y = cx + r * math.cos(a), cy + r * math.sin(a)
            if mark == "dot": s.circle(x, y, 3, fill=INK, stroke="none")
            else: s.text(x, y + 4, "×", 13, fill=RED, weight="bold")
    if extra:
        r = r0 + 14 + (len(counts) - 1) * 14
        for k in extra:
            a = -math.pi / 2 + k * 2 * math.pi / 8
            s.circle(cx + r * math.cos(a), cy + r * math.sin(a), 3.2, fill=INK, stroke="none")
shells(130, 110, [2, 8, 8, 2], "Ca", "dot", "#fde68a"); s.text(130, 215, "Ca atom 2, 8, 8, 2", 12)
shells(400, 110, [2, 6], "O", "cross", "#bbf7d0"); s.text(400, 215, "O atom 2, 6", 12)
s.path("M175,50 C250,10 330,20 380,55", stroke=RED, sw=2, arrow=True); s.text(270, 22, "2 electrons move from Ca to O", 12, fill=RED)
s.arrow(500, 110, 560, 110, INK)
shells(640, 110, [2, 8, 8], "Ca²⁺", "dot", "#fde68a"); s.text(640, 215, "Ca²⁺ ion 2, 8, 8", 12)
shells(790, 110, [2, 6], "O²⁻", "cross", "#bbf7d0", extra=(1, 5)); s.text(790, 215, "O²⁻ ion 2, 8", 12)
s.text(715, 250, "oppositely charged ions attract: ionic bond", 13, fill=GREEN, weight="bold")
s.text(430, 300, "Ca → Ca²⁺ + 2e⁻  ;  O + 2e⁻ → O²⁻  ;  Ca²⁺ + O²⁻ → CaO (ionic lattice)", 14)
s.text(430, 322, "• = calcium electrons ;  × = oxygen electrons", 11, fill=GREY)
s.save("img_g10_c10_cao_formation_en")
