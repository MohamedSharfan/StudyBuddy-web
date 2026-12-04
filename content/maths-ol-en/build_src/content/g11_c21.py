from dsl import *

CH = chapter(
intro_f="A cyclic quadrilateral has all four corners on a circle. Its opposite angles always add up to 180°.",
intro_s="Apply the theorems on cyclic quadrilaterals (opposite angles supplementary, exterior angle equals interior opposite angle) and their converses in calculations and proofs.",
pre="Angles in the same segment are equal. The angle at the centre is twice the angle at the circumference.",
concepts=[
concept("Opposite angles of a cyclic quadrilateral",
  f="In a cyclic quadrilateral ABCD, ∠A + ∠C = 180° and ∠B + ∠D = 180°.",
  rule="Theorem: The opposite angles of a cyclic quadrilateral are supplementary. Converse: if a pair of opposite angles of a quadrilateral is supplementary, the quadrilateral is cyclic.",
  ex=ex("ABCD is a cyclic quadrilateral with ∠A = 75° and ∠B = 110°. Find ∠C and ∠D.", [
      ("∠C = 180° − 75° = 105°.", "A and C are opposite."),
      ("∠D = 180° − 110° = 70°.", "B and D are opposite.")], "∠C = 105°, ∠D = 70°", check="180-75==105 and 180-110==70"),
  s="Exterior angle theorem: an exterior angle of a cyclic quadrilateral equals the interior opposite angle.",
  sx=ex("In cyclic quadrilateral PQRS, side QR is produced to T. ∠SPQ = 82°. Find ∠SRT.", ["Exterior angle ∠SRT = interior opposite angle ∠SPQ", "∠SRT = 82°"], "82°"),
  mistake="Adding adjacent angles to 180° instead of opposite angles.",
  tf=tr("In a cyclic quadrilateral, one angle is 64°. Find the opposite angle.", "116°", check="180-64==116"),
  ts=tr("In cyclic quadrilateral ABCD, ∠A = 2x and ∠C = x + 30°. Find x.", "50°", "3x + 30 = 180.", check="2*50+50+30==180"),
  diagram="cyclic_quadrilateral"),
concept("Using the theorems together",
  f="Combine cyclic quadrilateral facts with angles in a semicircle, isosceles triangles and angles at the centre.",
  rule="Steps: identify the cyclic quadrilateral; mark known angles; use opposite angles = 180° or exterior angle = interior opposite angle; give a reason for each step.",
  ex=ex("ABCD is cyclic with AB a diameter. ∠BAC = 35°. Find ∠ADC.", [
      ("∠ACB = 90° (angle in a semicircle).", None),
      ("∠ABC = 180° − 90° − 35° = 55°.", "Angle sum of triangle ABC."),
      ("∠ADC = 180° − 55° = 125°.", "Opposite angles of cyclic quadrilateral ABCD.")], "125°", check="180-(180-90-35)==125"),
  s="To prove four points are concyclic, show that a pair of opposite angles is supplementary, or that an exterior angle equals the interior opposite angle.",
  exam="Write the reason ('opposite angles of a cyclic quadrilateral') next to each step.",
  tf=tr("O is the centre and ∠AOC = 140° (reflex side not used). B is on the major arc and D on the minor arc. Find ∠ABC and ∠ADC.", "70°, 110°", "∠ABC = ½ × 140°; ∠ADC = 180° − 70°.", check="140/2==70 and 180-70==110"),
  ts=tr("A quadrilateral has angles 85°, 100°, 95°, 80° in order. Is it cyclic?", "Yes: 85° + 95° = 180°.", check="85+95==180 and 100+80==180")),
],
cards=[
 ("What is a cyclic quadrilateral?", "A quadrilateral whose four vertices lie on a circle.", "b"),
 ("Opposite angles of a cyclic quadrilateral?", "Add up to 180°.", "b"),
 ("Exterior angle of a cyclic quadrilateral equals?", "The interior opposite angle.", "s"),
 ("How do you prove a quadrilateral is cyclic?", "Show a pair of opposite angles adds to 180°.", "s"),
 ("One angle is 70°. The opposite angle is?", "110°", "f"),
],
quiz=[
 q("mcq","E","b","In a cyclic quadrilateral, ∠A = 100°. The opposite angle ∠C is","80°",opts=["100°","260°","90°"],exp="Supplementary.",check="180-100==80"),
 q("numeric","E","f","Opposite angle to 58° in a cyclic quadrilateral (degrees)?","122",check="180-58==122",exp="180 − 58.",accept=["122","122°"]),
 q("mcq","I","b","In cyclic quadrilateral PQRS, an exterior angle at R is 96°. ∠P =","96°",opts=["84°","48°","192°"],exp="Exterior angle = interior opposite angle."),
 q("mcq","I","s","In cyclic quadrilateral ABCD, ∠B = 3x and ∠D = 2x + 20°. x =","32°",opts=["40°","36°","20°"],exp="5x + 20 = 180.",check="3*32+2*32+20==180"),
 q("short_answer","A","s","ABCD is a cyclic quadrilateral and AB is a diameter. ∠ABD = 28°. Find ∠BCD.","118°",steps=["∠ADB = 90° (semicircle)","∠BAD = 180° − 90° − 28° = 62°","∠BCD = 180° − 62° = 118°"],exp="Combine semicircle and cyclic quadrilateral theorems.",check="180-(180-90-28)==118"),
 q("true_false","A","b","True or false: every rectangle is a cyclic quadrilateral.","True",exp="Opposite angles 90° + 90° = 180°."),
],
formulas=[
 fm("Opposite angles","∠A + ∠C = 180°,  ∠B + ∠D = 180°",kind="theorem",example="∠A = 75° → ∠C = 105°",check="180-75==105"),
 fm("Exterior angle","Exterior angle = interior opposite angle",kind="theorem",example="∠SPQ = 82° → ∠SRT = 82°"),
],
)
