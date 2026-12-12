from svglib import *

WOOD = "#d6b48a"

# Fig 11.1/11.2 redraw: door seen from above, hinges on the left, A nearest the hinges
s = SVG(760, 260, "Opening a door: view from above")
s.rect(40, 70, 30, 40, fill="#9ca3af", stroke=INK)
s.circle(78, 90, 8, fill=INK, stroke=INK)
s.text(78, 60, "hinge (axis of rotation)", 12, fill=GREY, anchor="start")
s.rect(86, 84, 400, 12, fill="#fde68a", stroke=INK)
s.text(470, 75, "door", 12, fill=BROWN)
for n, x in (("A", 160), ("B", 240), ("C", 320), ("D", 400)):
    s.circle(x, 90, 5, fill=INK, stroke=INK); s.text(x, 78, n, 14, weight="bold")
s.arrow(160, 100, 160, 190, RED); s.text(172, 180, "large force", 12, fill=RED, anchor="start")
s.arrow(400, 100, 400, 140, GREEN); s.text(412, 135, "small force", 12, fill=GREEN, anchor="start")
s.line(78, 215, 160, 215, stroke=RED, sw=1.5, arrow=True); s.line(160, 215, 78, 215, stroke=RED, sw=1.5, arrow=True)
s.text(119, 235, "short distance", 11, fill=RED)
s.line(78, 245, 400, 245, stroke=GREEN, sw=1.5, arrow=True); s.line(400, 245, 78, 245, stroke=GREEN, sw=1.5, arrow=True)
s.text(300, 238, "long distance", 11, fill=GREEN)
s.text(630, 90, "Pull at right angles to the door.", 12)
s.text(630, 130, "Force × distance is about", 13, weight="bold")
s.text(630, 148, "the same at every point.", 13, weight="bold")
s.text(630, 185, "Farther from the hinges", 12, fill=GREEN)
s.text(630, 201, "→ smaller force needed", 12, fill=GREEN)
s.save("img_g10_c11_door_moment_en")

# moment definition redraw
s = SVG(640, 260, "Moment of a force about a pivot")
s.rect(60, 120, 500, 14, fill=WOOD, stroke=BROWN)
s.poly([(140, 134), (126, 160), (154, 160)], fill="#e5e7eb")
s.circle(140, 127, 4, fill=INK, stroke=INK)
s.text(140, 180, "pivot O", 13)
s.arrow(460, 30, 460, 118, RED); s.text(476, 90, "F", 16, fill=RED, weight="bold", anchor="start")
s.line(140, 60, 458, 60, stroke=BLUE, sw=1.5, dash="5 4", arrow=True)
s.line(460, 60, 142, 60, stroke=BLUE, sw=1.5, dash="5 4", arrow=True)
s.text(290, 50, "d (perpendicular distance from O to the line of F)", 12, fill=BLUE)
s.path("M 108 116 A 34 34 0 0 1 172 112", stroke=GREEN, sw=2, arrow=True)
s.text(200, 180, "the rod turns clockwise about O", 12, fill=GREEN, anchor="start")
s.text(320, 240, "Moment = F × d   (unit: N m)", 16, weight="bold")
s.save("img_g10_c11_moment_definition_en")

# Activities 2 and 3: stick screwed to a table at O
s = SVG(900, 300, "Stick clamped at O with a Newton balance pulled at right angles")
def stick(ox, oy):
    s.rect(ox - 15, oy - 9, 330, 18, fill=WOOD, stroke=BROWN)
    s.circle(ox, oy, 7, fill="#9ca3af", stroke=INK); s.text(ox, oy + 48, "O (screw)", 11)
    for i, n in enumerate("ABCD"):
        x = ox + 75 * (i + 1)
        s.circle(x, oy, 4, fill="white", stroke=BROWN, sw=1.5); s.text(x, oy - 15, n, 12, weight="bold")
    for i in range(4):
        x0 = ox + 75 * i; s.text(x0 + 37, oy + 30, "15 cm", 10, fill=GREY)
