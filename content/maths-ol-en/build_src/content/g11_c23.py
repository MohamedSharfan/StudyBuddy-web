from dsl import *

CH = chapter(
intro_f="With only a straight edge and a pair of compasses you can construct tangents to circles, and circles that touch lines or other circles. Neat, accurate drawing is the key.",
intro_s="Construct a tangent at a point on a circle, tangents from an external point, the circumcircle and incircle of a triangle, and circles touching given lines, using a straight edge and compasses only.",
pre="Constructions from Grade 10: perpendicular bisector of a line segment, angle bisector, perpendicular from a point to a line.",
concepts=[
concept("Constructing tangents",
  f="To draw a tangent at a point T on a circle, draw the radius OT and construct a line perpendicular to OT at T.",
  rule="Tangent at T: construct the perpendicular to OT at T.  Tangents from an external point P: bisect OP at M, draw a circle with centre M and radius MO; it cuts the given circle at the points of contact A and B.",
  ex=ex("Describe how to construct the tangents from a point P that is 8 cm from the centre O of a circle of radius 3 cm. How long is each tangent?", [
      ("Join OP and construct its perpendicular bisector to find the midpoint M.", None),
      ("With centre M and radius MO = 4 cm, draw a circle cutting the given circle at A and B.", "Angles OAP and OBP are angles in a semicircle, so they are 90°."),
      ("Join PA and PB. Length = √(8² − 3²) = √55 ≈ 7.4 cm.", "Check by measuring.")], "PA = PB ≈ 7.4 cm", check="abs(math.sqrt(55)-7.4)<0.05"),
  s="Check your construction by calculation (Pythagoras) where possible.",
  mistake="Drawing the tangent by eye instead of constructing the right angle.",
  tf=tr("What angle does the tangent at T make with the radius OT?", "90°"),
  ts=tr("A circle has radius 5 cm and P is 13 cm from the centre. Calculate the length of a tangent from P.", "12 cm", check="math.sqrt(169-25)==12"),
  diagram="tangent_radius"),
concept("Circumcircle, incircle and touching circles",
  f="The circumcircle passes through all three vertices of a triangle. The incircle touches all three sides from inside.",
  rule="Circumcentre = intersection of perpendicular bisectors of the sides.  Incentre = intersection of angle bisectors.  A circle touching two intersecting lines has its centre on the bisector of the angle between them.",
  ex=ex("How is the centre of a circle that passes through A, B and C found?", [
      ("Construct the perpendicular bisectors of AB and BC.", "Every point on a perpendicular bisector is equidistant from the two endpoints."),
      ("Their intersection O is the circumcentre; radius = OA.", None)], "Intersection of perpendicular bisectors"),
  s="For the incircle: bisect two angles; from the incentre I drop a perpendicular to a side to get the radius.",
  exam="Leave all construction arcs visible. Marks are given for the arcs as well as the final figure.",
  tf=tr("Which lines meet at the incentre of a triangle?", "The angle bisectors."),
  ts=tr("The circumcentre of a right-angled triangle lies where?", "At the midpoint of the hypotenuse.")),
],
cards=[
 ("How is the tangent at a point T constructed?", "Construct a perpendicular to the radius OT at T.", "b"),
 ("Circumcentre is the intersection of...?", "The perpendicular bisectors of the sides.", "b"),
 ("Incentre is the intersection of...?", "The angle bisectors.", "b"),
 ("Where is the centre of a circle touching two intersecting lines?", "On the bisector of the angle between them.", "s"),
 ("Instruments allowed for constructions?", "A straight edge and a pair of compasses.", "f"),
 ("Why should construction arcs be left on the drawing?", "They show the method and earn marks.", "f"),
],
quiz=[
 q("mcq","E","b","The tangent at T is constructed perpendicular to","the radius OT",opts=["the diameter","any chord","the circle"],exp="Tangent ⊥ radius."),
 q("mcq","E","f","The circle through all three vertices of a triangle is the","circumcircle",opts=["incircle","semicircle","tangent circle"],exp="It goes around the triangle."),
 q("mcq","I","b","The incentre of a triangle is found using","angle bisectors",opts=["perpendicular bisectors","medians","altitudes"],exp="It is equidistant from all three sides."),
 q("mcq","I","s","A circle of radius 6 cm; P is 10 cm from the centre. The tangent length from P is","8 cm",opts=["4 cm","16 cm","11.7 cm"],exp="√(100 − 36).",check="math.sqrt(64)==8"),
 q("true_false","A","s","True or false: the circumcentre of an obtuse-angled triangle lies outside the triangle.","True",exp="The perpendicular bisectors meet outside an obtuse triangle."),
],
formulas=[
 fm("Tangent length from an external point","PT = √(OP² − r²)",example="OP = 13, r = 5 → 12",check="math.sqrt(169-25)==12"),
 fm("Circumcentre","Intersection of perpendicular bisectors of the sides",kind="method"),
 fm("Incentre","Intersection of the angle bisectors",kind="method"),
],
)
