from svglib import *

# 1. Plant mineral deficiency symptoms (textbook Table 1.6 / Figure 1.5)
s = SVG(760, 330, "Mineral deficiency symptoms in plant leaves")
def leaf(cx, cy, fill, vein="#166534", spots=None, tip=None, thick=False, rim=None):
    sw = 4 if thick else 2
    s.path(f"M{cx},{cy-80} C{cx+55},{cy-50} {cx+50},{cy+40} {cx},{cy+75} C{cx-50},{cy+40} {cx-55},{cy-50} {cx},{cy-80} Z", fill=fill, stroke="#14532d", sw=sw)
    if tip:
        s.path(f"M{cx},{cy-80} C{cx+18},{cy-70} {cx+22},{cy-58} {cx+20},{cy-50} L{cx-20},{cy-50} C{cx-22},{cy-58} {cx-18},{cy-70} {cx},{cy-80} Z", fill=tip, stroke="none")
    s.line(cx, cy - 75, cx, cy + 90, stroke=vein, sw=2)
    for k in range(-2, 3):
        yy = cy + k * 25
        s.line(cx, yy, cx + 30, yy - 18, stroke=vein, sw=1.3); s.line(cx, yy, cx - 30, yy - 18, stroke=vein, sw=1.3)
    for (dx, dy, c) in (spots or []):
        s.circle(cx + dx, cy + dy, 7, fill=c, stroke="none")
cols = [(70, "#4ade80", None, None, False, "Healthy leaf", "dark green"),
        (190, "#fde047", None, None, False, "Nitrogen (N)", "chlorosis (yellowing)\nof MATURE leaves"),
        (310, "#4ade80", [(-15, -10, "#a21caf"), (14, 20, "#be123c"), (-10, 35, "#7e22ce"), (18, -25, "#be123c")], None, False, "Phosphorus (P)", "red and purple\npatches"),
        (430, "#4ade80", [(-18, 0, "#ca8a04"), (16, 25, "#a16207"), (12, -20, "#eab308"), (-12, 40, "#a16207")], None, False, "Potassium (K)", "yellow or brown\npatches"),
        (550, "#4ade80", None, "#78350f", False, "Calcium (Ca)", "tissues die at\nthe leaf tips"),
        (670, "#22c55e", None, None, True, "Zinc (Zn)", "extra thickness;\ndead tissues")]
for cx, fill, spots, tip, thick, name, sym in cols:
    leaf(cx, 120, fill, spots=spots, tip=tip, thick=thick)
    s.text(cx, 232, name, 14, weight="bold")
    s.text(cx, 252, sym, 12, fill=GREY)
s.text(380, 315, "Iron (Fe) deficiency: chlorosis in YOUNG (tender) leaves  ·  Sulphur (S): chlorosis in veins and between veins", 12, fill=BROWN)
s.save("img_g10_c01_plant_deficiency_textbook_en")

# 2. Testing food for water: crucible heated, glass sheet held above, cobalt chloride / copper sulphate test
s = SVG(860, 330, "Testing a food sample for water")
burner(s, 170, 300)
# tripod + pipe clay triangle
s.line(120, 200, 105, 300, sw=3); s.line(220, 200, 235, 300, sw=3); s.line(110, 200, 230, 200, sw=3)
s.path("M135,160 L205,160 L195,200 L145,200 Z", fill="#f3f4f6")
s.path("M140,168 L200,168 L196,186 L144,186 Z", fill="#a16207", stroke="none")
s.rect(110, 95, 120, 8, fill="#dbeafe", stroke=BLUE, sw=1.5)
for x in (135, 160, 185, 210):
    s.ellipse(x, 107, 3, 4, fill=BLUE, stroke="none")
s.path("M168,150 C160,135 176,125 168,112", stroke=GREY, sw=1.5, dash="4 3")
s.label(230, 99, 300, 70, "glass sheet held above the crucible")
s.label(205, 107, 300, 100, "liquid drops form on the cool glass")
s.label(200, 175, 300, 150, "crucible with dried, crushed food\n(meat, egg shell or leaves)")
s.label(230, 200, 300, 215, "tripod and pipe-clay triangle")
s.label(185, 240, 300, 255, "heat")
X=230
s.text(520+X, 30, "Test the liquid", 14, weight="bold")
s.rect(450+X, 45, 60, 30, fill="#3b82f6"); s.arrow(515+X, 60, 545+X, 60); s.rect(550+X, 45, 60, 30, fill="#f9a8d4")
s.text(530+X, 95, "anhydrous cobalt chloride:\nblue → pink", 12)
s.rect(450+X, 130, 60, 30, fill="#ffffff"); s.arrow(515+X, 145, 545+X, 145); s.rect(550+X, 130, 60, 30, fill="#60a5fa")
s.text(530+X, 180, "anhydrous copper sulphate:\nwhite → blue", 12)
s.text(530+X, 225, "Either change shows\nthe liquid is WATER", 13, fill=GREEN, weight="bold")
s.save("img_g10_c01_water_crucible_en")

# 3. Properties of water: ice floats, insulating the water below
s = SVG(520, 300, "Ice floats on water")
s.rect(60, 40, 400, 220, fill="#dbeafe", stroke=INK)
s.rect(60, 40, 400, 40, fill="#f0f9ff", stroke=BLUE, sw=1.5)
s.text(260, 66, "ice (less dense, 0 °C) forms at the TOP", 13, fill=BLUE, weight="bold")
s.text(260, 120, "liquid water below stays above 0 °C", 13)
s.text(260, 140, "(about 4 °C at the bottom)", 12, fill=GREY)
for fx, fy in ((150, 190), (330, 210), (240, 225)):
    s.path(f"M{fx},{fy} c15,-12 35,-12 45,0 c-10,12 -30,12 -45,0 z M{fx},{fy} l-12,-8 l0,16 z", fill="#f59e0b", stroke=BROWN, sw=1)
s.text(260, 285, "Fish and plants survive under the ice layer", 13, fill=GREEN)
s.save("img_g10_c01_ice_floats_en")
