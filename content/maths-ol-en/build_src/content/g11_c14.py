from dsl import *

CH = chapter(
intro_f="Equiangular triangles have the same three angles. They have the same shape but can be different sizes, so their sides are in the same ratio. This lets you find lengths you cannot measure directly.",
intro_s="Identify equiangular triangles, use the proportionality of corresponding sides, and apply the theorem that a line parallel to one side divides the other two sides proportionally.",
pre="The angles of a triangle add up to 180°. Corresponding angles on parallel lines are equal.",
concepts=[
concept("Equiangular triangles and proportional sides",
  f="If two triangles have equal angles, their matching sides are in the same ratio. Match the sides opposite equal angles.",
  life="The height of a tree can be found from its shadow by comparing it with a stick and the stick's shadow at the same time of day.",
  rule="If △ABC and △PQR are equiangular (∠A = ∠P, ∠B = ∠Q, ∠C = ∠R), then AB/PQ = BC/QR = AC/PR.",
  ex=ex("△ABC and △PQR are equiangular with ∠A = ∠P and ∠B = ∠Q. AB = 6 cm, BC = 8 cm, PQ = 9 cm. Find QR.", [
      ("Ratio PQ/AB = 9/6 = 1.5.", "PQ matches AB (between the equal angles A, B and P, Q)."),
      ("QR = 1.5 × BC = 1.5 × 8 = 12 cm.", None)], "12 cm", check="F(9,6)*8==12"),
  s="Show two pairs of equal angles (the third pair follows). Write the triangles with matching vertices in the same order before writing ratios.",
  sx=ex("A 1.5 m stick casts a 2 m shadow. At the same time a tree casts a 14 m shadow. Find the height of the tree.", ["The triangles are equiangular (sun's rays parallel)", "h/14 = 1.5/2", "h = 10.5 m"], "10.5 m", check="F(15,10)/2*14==F(105,10)"),
  mistake="Matching sides in the wrong order. Always match sides opposite equal angles.",
  tf=tr("Two equiangular triangles have corresponding sides 4 cm and 10 cm. Another side of the small triangle is 6 cm. Find the matching side of the large triangle.", "15 cm", check="F(10,4)*6==15"),
  ts=tr("In △ABC, DE ∥ BC with D on AB and E on AC. AD = 4 cm, AB = 10 cm, BC = 15 cm. Find DE.", "6 cm", "△ADE and △ABC are equiangular; DE/15 = 4/10.", check="F(4,10)*15==6")),
concept("A line parallel to a side of a triangle",
  f="A line drawn parallel to one side of a triangle cuts the other two sides in the same ratio.",
  rule="If DE ∥ BC (D on AB, E on AC), then AD/DB = AE/EC.",
  ex=ex("In △ABC, DE ∥ BC. AD = 3 cm, DB = 6 cm, AE = 4 cm. Find EC.", [
      ("AD/DB = AE/EC.", "The parallel line divides the sides proportionally."),
      ("3/6 = 4/EC → EC = 8 cm.", None)], "8 cm", check="F(3,6)==F(4,8)"),
  s="Converse: if a line divides two sides proportionally, it is parallel to the third side.",
  exam="When proving triangles are equiangular, give a reason for every equal angle (common angle, corresponding angles, alternate angles).",
  tf=tr("DE ∥ BC, AD = 2 cm, DB = 5 cm, AE = 4 cm. Find EC.", "10 cm", check="F(2,5)==F(4,10)"),
  ts=tr("DE ∥ BC, AD = 5 cm, AB = 15 cm, AC = 12 cm. Find AE.", "4 cm", "AD/AB = AE/AC.", check="F(5,15)*12==4")),
],
cards=[
 ("What are equiangular triangles?", "Triangles whose three angles are equal in pairs.", "b"),
 ("Sides of equiangular triangles are...?", "In proportion (same ratio).", "b"),
 ("Which sides correspond?", "Sides opposite equal angles.", "b"),
 ("If DE ∥ BC in △ABC, then AD/DB = ?", "AE/EC", "s"),
 ("How many pairs of equal angles must be shown?", "Two (the third pair then follows).", "s"),
 ("Real-life use of equiangular triangles?", "Finding heights from shadows.", "f"),
],
quiz=[
 q("mcq","E","b","Two triangles with all three angles equal are called","equiangular triangles",opts=["congruent triangles","isosceles triangles","right triangles"],exp="Same angles, possibly different sizes."),
 q("numeric","E","f","Equiangular triangles have matching sides 3 cm and 6 cm. A side of 5 cm in the small triangle matches a side of (cm)","10",check="5*2==10",exp="Scale factor 2.",accept=["10","10 cm"]),
 q("mcq","I","b","In △ABC, DE ∥ BC, AD = 4, DB = 2, AE = 6. EC =","3",opts=["12","4","2"],exp="4/2 = 6/EC.",check="F(4,2)==F(6,3)"),
 q("mcq","I","s","A 2 m pole casts a 3 m shadow. A building casts a 27 m shadow at the same time. The building's height is","18 m",opts=["40.5 m","13.5 m","24 m"],exp="2/3 × 27.",check="F(2,3)*27==18"),
 q("short_answer","A","s","In △PQR, ST ∥ QR with S on PQ and T on PR. PS = 6 cm, SQ = 4 cm, QR = 15 cm. Find ST.","9 cm",steps=["PQ = 10","△PST ~ △PQR (equiangular)","ST/15 = 6/10 → ST = 9"],exp="Use the whole side PQ, not SQ.",check="F(6,10)*15==9"),
 q("true_false","A","b","True or false: if two angles of one triangle equal two angles of another, the triangles are equiangular.","True",exp="The third angles are then equal too (angle sum 180°)."),
],
formulas=[
 fm("Equiangular triangles","AB/PQ = BC/QR = AC/PR",kind="theorem",conditions="∠A = ∠P, ∠B = ∠Q, ∠C = ∠R",example="AB = 6, PQ = 9, BC = 8 → QR = 12",check="F(9,6)*8==12"),
 fm("Parallel line in a triangle","DE ∥ BC ⇒ AD/DB = AE/EC",kind="theorem",example="3/6 = 4/8",check="F(3,6)==F(4,8)"),
],
)
