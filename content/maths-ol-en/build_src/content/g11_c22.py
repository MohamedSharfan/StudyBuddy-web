from dsl import *

CH = chapter(
intro_f="A tangent is a straight line that touches a circle at exactly one point. The radius drawn to that point is always at right angles to the tangent.",
intro_s="Apply the theorems on tangents: tangent ⊥ radius, equal tangents from an external point, and the alternate segment theorem.",
pre="Pythagoras' theorem: a² + b² = c². The angles of a triangle add up to 180°.",
concepts=[
concept("Tangent and radius",
  f="At the point where a tangent touches the circle, the angle between the tangent and the radius is 90°.",
  rule="Theorem: The tangent at any point of a circle is perpendicular to the radius drawn to the point of contact.",
  ex=ex("A tangent from P touches a circle with centre O at T. OT = 5 cm and OP = 13 cm. Find PT.", [
      ("∠OTP = 90° (tangent ⊥ radius).", "This makes a right-angled triangle."),
      ("PT² = 13² − 5² = 144.", "Pythagoras, with OP as hypotenuse."),
      ("PT = 12 cm.", None)], "12 cm", check="math.sqrt(169-25)==12"),
  s="Two tangents drawn from an external point are equal in length, and they make equal angles with the line joining the point to the centre.",
  sx=ex("PA and PB are tangents from P to a circle with centre O. ∠APB = 50°. Find ∠AOB.", ["∠OAP = ∠OBP = 90°", "∠AOB = 360° − 90° − 90° − 50° = 130°"], "130°", check="360-90-90-50==130"),
  mistake="Forgetting the right angle between the radius and the tangent.",
  tf=tr("PA and PB are tangents from P. PA = 7 cm. Find PB.", "7 cm"),
  ts=tr("Tangents PA and PB from P meet the circle with centre O. ∠AOB = 110°. Find ∠APB.", "70°", check="360-90-90-110==70"),
  diagram="tangent_radius"),
concept("The alternate segment theorem",
  f="The angle between a tangent and a chord equals the angle in the opposite (alternate) segment.",
  rule="Theorem: The angle between a tangent and a chord through the point of contact equals the angle in the alternate segment.",
  ex=ex("A tangent at A makes an angle of 64° with chord AB. C is a point on the circle in the alternate segment. Find ∠ACB.", [
      ("Tangent–chord angle = angle in the alternate segment.", "C is on the other side of AB from the 64° angle."),
      ("∠ACB = 64°.", None)], "64°"),
  s="Converse: if a line through an endpoint of a chord makes an angle with the chord equal to the angle in the alternate segment, the line is a tangent.",
  exam="State 'angle in the alternate segment' as the reason. Name the angle with three letters.",
  tf=tr("The angle between a tangent and a chord is 50°. Find the angle in the alternate segment.", "50°"),
  ts=tr("The tangent at A makes 72° with chord AB. AC is a diameter. Find ∠BAC.", "18°", "Angle between tangent and diameter = 90°; 90° − 72° = 18°.", check="90-72==18")),
],
cards=[
 ("Angle between a tangent and the radius at the point of contact?", "90°", "b"),
 ("Two tangents from an external point are...?", "Equal in length.", "b"),
 ("State the alternate segment theorem.", "The angle between a tangent and a chord equals the angle in the alternate segment.", "s"),
 ("How many points does a tangent share with a circle?", "One.", "f"),
 ("Tangents from P make ∠APB = 60°. Find ∠AOB.", "120°", "s"),
],
quiz=[
 q("mcq","E","b","The angle between a tangent and the radius at the point of contact is","90°",opts=["45°","180°","60°"],exp="Tangent ⊥ radius."),
 q("mcq","E","f","Two tangents PA and PB are drawn from P. If PA = 9 cm, then PB =","9 cm",opts=["18 cm","4.5 cm","3 cm"],exp="Equal tangents."),
 q("mcq","I","b","OT = 8 cm is a radius and PT is a tangent with PT = 15 cm. OP =","17 cm",opts=["23 cm","7 cm","12.7 cm"],exp="√(64 + 225).",check="math.sqrt(64+225)==17"),
 q("mcq","I","s","The tangent at A makes 38° with chord AB. The angle subtended by AB in the alternate segment is","38°",opts=["52°","76°","142°"],exp="Alternate segment theorem."),
 q("short_answer","A","s","PA and PB are tangents from P to a circle with centre O. ∠APB = 44°. Find ∠OAB.","22°",steps=["∠PAB = ∠PBA = (180° − 44°)/2 = 68°","∠OAP = 90°","∠OAB = 90° − 68° = 22°"],exp="Isosceles triangle PAB with equal tangents.",check="90-(180-44)/2==22"),
 q("true_false","A","b","True or false: a tangent can cut a circle at two points.","False",exp="A tangent touches at exactly one point."),
],
formulas=[
 fm("Tangent ⊥ radius","∠OTP = 90°",kind="theorem",example="OT = 5, OP = 13 → PT = 12",check="math.sqrt(144)==12"),
 fm("Equal tangents","PA = PB from an external point P",kind="theorem"),
 fm("Alternate segment theorem","Tangent–chord angle = angle in the alternate segment",kind="theorem"),
],
)
