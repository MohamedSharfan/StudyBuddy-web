from dsl import *

CH = chapter(
intro_f="An inequality like y > 2x + 1 describes a whole region of the graph, not just a line. You will shade regions on a Cartesian plane and find where several inequalities are true together.",
intro_s="Represent linear inequalities in two variables as regions on the Cartesian plane, and find the region satisfying a set of inequalities, including integer points in that region.",
pre="Drawing y = mx + c: gradient m, y-intercept c. Solving 2x + 3 < 9 gives x < 3.",
concepts=[
concept("Inequalities in one variable (revision)",
  f="Solve an inequality like an equation, but if you multiply or divide by a negative number, turn the sign around.",
  rule="If −2x > 6 then x < −3 (divide by −2 and reverse the sign).",
  ex=ex("Solve 3 − 2x ≤ 11 and find the smallest integer value of x.", [
      ("−2x ≤ 8.", "Subtract 3 from both sides."),
      ("x ≥ −4.", "Divide by −2 and reverse the sign."),
      ("Smallest integer: −4.", None)], "x ≥ −4; −4", check="3-2*(-4)<=11 and not (3-2*(-5)<=11)"),
  s="Double inequalities: −1 < 2x + 1 ≤ 7 → −1 < x ≤ 3; integer solutions 0, 1, 2, 3.",
  mistake="Forgetting to reverse the sign when dividing by a negative number.",
  tf=tr("Solve 2x + 5 > 13.", "x > 4", check="2*5+5>13 and not 2*4+5>13"),
  ts=tr("Find the integer values of x satisfying −3 ≤ 2x − 1 < 5.", "−1, 0, 1, 2", check="[x for x in range(-5,6) if -3<=2*x-1<5]==[-1,0,1,2]"),
  diagram="number_line_x_ge_1"),
concept("Regions on the Cartesian plane",
  f="Draw the boundary line. Use a solid line for ≤ or ≥, a dashed line for < or >. Test a point such as (0, 0) to decide which side to shade.",
  rule="y > mx + c: region above the line.  y < mx + c: region below.  x > a: right of the vertical line x = a.",
  ex=ex("Describe the region y ≥ x + 1.", [
      ("Draw y = x + 1 as a solid line.", "≥ includes the line."),
      ("Test (0, 0): 0 ≥ 1 is false.", "So (0, 0) is not in the region."),
      ("Shade the side not containing (0, 0) — above the line.", None)], "Above the line y = x + 1, line included", check="not (0>=0+1) and 3>=1+1"),
  s="For a set of inequalities, the required region satisfies all of them; mark it clearly and list any integer points if asked.",
  sx=ex("Find the integer points (x, y) satisfying x ≥ 0, y ≥ 0 and x + y ≤ 2.", ["List systematically", "(0,0),(1,0),(2,0),(0,1),(1,1),(0,2)"], "6 points", check="len([(x,y) for x in range(0,3) for y in range(0,3) if x+y<=2])==6"),
  exam="Label each boundary line with its equation, and indicate the required region clearly (for example by shading or writing R).",
  tf=tr("Is the point (2, 1) in the region y < x?", "Yes: 1 < 2.", check="1<2"),
  ts=tr("How many integer points satisfy x > 0, y > 0 and x + y < 4?", "3", "(1,1), (1,2), (2,1).", check="len([(x,y) for x in range(1,4) for y in range(1,4) if x+y<4])==3")),
],
cards=[
 ("What happens to the inequality sign when dividing by a negative number?", "It reverses.", "b"),
 ("Line style for < or >?", "Dashed (broken).", "b"),
 ("Line style for ≤ or ≥?", "Solid.", "b"),
 ("Which point is easy to test for a region?", "(0, 0), if it is not on the line.", "f"),
 ("Region y > 2?", "Above the horizontal line y = 2.", "f"),
 ("Region for a set of inequalities?", "Where all the inequalities are true together.", "s"),
],
quiz=[
 q("mcq","E","b","Solve x + 4 < 9.","x < 5",opts=["x > 5","x < 13","x = 5"],exp="Subtract 4.",check="4+4<9"),
 q("mcq","E","f","The boundary line for y ≤ 3x is drawn","solid",opts=["dashed","not drawn","vertical"],exp="≤ includes the line."),
 q("mcq","I","b","Solve −3x ≥ 12.","x ≤ −4",opts=["x ≥ −4","x ≤ 4","x ≥ 4"],exp="Divide by −3 and reverse.",check="-3*-4>=12 and not -3*-3>=12"),
 q("mcq","I","b","Which point lies in the region y > x + 2?","(0, 3)",opts=["(0, 0)","(2, 3)","(1, 3)"],exp="3 > 2.",check="3>0+2 and not 3>2+2"),
 q("mcq","I","s","The integer values of x satisfying 1 < 3x − 2 ≤ 10 are","2, 3, 4",opts=["1, 2, 3, 4","2, 3","1, 2, 3"],exp="1 < x ≤ 4.",check="[x for x in range(-3,8) if 1<3*x-2<=10]==[2,3,4]"),
 q("short_answer","A","s","Find the number of integer points (x, y) with x ≥ 1, y ≥ 1, and x + 2y ≤ 6.","6",steps=["y = 1: x ≤ 4 → x = 1, 2, 3, 4 (4 points)","y = 2: x ≤ 2 → x = 1, 2 (2 points)","y = 3: x ≤ 0 → no points","Total = 4 + 2 = 6"],exp="List by rows.",check="len([(x,y) for x in range(1,7) for y in range(1,4) if x+2*y<=6])==6"),
],
formulas=[
 fm("Reversing the sign","Multiply or divide by a negative ⇒ reverse the inequality",kind="rule",example="−2x > 6 ⇒ x < −3",check="-2*-4>6"),
 fm("Boundary lines","< or > → dashed line;  ≤ or ≥ → solid line",kind="rule"),
 fm("Test point method","Substitute a point (often (0, 0)); if true, shade that side",kind="method",example="y ≥ x + 1: (0, 0) gives 0 ≥ 1, false",check="not (0>=1)"),
],
)
