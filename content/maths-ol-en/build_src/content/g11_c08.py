from dsl import *

CH = chapter(
intro_f="If two shapes stand on the same base and fit between the same pair of parallel lines, they have the same height. This simple idea gives powerful theorems about equal areas.",
intro_s="Apply the theorems on areas of parallelograms and triangles on the same base and between the same parallel lines, and use them in proofs and calculations.",
pre="Area of a parallelogram = base × perpendicular height. Area of a triangle = ½ × base × perpendicular height. The distance between two parallel lines is the same everywhere.",
concepts=[
concept("Parallelograms on the same base and between the same parallels",
  f="Two parallelograms with the same base and between the same two parallel lines have the same height, so they have equal areas — even if they look different.",
  rule="Theorem: Parallelograms on the same base and between the same parallel lines are equal in area.",
  ex=ex("Parallelograms ABCD and ABEF stand on base AB = 8 cm and lie between the parallel lines AB and DE. The area of ABCD is 48 cm². Find the area of ABEF and the distance between the parallel lines.", [
      ("Same base, same parallels → area ABEF = 48 cm².", "Apply the theorem."),
      ("Height = area ÷ base = 48 ÷ 8 = 6 cm.", None)], "48 cm²; 6 cm", check="48/8==6"),
  s="Equal bases on the same line (not only the same base) also give equal areas between the same parallels.",
  mistake="Measuring the slanted side as the height. The height is the perpendicular distance between the parallel lines.",
  tf=tr("A parallelogram has base 9 cm and lies between parallel lines 4 cm apart. Find its area.", "36 cm²", check="9*4==36"),
  ts=tr("Two parallelograms lie between the same parallels. One has base 6 cm and area 42 cm². The other has base 10 cm. Find its area.", "70 cm²", "Height = 7 cm.", check="10*(42/6)==70"),
  diagram="parallelogram_basic"),
concept("Triangles and parallelograms between the same parallels",
  f="A triangle on the same base as a parallelogram and between the same parallels has half the parallelogram's area.",
  rule="Theorem: If a triangle and a parallelogram are on the same base and between the same parallels, the area of the triangle is half the area of the parallelogram.  Triangles on the same base and between the same parallels are equal in area.",
  ex=ex("Parallelogram PQRS has area 60 cm². T is any point on SR. Find the area of triangle PQT.", [
      ("Triangle PQT and parallelogram PQRS share base PQ.", None),
      ("T lies on SR, which is parallel to PQ — same parallels.", "So they have the same height."),
      ("Area PQT = ½ × 60 = 30 cm².", None)], "30 cm²", check="60/2==30"),
  s="Converse: triangles of equal area on the same base and on the same side of it lie between the same parallels. Use this to prove two lines are parallel.",
  sx=ex("In trapezium ABCD, AB ∥ DC. The diagonals meet at O. Show that triangle AOD and triangle BOC have equal areas.", ["△ABD and △ABC: same base AB, between AB ∥ DC → equal areas", "Subtract the common triangle AOB from both", "△AOD = △BOC"], "Area AOD = Area BOC"),
  exam="State the theorem fully in words (same base, between the same parallels) to earn the reason mark.",
  tf=tr("A triangle and a parallelogram are on the same base and between the same parallels. The triangle has area 18 cm². Find the parallelogram's area.", "36 cm²", check="18*2==36"),
  ts=tr("ABCD is a parallelogram of area 80 cm². E is the midpoint of AB. Find the area of triangle ECD.", "40 cm²", "Triangle ECD and ABCD share base DC, between AB ∥ DC.", check="80/2==40")),
],
cards=[
 ("Parallelograms on the same base and between the same parallels are...?", "Equal in area.", "b"),
 ("Triangles on the same base and between the same parallels are...?", "Equal in area.", "b"),
 ("Triangle and parallelogram on the same base, same parallels?", "The triangle is half the parallelogram.", "b"),
 ("What is the height between parallel lines?", "The perpendicular distance between them.", "f"),
 ("Area of a parallelogram?", "Base × perpendicular height.", "f"),
 ("How can equal-area triangles prove lines parallel?", "Equal-area triangles on the same base, same side, lie between the same parallels.", "s"),
],
quiz=[
 q("mcq","E","b","Two parallelograms are on the same base and between the same parallels. Their areas are","equal",opts=["in the ratio 1 : 2","different","always 100 cm²"],exp="Same base and same height."),
 q("numeric","E","f","A parallelogram has area 50 cm². A triangle on the same base and between the same parallels has area (cm²)","25",check="50/2==25",exp="Half.",accept=["25","25 cm²"]),
 q("mcq","I","b","Triangles ABC and ABD are on base AB and between the same parallels. Area ABC = 24 cm². Area ABD =","24 cm²",opts=["12 cm²","48 cm²","36 cm²"],exp="Equal areas."),
 q("mcq","I","s","Parallelogram ABCD has AB = 12 cm and area 96 cm². The perpendicular distance between AB and DC is","8 cm",opts=["4 cm","6 cm","12 cm"],exp="96 ÷ 12.",check="96/12==8"),
 q("short_answer","A","s","ABCD is a parallelogram. X is a point on AD. Show that area △XBC = ½ area ABCD, and find it if AB = 7 cm and the distance between AD and BC is 6 cm with BC = 10 cm.","30 cm²",steps=["△XBC and ABCD share base BC, between AD ∥ BC","Area ABCD = 10 × 6 = 60","△XBC = 30 cm²"],exp="Use base BC with the matching height.",check="10*6/2==30"),
 q("true_false","A","b","True or false: in trapezium ABCD with AB ∥ DC, triangles ADC and BDC have equal areas.","True",exp="Same base DC, between AB ∥ DC."),
],
formulas=[
 fm("Parallelograms between parallels","Same base & same parallels ⇒ equal areas",kind="theorem",example="Both 48 cm² on base 8 cm",check="8*6==48"),
 fm("Triangle and parallelogram","Area of triangle = ½ area of parallelogram (same base, same parallels)",kind="theorem",example="Parallelogram 60 cm² → triangle 30 cm²",check="60/2==30"),
 fm("Triangles between parallels","Same base & same parallels ⇒ equal areas",kind="theorem"),
],
)
