from dsl import *

CH = chapter(
intro_f="A chord is a straight line joining two points on a circle. Two theorems connect the centre of the circle with chords. With Pythagoras' rule they let you find lengths.",
intro_s="Apply the theorems on the perpendicular from the centre to a chord (and the converse) to calculations and riders.",
pre="Radius: centre to the circle. Diameter: a chord through the centre (2 × radius). Pythagoras: in a right-angled triangle, hypotenuse² = sum of the squares of the other two sides.",
concepts=[
concept("Perpendicular from the centre bisects a chord",
  f="Draw a line from the centre straight down to a chord, at right angles. It cuts the chord into two equal halves.",
  rule="If OM ⊥ AB (O the centre, M on chord AB), then AM = MB. Converse: the line joining the centre to the midpoint of a chord is perpendicular to the chord.",
  ex=ex("A circle has radius 13 cm. A chord is 5 cm from the centre. Find the length of the chord.", [
      ("Half chord² = 13² − 5² = 169 − 25 = 144.", "Radius, distance from centre and half-chord form a right-angled triangle."),
      ("Half chord = 12 cm.", None),
      ("Chord = 2 × 12 = 24 cm.", "The perpendicular bisects the chord.")], "24 cm", check="13**2-5**2==12**2"),
  s="Right triangle: r² = d² + (½c)², where d is the distance from centre to chord and c is the chord length.",
  sx=ex("A chord of length 16 cm is in a circle of radius 10 cm. Find the distance of the chord from the centre.", ["Half chord = 8", "d² = 100 − 64 = 36", "d = 6 cm"], "6 cm", check="10**2-8**2==6**2"),
  tip="Common Pythagorean triples: 3-4-5, 5-12-13, 6-8-10, 8-15-17.",
  mistake="Using the whole chord in Pythagoras instead of half of it.",
  tf=tr("Radius 5 cm, chord 8 cm. Distance from centre?", "3 cm", check="5**2-4**2==3**2"),
  ts=tr("In a circle of radius 17 cm, chord AB = 30 cm. OC ⊥ AB meets the circle at C (beyond the chord). Find the distance from the chord to C.", "9 cm", "Distance from O = √(289 − 225) = 8; 17 − 8 = 9 cm.", check="17**2-15**2==8**2"),
  diagram="chord_perpendicular"),
concept("Proving riders on chords",
  f="Use the theorem as a reason, often together with congruent triangles or isosceles triangles.",
  ex=ex("Two concentric circles have centre O. A line cuts the larger circle at A, D and the smaller at B, C (in order A, B, C, D). Prove AB = CD.", [
      ("Draw OM ⊥ AD.", None),
      ("AM = MD (perpendicular from centre bisects chord AD of the large circle).", None),
      ("BM = MC (same for chord BC of the small circle).", None),
      ("AB = AM − BM = MD − MC = CD.", None)], "AB = CD"),
  s="Equal chords are equidistant from the centre (and conversely).",
  tf=tr("What does the perpendicular from the centre do to a chord?", "It bisects the chord."),
  ts=tr("In a circle with centre O, chords AB and CD are equal. OM ⊥ AB and ON ⊥ CD. Explain why OM = ON.", "△OMB ≡ △ONC (R.H.S.: right angles, OB = OC radii, MB = NC halves of equal chords), so OM = ON.")),
],
cards=[
 ("What is a chord?", "A straight line joining two points on a circle.", "b"),
 ("Perpendicular from the centre to a chord does what?", "Bisects the chord.", "b"),
 ("Line from the centre to the midpoint of a chord is...?", "Perpendicular to the chord.", "b"),
 ("Radius 10, half chord 8. Distance to chord?", "6", "b"),
 ("Longest chord of a circle?", "The diameter.", "f"),
 ("Pythagoras' rule?", "Hypotenuse² = sum of squares of the other two sides.", "f"),
 ("Equal chords are ... from the centre.", "Equidistant (the same distance).", "s"),
],
quiz=[
 q("mcq","E","b","OM is perpendicular to chord AB (O the centre). If AB = 10 cm, AM =","5 cm",opts=["10 cm","20 cm","2.5 cm"],exp="The perpendicular bisects the chord."),
 q("numeric","I","b","Radius 10 cm, chord 12 cm. Find the distance of the chord from the centre in cm.","8",steps=["Half chord 6","d² = 100 − 36 = 64","d = 8"],check="10**2-6**2==8**2",exp="Pythagoras with half the chord.",accept=["8","8 cm"]),
 q("numeric","I","b","A chord is 7 cm from the centre of a circle of radius 25 cm. Find the chord length in cm.","48",steps=["Half chord² = 625 − 49 = 576","Half chord = 24","Chord = 48"],check="25**2-7**2==24**2",exp="Double the half chord.",accept=["48","48 cm"]),
 q("true_false","E","f","True or false: the diameter is the longest chord in a circle.","True",exp="It passes through the centre."),
 q("short_answer","A","s","Radius 13 cm; chords AB = 24 cm and CD = 10 cm are parallel and on opposite sides of the centre. Find the distance between them.","17 cm",steps=["AB: d = √(169 − 144) = 5","CD: d = √(169 − 25) = 12","Distance = 5 + 12 = 17 cm"],exp="Opposite sides: add the distances.",check="13**2-12**2==5**2 and 13**2-5**2==12**2"),
 q("mcq","A","s","Same chords on the SAME side of the centre. Distance between them?","7 cm",opts=["17 cm","5 cm","12 cm"],exp="Subtract: 12 − 5.",check="12-5==7"),
],
formulas=[
 fm("Perpendicular bisector of a chord","OM ⊥ AB ⇒ AM = MB",kind="property"),
 fm("Radius–chord relation","r² = d² + (c/2)²",symbols=["r: radius","d: distance from centre","c: chord length"],example="r = 13, d = 5 → c = 24",mistake="Using c instead of c/2.",check="13**2==5**2+12**2"),
],
)
