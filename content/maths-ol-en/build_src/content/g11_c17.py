from dsl import *

CH = chapter(
intro_f="In a right-angled triangle, the square on the longest side (the hypotenuse) equals the sum of the squares on the other two sides. This is Pythagoras' theorem.",
intro_s="State and apply Pythagoras' theorem to find unknown sides, identify Pythagorean triples, and use the theorem in practical problems and in solids.",
pre="The hypotenuse is the side opposite the right angle; it is always the longest side.",
concepts=[
concept("Pythagoras' theorem",
  f="In a right-angled triangle with shorter sides a and b and hypotenuse c: a² + b² = c².",
  life="A builder checks a corner is square using a 3–4–5 triangle of string.",
  rule="a² + b² = c² (c = hypotenuse).  To find a shorter side: a² = c² − b².",
  ex=ex("A right-angled triangle has shorter sides 6 cm and 8 cm. Find the hypotenuse.", [
      ("c² = 6² + 8² = 36 + 64 = 100.", "Square and add the two shorter sides."),
      ("c = √100 = 10 cm.", None)], "10 cm", check="math.sqrt(36+64)==10"),
  s="Pythagorean triples: 3–4–5, 5–12–13, 8–15–17, 7–24–25 and their multiples. Converse: if a² + b² = c², the triangle is right-angled.",
  sx=ex("A ladder 13 m long reaches 12 m up a vertical wall. How far is its foot from the wall?", ["x² = 13² − 12² = 25", "x = 5 m"], "5 m", check="math.sqrt(169-144)==5"),
  mistake="Adding the squares when finding a shorter side (you must subtract).",
  tf=tr("Find the hypotenuse when the other sides are 5 cm and 12 cm.", "13 cm", check="math.sqrt(25+144)==13"),
  ts=tr("Is a triangle with sides 9 cm, 12 cm, 15 cm right-angled?", "Yes: 81 + 144 = 225 = 15².", check="81+144==225"),
  diagram="right_triangle_sides"),
concept("Pythagoras in problems and solids",
  f="Look for a right-angled triangle in the picture, mark the hypotenuse, then use the theorem.",
  rule="Diagonal of a rectangle: d² = l² + w².  Space diagonal of a cuboid: d² = l² + w² + h².",
  ex=ex("Find the length of the diagonal of a rectangle 9 cm by 12 cm.", [
      ("d² = 81 + 144 = 225.", "The diagonal is the hypotenuse."),
      ("d = 15 cm.", None)], "15 cm", check="math.sqrt(225)==15"),
  s="For the height of an isosceles triangle, split it into two right-angled triangles.",
  sx=ex("An isosceles triangle has equal sides 10 cm and base 12 cm. Find its area.", ["Height² = 10² − 6² = 64 → h = 8", "Area = ½ × 12 × 8 = 48 cm²"], "48 cm²", check="math.sqrt(100-36)==8 and 0.5*12*8==48"),
  tf=tr("A square has side 7 cm. Find its diagonal (leave as a surd).", "7√2 cm", check="close(math.sqrt(98),7*math.sqrt(2))"),
  ts=tr("Find the space diagonal of a cuboid 3 cm × 4 cm × 12 cm.", "13 cm", check="math.sqrt(9+16+144)==13")),
],
cards=[
 ("State Pythagoras' theorem.", "In a right-angled triangle, the square on the hypotenuse equals the sum of the squares on the other two sides.", "b"),
 ("Which side is the hypotenuse?", "The side opposite the right angle.", "b"),
 ("Name a Pythagorean triple.", "3, 4, 5 (also 5, 12, 13).", "b"),
 ("To find a shorter side, do you add or subtract the squares?", "Subtract.", "f"),
 ("Space diagonal of a cuboid?", "√(l² + w² + h²)", "s"),
 ("Converse of Pythagoras' theorem?", "If a² + b² = c², the angle opposite c is a right angle.", "s"),
],
quiz=[
 q("mcq","E","b","The sides of a right-angled triangle are 3 cm and 4 cm. The hypotenuse is","5 cm",opts=["7 cm","12 cm","25 cm"],exp="√(9 + 16).",check="math.sqrt(25)==5"),
 q("mcq","E","f","Which is a Pythagorean triple?","8, 15, 17",opts=["4, 5, 6","2, 3, 4","5, 10, 15"],exp="64 + 225 = 289.",check="64+225==289"),
 q("numeric","I","b","The hypotenuse is 25 cm and one side is 7 cm. Find the other side (cm).","24",check="math.sqrt(625-49)==24",exp="√(625 − 49).",accept=["24","24 cm"]),
 q("mcq","I","b","A ladder 10 m long has its foot 6 m from a wall. How high up the wall does it reach?","8 m",opts=["4 m","11.7 m","16 m"],exp="√(100 − 36).",check="math.sqrt(64)==8"),
 q("mcq","I","s","The diagonal of a rectangle is 17 cm and its length is 15 cm. The width is","8 cm",opts=["2 cm","22.7 cm","32 cm"],exp="√(289 − 225).",check="math.sqrt(289-225)==8"),
 q("short_answer","A","s","An isosceles triangle has equal sides 13 cm and base 10 cm. Find its area.","60 cm²",steps=["h² = 169 − 25 = 144, h = 12","Area = ½ × 10 × 12 = 60"],exp="Split into two right triangles.",check="math.sqrt(144)==12 and 0.5*10*12==60"),
 q("true_false","A","b","True or false: a triangle with sides 6, 7 and 9 cm is right-angled.","False",exp="36 + 49 = 85 ≠ 81.",check="36+49!=81"),
],
formulas=[
 fm("Pythagoras' theorem","a² + b² = c²",symbols="c = hypotenuse",example="6, 8 → 10",check="36+64==100",mistake="Adding squares when finding a shorter side."),
 fm("Diagonal of a rectangle","d = √(l² + w²)",example="9 × 12 → 15",check="math.sqrt(81+144)==15"),
 fm("Space diagonal of a cuboid","d = √(l² + w² + h²)",example="3 × 4 × 12 → 13",check="math.sqrt(169)==13"),
],
)
