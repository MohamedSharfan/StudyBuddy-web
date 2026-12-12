from svglib import *
# Bicycle example: displacement-time graph (forward, rest, return)
s = SVG(560, 340, "Displacement-time graph of a child riding a bicycle")
P = graph(s, 60, 280, 450, 220, 10, 10, 1, 2, "time t / s", "displacement s / m")
plot(s, P, [(0,0),(1,2),(2,4),(3,6),(4,8),(5,8),(6,8),(7,8),(8,8),(9,4),(10,0)], dots=True)
s.text(*[a for a in P(2, 6.4)], "moving forward\n2 m s⁻¹", 12, fill=BLUE)
s.text(P(6,9.2)[0], P(6,9.2)[1], "at rest (s constant)", 12, fill=BLUE)
s.text(P(9.4,6.2)[0]+8, P(9.4,6.2)[1], "returning\n−4 m s⁻¹", 12, fill=BLUE, anchor="start")
s.save("img_g10_c02_bicycle_st_en")

# Example 2 of section 2.4: accelerate 4 s to 12, constant 4 s, decelerate 2 s
s = SVG(560, 340, "Velocity-time graph: accelerate, constant velocity, decelerate")
P = graph(s, 60, 280, 450, 220, 10, 14, 1, 2, "time t / s", "velocity v / m s⁻¹")
plot(s, P, [(0,0),(4,12),(8,12),(10,0)], fill="#dbeafe")
for x in (4, 8):
    s.line(P(x,0)[0], P(x,0)[1], P(x,12)[0], P(x,12)[1], stroke=GREY, sw=1, dash="4 3")
s.text(P(2.7,3.5)[0], P(2.7,3.5)[1], "½ × 4 × 12\n= 24 m", 12, fill=BLUE)
s.text(P(6,5)[0], P(6,5)[1], "12 × 4\n= 48 m", 12, fill=BLUE)
s.text(P(8.7,3.5)[0], P(8.7,3.5)[1], "½ × 2 × 12\n= 12 m", 12, fill=BLUE)
s.text(280, 330, "total area = 24 + 48 + 12 = 84 m = displacement", 13, fill=BLUE, weight="bold")
s.save("img_g10_c02_vt_three_stage_en")

# Fig 2.2 style, drawn to scale (0.6 px per m): 100 m N, 400 m E, 200 m N -> displacement 500 m
s = SVG(520, 330, "Path from home to school: distance and displacement")
k=0.6; A=(110,250); B=(A[0],A[1]-100*k); C=(B[0]+400*k,B[1]); D=(C[0],C[1]-200*k)
s.poly([A,B,C,D], stroke=INK, sw=3, closed=False)
s.arrow(A[0],A[1],A[0],A[1]-35); s.arrow(B[0],B[1],B[0]+130,B[1]); s.arrow(C[0],C[1],C[0],C[1]-70)
s.line(A[0],A[1],D[0],D[1], stroke=BLUE, sw=3, dash="8 5", arrow=True)
s.text(A[0]-8, A[1]-28, "100 m", 13, anchor="end"); s.text((B[0]+C[0])/2, B[1]-10, "400 m", 13); s.text(C[0]+10, (C[1]+D[1])/2, "200 m", 13, anchor="start")
s.text(A[0], A[1]+22, "home (A)", 13, weight="bold"); s.text(D[0]+10, D[1]-6, "school (D)", 13, weight="bold", anchor="start")
s.text(260, 245, "displacement = 500 m along AD", 13, fill=BLUE, weight="bold", anchor="start")
s.text(260, 300, "distance = 100 + 400 + 200 = 700 m", 13, anchor="middle")
s.text(470, 30, "N ↑", 13, weight="bold")
s.save("img_g10_c02_home_school_en")
