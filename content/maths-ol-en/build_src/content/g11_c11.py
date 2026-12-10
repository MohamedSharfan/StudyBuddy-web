from dsl import *

CH = chapter(
intro_f="Join the midpoints of two sides of any triangle. The line you draw is always parallel to the third side and exactly half as long. That is the midpoint theorem.",
intro_s="State, apply and use the converse of the midpoint theorem in calculations and geometric proofs.",
pre="A midpoint divides a line segment into two equal parts. Parallel lines make equal corresponding and alternate angles.",
concepts=[
concept("The midpoint theorem",
  f="In triangle ABC, if P is the midpoint of AB and Q is the midpoint of AC, then PQ is parallel to BC and PQ = ½ BC.",
  rule="Theorem: The straight line joining the midpoints of two sides of a triangle is parallel to the third side and equal to half of it.",
  ex=ex("In triangle ABC, P and Q are the midpoints of AB and AC. BC = 14 cm. Find PQ.", [
      ("PQ joins the midpoints of AB and AC.", "So the midpoint theorem applies."),
      ("PQ = ½ × BC = ½ × 14 = 7 cm.", None)], "7 cm", check="14/2==7"),
  s="Joining all three midpoints divides a triangle into four congruent triangles; the inner triangle has perimeter half of the original.",
  sx=ex("The sides of a triangle are 10 cm, 12 cm and 16 cm. Find the perimeter of the triangle formed by joining the midpoints.", ["Sides are 5, 6, 8", "Perimeter = 19 cm"], "19 cm", check="(10+12+16)/2==19"),
  mistake="Applying the theorem when the points are not both midpoints.",
  tf=tr("P and Q are midpoints of XY and XZ in triangle XYZ, and PQ = 4.5 cm. Find YZ.", "9 cm", check="4.5*2==9"),
  ts=tr("In quadrilateral ABCD, P, Q, R, S are the midpoints of AB, BC, CD, DA. AC = 12 cm. Find PQ and SR.", "6 cm each", "Both are half of AC (use triangles ABC and ADC).", check="12/2==6"),
  diagram="midpoint_theorem"),
concept("The converse of the midpoint theorem",
  f="If a line through the midpoint of one side is drawn parallel to a second side, it cuts the third side at its midpoint.",
  rule="Converse: The straight line drawn through the midpoint of one side of a triangle parallel to another side bisects the third side.",
  ex=ex("In triangle ABC, M is the midpoint of AB. A line through M parallel to BC meets AC at N. AC = 18 cm. Find AN.", [
      ("By the converse, N is the midpoint of AC.", "The line is through a midpoint and parallel to a side."),
      ("AN = 18 ÷ 2 = 9 cm.", None)], "9 cm", check="18/2==9"),
  s="Proof tip: the quadrilateral formed by the midpoints of any quadrilateral's sides is a parallelogram (each pair of opposite sides is parallel to a diagonal).",
  exam="Name the triangle you are using and state 'by the midpoint theorem' or 'by the converse of the midpoint theorem' as the reason.",
  tf=tr("In triangle PQR, X is the midpoint of PQ and XY ∥ QR meets PR at Y. PY = 5 cm. Find PR.", "10 cm", check="5*2==10"),
  ts=tr("In triangle ABC, D is the midpoint of AB, DE ∥ BC meets AC at E, and BC = 11 cm. Find DE.", "5.5 cm", "E is the midpoint of AC (converse), then DE = ½ BC.", check="11/2==5.5")),
],
cards=[
 ("State the midpoint theorem.", "The line joining the midpoints of two sides of a triangle is parallel to the third side and half its length.", "b"),
 ("State the converse of the midpoint theorem.", "A line through the midpoint of one side, parallel to another side, bisects the third side.", "b"),
 ("If BC = 20 cm, the midpoint line PQ = ?", "10 cm", "f"),
 ("Midpoints of a quadrilateral's sides form what shape?", "A parallelogram.", "s"),
 ("Perimeter of the midpoint triangle compared with the original?", "Half.", "s"),
],
quiz=[
 q("mcq","E","b","P and Q are midpoints of AB and AC. BC = 16 cm. PQ =","8 cm",opts=["16 cm","32 cm","4 cm"],exp="Half of BC.",check="16/2==8"),
 q("mcq","E","f","The line joining the midpoints of two sides of a triangle is ___ to the third side.","parallel",opts=["perpendicular","equal","twice"],exp="Midpoint theorem."),
 q("numeric","I","b","The midpoint line of a triangle is 6.5 cm. Find the length of the third side (cm).","13",check="6.5*2==13",exp="Double.",accept=["13","13 cm"]),
 q("mcq","I","s","A triangle has sides 8 cm, 9 cm and 13 cm. The perimeter of the triangle joining the midpoints of its sides is","15 cm",opts=["30 cm","10 cm","60 cm"],exp="Half of 30.",check="(8+9+13)/2==15"),
 q("short_answer","A","s","ABCD is a quadrilateral with diagonals AC = 10 cm and BD = 14 cm. P, Q, R, S are the midpoints of AB, BC, CD, DA. Find the perimeter of PQRS.","24 cm",steps=["PQ = SR = ½ AC = 5","QR = PS = ½ BD = 7","Perimeter = 24 cm"],exp="Midpoint theorem in four triangles.",check="2*5+2*7==24"),
 q("true_false","A","b","True or false: a line through the midpoint of one side of a triangle, parallel to a second side, meets the third side at its midpoint.","True",exp="Converse of the midpoint theorem."),
],
formulas=[
 fm("Midpoint theorem","PQ ∥ BC and PQ = ½BC",kind="theorem",conditions="P, Q midpoints of AB, AC",example="BC = 14 cm → PQ = 7 cm",check="14/2==7"),
 fm("Converse of the midpoint theorem","Line through midpoint of AB, parallel to BC, bisects AC",kind="theorem"),
],
)