s.text(225, 30, "Activity 2: same distance, tighter screw", 14, weight="bold")
stick(50, 120)
s.line(350, 120, 350, 190, stroke=BROWN, sw=1.5)
s.rect(340, 190, 20, 50, fill="#f1f5f9", stroke=INK, sw=1.5, rx=3); s.arrow(350, 240, 350, 285, RED)
s.text(250, 270, "pull at D,\nat right angles", 12, fill=RED)
s.text(225, 55, "tighter screw → larger force needed (2 N, 5 N, 9 N)", 12, fill=GREEN)
s.text(675, 30, "Activity 3: same force, tighter screw", 14, weight="bold")
stick(500, 120)
s.line(620, 120, 620, 190, stroke=BROWN, sw=1.5)
s.rect(610, 190, 20, 50, fill="#f1f5f9", stroke=INK, sw=1.5, rx=3); s.arrow(620, 240, 620, 285, RED)
s.arrow(640, 215, 760, 215, BLUE); s.text(770, 219, "slide the loop\noutwards", 12, fill=BLUE, anchor="start")
s.text(675, 55, "force kept at 1.5 N → distance must grow (15, 32, 55 cm)", 12, fill=GREEN)
s.save("img_g10_c11_stick_activity_en")

# Fig 11.6 clockwise and anticlockwise moments
s = SVG(640, 240, "Clockwise and anticlockwise moments about O")
s.rect(60, 120, 520, 14, fill=WOOD, stroke=BROWN)
s.poly([(300, 134), (286, 160), (314, 160)], fill="#e5e7eb"); s.circle(300, 127, 4, fill=INK, stroke=INK)
s.text(300, 180, "O", 14, weight="bold")
s.arrow(500, 40, 500, 118, RED); s.text(515, 55, "F₁", 15, fill=RED, weight="bold", anchor="start")
s.arrow(120, 40, 120, 118, BLUE); s.text(105, 55, "F₂", 15, fill=BLUE, weight="bold", anchor="end")
s.line(300, 100, 500, 100, stroke=RED, sw=1.5, arrow=True); s.line(500, 100, 300, 100, stroke=RED, sw=1.5, arrow=True)
s.text(400, 93, "d₁", 13, fill=RED)
s.line(300, 100, 120, 100, stroke=BLUE, sw=1.5, arrow=True); s.line(120, 100, 300, 100, stroke=BLUE, sw=1.5, arrow=True)
s.text(210, 93, "d₂", 13, fill=BLUE)
s.text(470, 200, "clockwise moment = F₁ × d₁", 13, fill=RED)
s.text(170, 200, "anticlockwise moment = F₂ × d₂", 13, fill=BLUE)
s.text(320, 228, "No turning when F₁ × d₁ = F₂ × d₂", 14, weight="bold", fill=GREEN)
s.save("img_g10_c11_clockwise_anticlockwise_en")

# Miscellaneous exercise 2: 8 m beam
s = SVG(700, 250, "Beam with three forces; moments about A, B and C")
X0, SC, Y = 110, 60, 120
s.rect(X0, Y, 8 * SC, 12, fill=WOOD, stroke=BROWN)
for n, m in (("A", 0), ("B", 4), ("C", 8)):
    x = X0 + m * SC; s.line(x, Y + 12, x, 205, stroke=GREY, sw=1, dash="4 4")
    s.text(x + (-10 if n == "A" else 10), Y - 6, n, 14, weight="bold", anchor="end" if n == "A" else "start")
s.arrow(X0 + 2 * SC, Y - 60, X0 + 2 * SC, Y - 2, RED); s.text(X0 + 2 * SC, Y - 66, "10 N", 13, fill=RED)
s.arrow(X0 + 6 * SC, Y - 60, X0 + 6 * SC, Y - 2, RED); s.text(X0 + 6 * SC, Y - 66, "10 N", 13, fill=RED)
s.arrow(X0 + 4 * SC, Y + 75, X0 + 4 * SC, Y + 14, BLUE); s.text(X0 + 4 * SC + 8, Y + 80, "20 N", 13, fill=BLUE, anchor="start")
for k in range(4):
    a, b = X0 + 2 * k * SC, X0 + 2 * (k + 1) * SC
    s.line(a, 215, b, 215, stroke=INK, sw=1.2, arrow=True); s.line(b, 215, a, 215, stroke=INK, sw=1.2, arrow=True)
    s.text((a + b) / 2, 235, "2 m", 12)
s.save("img_g10_c11_beam_moments_en")
