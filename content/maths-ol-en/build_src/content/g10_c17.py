from dsl import *

CH = chapter(
intro_f="How can you tell that a four-sided shape is a parallelogram? This chapter gives the conditions — if any one of them is true, the shape is a parallelogram.",
intro_s="State and apply the conditions (converse theorems) for a quadrilateral to be a parallelogram.",
pre="A quadrilateral has 4 sides and 4 angles adding to 360°.",
concepts=[
concept("Conditions for a parallelogram",
  f="A quadrilateral is a parallelogram if ANY ONE of these is true.",
  rule="1) Both pairs of opposite sides are equal.  2) Both pairs of opposite angles are equal.  3) The diagonals bisect each other.  4) One pair of opposite sides is both equal AND parallel.",
  ex=ex("In quadrilateral PQRS, PQ = SR = 7 cm and PQ ∥ SR. Is PQRS a parallelogram?", [
      ("One pair of opposite sides (PQ and SR) is equal and parallel.", "Condition 4."),
      ("So PQRS is a parallelogram.", None)], "Yes"),
  s="Converse theorems: equal opposite sides; equal opposite angles; diagonals bisecting each other; one pair of opposite sides equal and parallel.",
  mistake="One pair equal (but not parallel) is NOT enough. Neither is one pair parallel only — that may be a trapezium.",
  exam="Name the condition exactly in your reason, e.g. '(one pair of opposite sides equal and parallel)'.",
  tf=tr("The diagonals of quadrilateral ABCD bisect each other. What type of quadrilateral is it?", "A parallelogram."),
  ts=tr("In quadrilateral ABCD, Â = Ĉ = 75° and B̂ = D̂. Show ABCD is a parallelogram.", "B̂ = D̂ = (360 − 150)/2 = 105°; both pairs of opposite angles are equal, so it is a parallelogram.", check="(360-150)/2==105")),
concept("Proving a quadrilateral is a parallelogram",
  f="Show one condition with clear reasons. Often you first prove two triangles congruent.",
  ex=ex("ABCD is a parallelogram. E and F are the midpoints of AB and DC. Prove AECF is a parallelogram.", [
      ("AE = ½AB and FC = ½DC (E, F midpoints).", None),
      ("AB = DC (opposite sides of parallelogram), so AE = FC.", None),
      ("AE ∥ FC (AB ∥ DC).", None),
      ("One pair of opposite sides equal and parallel ⇒ AECF is a parallelogram.", None)], "AECF is a parallelogram"),
  s="Typical route: show one pair of opposite sides equal and parallel, often using midpoints or congruent triangles.",
  tf=tr("If both pairs of opposite sides of a quadrilateral are equal, what is it?", "A parallelogram."),
  ts=tr("The diagonals of quadrilateral PQRS meet at O with PO = OR and QO = OS. Prove PQ ∥ SR.", "Diagonals bisect each other ⇒ PQRS is a parallelogram ⇒ PQ ∥ SR.")),
],
cards=[
 ("Name four conditions for a quadrilateral to be a parallelogram.", "Opposite sides equal; opposite angles equal; diagonals bisect each other; one pair of opposite sides equal and parallel.", "b"),
 ("Is one pair of parallel sides enough for a parallelogram?", "No — it could be a trapezium.", "b"),
 ("Diagonals bisect each other ⇒ ?", "The quadrilateral is a parallelogram.", "b"),
 ("Angles of a quadrilateral add up to?", "360°", "f"),
 ("One pair of opposite sides equal and parallel ⇒ ?", "Parallelogram.", "s"),
],
quiz=[
 q("mcq","E","b","Which condition is enough to show a quadrilateral is a parallelogram?","Its diagonals bisect each other",opts=["One pair of sides is parallel","Its diagonals are equal","One pair of opposite sides is equal"],exp="This is one of the converse theorems."),
 q("true_false","E","f","True or false: a quadrilateral with both pairs of opposite sides equal is a parallelogram.","True",exp="Converse theorem."),
 q("mcq","I","b","In quadrilateral ABCD, AB ∥ DC and AB = DC. ABCD is a","parallelogram",opts=["trapezium only","kite","rhombus always"],exp="One pair of opposite sides equal and parallel."),
 q("numeric","I","s","In quadrilateral PQRS, P̂ = R̂ = 80° and Q̂ = Ŝ. Find Q̂ in degrees.","100",check="(360-160)/2==100",exp="Angles add to 360°.",accept=["100","100°"]),
 q("short_answer","A","s","ABCD is a parallelogram and P, Q lie on diagonal BD with BP = DQ. Prove APCQ is a parallelogram.","Let the diagonals meet at O: AO = OC and BO = OD; then PO = QO; diagonals AC and PQ bisect each other ⇒ APCQ is a parallelogram.",steps=["AO = OC, BO = OD (diagonals of parallelogram)","PO = BO − BP = DO − DQ = QO","Diagonals of APCQ bisect each other"],exp="Use the diagonal condition."),
],
formulas=[
 fm("Opposite sides condition","Both pairs of opposite sides equal ⇒ parallelogram",kind="property"),
 fm("Opposite angles condition","Both pairs of opposite angles equal ⇒ parallelogram",kind="property"),
 fm("Diagonals condition","Diagonals bisect each other ⇒ parallelogram",kind="property"),
 fm("Equal and parallel condition","One pair of opposite sides equal and parallel ⇒ parallelogram",kind="property",mistake="Using 'equal' alone or 'parallel' alone."),
],
)
