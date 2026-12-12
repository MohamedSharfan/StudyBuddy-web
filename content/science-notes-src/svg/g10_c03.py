from svglib import *
# Long-form periodic table coloured as metal / non-metal / metalloid / noble gas (textbook Fig 3.11)
syms = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac".split()
nonmetal = {"H","C","N","O","F","P","S","Cl","Se","Br","I"}
noble = {"He","Ne","Ar","Kr","Xe","Rn"}
metalloid = {"B","Si","Ge","As","Sb","Te","Po","At"}
pos = {}
zs = [1,2] + list(range(3,11)) + list(range(11,19)) + list(range(19,37)) + list(range(37,55)) + [55,56,57] + list(range(72,87)) + [87,88,89]
layout = [(1,[1,18]),(2,[1,2]+list(range(13,19))),(3,[1,2]+list(range(13,19))),(4,list(range(1,19))),(5,list(range(1,19))),(6,list(range(1,19))),(7,[1,2,3])]
k = 0
for period, cols in layout:
    for g in cols:
        pos[zs[k]] = (period, g, syms[k]); k += 1
W, H = 40, 40; X0, Y0 = 70, 60
s = SVG(70 + 18*W + 210, 60 + 7*H + 80, "Modern periodic table: metals, non-metals and metalloids")
for zz, (p, g, sym) in pos.items():
    col = "#bfdbfe" if True else ""
    if sym in nonmetal: col = "#fdba74"
    elif sym in noble: col = "#d6a77a"
    elif sym in metalloid: col = "#86efac"
    x, y = X0 + (g-1)*W, Y0 + (p-1)*H
    s.rect(x, y, W-2, H-2, fill=col, stroke="#475569", sw=1, rx=3)
    s.text(x+4, y+11, str(zz), 8, anchor="start", fill="#334155")
    s.text(x+W/2-1, y+28, sym, 13, weight="bold")
for p in range(1, 8):
    s.text(X0-12, Y0+(p-1)*H+25, str(p), 12, anchor="end", fill=GREY)
s.text(X0-40, Y0+150, "Period", 12, fill=GREY)
for g, lab in [(1,"I"),(2,"II"),(13,"III"),(14,"IV"),(15,"V"),(16,"VI"),(17,"VII"),(18,"VIII/0")]:
    s.text(X0+(g-1)*W+W/2, Y0-10, lab, 12, weight="bold")
s.text(X0 + 6*W, Y0 + 50, "transition elements (Groups 3–12): all metals", 11, fill=GREY)
# staircase line
st = [(13,2),(13,3),(14,3),(14,4),(15,4),(15,5),(16,5),(16,6),(17,6),(17,7)]
pts = [(X0+(g-1)*W, Y0+(p-1)*H) for g, p in st]
s.poly([(X0+12*W, Y0+H)]+pts, stroke="#111827", sw=3, closed=False)
lx = X0 + 18*W + 20
for i,(c,t) in enumerate([("#bfdbfe","metal"),("#fdba74","non-metal"),("#86efac","metalloid"),("#d6a77a","noble gas (non-metal)")]):
    s.rect(lx, Y0+20+i*30, 22, 18, fill=c, stroke="#475569", sw=1); s.text(lx+30, Y0+34+i*30, t, 13, anchor="start")
s.text(lx, Y0+170, "Thick line: the 'staircase'.\nMetals are on the left,\nnon-metals on the right,\nmetalloids beside the steps.", 12, anchor="start")
s.text(X0 + 9*W, Y0 + 7*H + 30, "Lanthanides (57–71) and actinides (89–103) are usually shown in two rows below the table.", 12, fill=GREY)
s.save("img_g10_c03_periodic_table_long_en")

# Classification of matter chart
s = SVG(820, 360, "Classification of matter")
def box(x, y, w, t, fill="#eef2ff"):
    s.rect(x - w/2, y - 17, w, 34, fill=fill, stroke=INK, sw=1.5, rx=6); s.text(x, y + 5, t, 13, weight="bold")
box(410, 30, 120, "Matter", "#fde68a")
box(150, 100, 190, "By physical state"); box(560, 100, 230, "By chemical composition")
s.line(410, 47, 150, 83); s.line(410, 47, 560, 83)
for i, t in enumerate(["Solid", "Liquid", "Gas"]):
    x = 60 + i*90; box(x, 175, 78, t, "#e0f2fe"); s.line(150, 117, x, 158)
box(440, 175, 170, "Pure substances", "#dcfce7"); box(690, 175, 130, "Mixtures", "#fee2e2")
s.line(560, 117, 440, 158); s.line(560, 117, 690, 158)
box(375, 255, 110, "Elements", "#dcfce7"); box(505, 255, 120, "Compounds", "#dcfce7")
s.line(440, 192, 375, 238); s.line(440, 192, 505, 238)
box(630, 255, 125, "Homogeneous", "#fee2e2"); box(760, 255, 115, "Heterogeneous", "#fee2e2")
s.line(690, 192, 630, 238); s.line(690, 192, 760, 238)
s.text(375, 295, "Fe, Cu, O₂, N₂", 12, fill=GREY); s.text(505, 295, "H₂O, CO₂", 12, fill=GREY)
s.text(630, 295, "salt solution,\nsugar solution", 12, fill=GREY); s.text(760, 295, "lime + water,\nrice + sand", 12, fill=GREY)
s.save("img_g10_c03_matter_classification_en")
